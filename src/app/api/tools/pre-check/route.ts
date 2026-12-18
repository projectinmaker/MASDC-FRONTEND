import { authenticate } from '@/lib/auth'
import { ok, err, serverError } from '@/lib/api-response'
import { db } from '@/lib/db'
import { countPdfPages } from '@/lib/pdf-utils'

// ═══════════════════════════════════════════════════════════════
// POST /api/tools/pre-check — Hitung halaman + cek saldo SEBELUM konversi
//
// Flow:
//   1. Auth
//   2. Terima files (FormData)
//   3. Hitung total halaman via countPdfPages()
//   4. Hitung total biaya
//   5. Bandingkan dengan saldo terbaru dari DB
//   6. Return: totalPages, totalCost, currentBalance, sufficient, fileDetails[]
//
// TIDAK memotong saldo. TIDAK mengirim ke Flask.
// Hanya untuk estimasi + validasi saldo sebelum proses aktual.
// ═══════════════════════════════════════════════════════════════

interface FileDetail {
  name: string
  pages: number
}

interface PreCheckResult {
  fileCount: number
  totalPages: number
  pricePerUnit: number
  pricingUnit: string
  totalCost: number
  currentBalance: number
  sufficient: boolean
  shortfall: number
  isInternal: boolean
  fileDetails: FileDetail[]
}

export async function POST(request: Request) {
  try {
    // 1. Auth
    const auth = await authenticate()
    if ('status' in auth) return auth

    const userId = auth.user.id
    const tokenId = auth.user.tokenId
    const isInternal = auth.user.isInternal

    // 2. Parse FormData
    const formData = await request.formData()

    const files = formData.getAll('files').filter((f): f is File => f instanceof File)
    const fileCount = files.length

    if (fileCount === 0) {
      return err('Tidak ada file yang dipilih.')
    }

    const pricingUnit = (formData.get('pricingUnit') as string) || 'page'
    const pricePerUnit = parseInt((formData.get('pricePerUnit') as string) || '1000', 10)

    // 3. Hitung halaman per file
    const fileDetails: FileDetail[] = []
    let totalPages = 0

    for (const file of files) {
      const buffer = await file.arrayBuffer()
      const pages = pricingUnit === 'page' ? await countPdfPages(buffer) : 1
      totalPages += pages
      fileDetails.push({ name: file.name, pages })
    }

    // 4. Hitung total biaya
    const totalCost = pricingUnit === 'page'
      ? totalPages * pricePerUnit
      : fileCount * pricePerUnit

    // 5. Ambil saldo TERBARU dari DB (bukan dari client)
    let currentBalance = 0
    if (!isInternal) {
      const token = await db.token.findUnique({ where: { id: tokenId } })
      currentBalance = token?.saldoRupiah ?? 0
    }

    const sufficient = isInternal || currentBalance >= totalCost
    const shortfall = isInternal ? 0 : Math.max(0, totalCost - currentBalance)

    console.log(
      `[pre-check] user=${userId} files=${fileCount} totalPages=${totalPages} ` +
      `cost=${totalCost} balance=${currentBalance} sufficient=${sufficient}`
    )

    // 6. Return hasil
    const result: PreCheckResult = {
      fileCount,
      totalPages,
      pricePerUnit,
      pricingUnit,
      totalCost: isInternal ? 0 : totalCost,
      currentBalance,
      sufficient,
      shortfall,
      isInternal,
      fileDetails,
    }

    return ok(result)
  } catch (e) {
    return serverError('Gagal menghitung estimasi. Silakan coba lagi.', e)
  }
}