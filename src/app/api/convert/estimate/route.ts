import { db } from '@/lib/db'
import { authenticate } from '@/lib/auth'
import { ok, err, notFound, serverError } from '@/lib/api-response'

// ═══════════════════════════════════════════════════════════════
// POST /api/convert/estimate — Estimasi biaya PER FILE
// Saldo-only: semua konversi dikenakan biaya dari saldo
// ═══════════════════════════════════════════════════════════════

interface FileInput {
  name: string
  pages: number
}

interface FileBreakdown {
  index: number
  name: string
  units: number
  affordable: boolean
  skipReason?: string
  cumulativeUnitsAfter: number
}

export async function POST(request: Request) {
  try {
    const auth = await authenticate()
    if ('status' in auth) return auth

    const body = await request.json()
    const { toolSlug, files } = body as {
      toolSlug: string
      files: FileInput[]
      fileCount?: number
      totalPages?: number
    }

    if (!toolSlug) {
      return err('toolSlug wajib diisi.')
    }

    const tool = await db.toolConfig.findUnique({ where: { toolSlug } })
    if (!tool || !tool.isActive) return notFound('Tool tidak ditemukan atau tidak aktif.')
    if (auth.user.role !== 'super_admin' && tool.isMaintenance) return err(tool.maintenanceMessage ?? 'Tool sedang dalam maintenance.', 503)

    const isInternal = auth.user.isInternal
    const isFileBased = tool.pricingUnit === 'file'

    // Support old format (no per-file array) for backward compat
    if (!files || !Array.isArray(files) || files.length === 0) {
      const { fileCount, totalPages } = body
      const units = isFileBased ? (fileCount || 0) : (totalPages || 0)
      const totalCost = units * tool.pricePerUnit
      const sufficientBalance = isInternal || auth.user.saldoRupiah >= totalCost

      return ok({
        toolSlug: tool.toolSlug,
        toolName: tool.toolName,
        pricingUnit: tool.pricingUnit,
        pricePerUnit: tool.pricePerUnit,
        units,
        freePagesRemaining: 0,
        freeUnitsUsed: 0,
        paidUnits: units,
        totalCost: isInternal ? 0 : totalCost,
        sufficientBalance,
        fileBreakdown: [],
        affordableFiles: files || [],
        skippedFiles: [],
        affordableUnits: units,
        skippedUnits: 0,
        shortfallCost: 0,
        hasSkippedFiles: false,
      })
    }

    // ── Per-file analysis ────────────────────────────────
    const totalUnits = files.reduce((sum, f) => sum + (isFileBased ? 1 : f.pages), 0)

    const breakdown: FileBreakdown[] = []
    let runningCost = 0
    let currentSaldo = auth.user.saldoRupiah

    for (let i = 0; i < files.length; i++) {
      const fileUnits = isFileBased ? 1 : files[i].pages
      const costForThisFile = isInternal ? 0 : fileUnits * tool.pricePerUnit
      const canAfford = isInternal || currentSaldo >= costForThisFile

      breakdown.push({
        index: i,
        name: files[i].name,
        units: fileUnits,
        affordable: canAfford,
        skipReason: canAfford ? undefined : 'Saldo tidak cukup',
        cumulativeUnitsAfter: totalUnits,
      })

      if (canAfford) {
        runningCost += costForThisFile
        currentSaldo -= costForThisFile
      }
    }

    const affordableFiles = files.filter((_, i) => breakdown[i].affordable)
    const skippedFiles = files.filter((_, i) => !breakdown[i].affordable)

    const affordableUnits = breakdown.filter(b => b.affordable).reduce((s, b) => s + b.units, 0)
    const skippedUnits = breakdown.filter(b => !b.affordable).reduce((s, b) => s + b.units, 0)

    // Cost for skipped files
    let skippedCost = 0
    for (const b of breakdown) {
      if (b.affordable) continue
      skippedCost += b.units * tool.pricePerUnit
    }

    const totalCost = isInternal ? 0 : runningCost
    const sufficientBalance = isInternal || skippedFiles.length === 0

    return ok({
      toolSlug: tool.toolSlug,
      toolName: tool.toolName,
      pricingUnit: tool.pricingUnit,
      pricePerUnit: tool.pricePerUnit,

      // Legacy fields
      units: totalUnits,
      freePagesRemaining: 0,
      freeUnitsUsed: 0,
      paidUnits: affordableUnits,
      totalCost,
      sufficientBalance,

      // Partial-conversion fields
      fileBreakdown: breakdown,
      affordableFiles,
      skippedFiles,
      affordableUnits,
      skippedUnits,
      shortfallCost: isInternal ? 0 : skippedCost,
      hasSkippedFiles: skippedFiles.length > 0,
    })
  } catch (e) {
    return serverError('Gagal menghitung estimasi', e)
  }
}