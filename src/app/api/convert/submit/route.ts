import { db } from '@/lib/db'
import { authenticate } from '@/lib/auth'
import { ok, err, notFound, serverError } from '@/lib/api-response'
import { saveResultFile } from '@/lib/storage'
import { getClientIp } from '@/lib/ip'
import fs from 'fs'
import path from 'path'

// ═══════════════════════════════════════════════════════════════
// POST /api/convert/submit — Proses konversi utama (PRD §5.3)
// Saldo-only: semua konversi dikenakan biaya dari saldo
// Mendukung useUploadedFiles: true untuk flow upload → submit
//
// ERROR HANDLING (Update v2.1):
// - Jika convert gagal, saldo otomatis di-refund untuk user biasa
// - Untuk user internal (isInternal), tidak ada refund karena tidak ada pemotongan
// - Frontend menampilkan notice error yang sesuai
// ═══════════════════════════════════════════════════════════════

export async function POST(request: Request) {
  try {
    const auth = await authenticate()
    if ('status' in auth) return auth

    const body = await request.json()
    const { toolSlug, files, jobId, useUploadedFiles } = body

    // ── Ekstrak IP pengguna ───────────────────────────
    const clientIp = getClientIp(request)

    if (!toolSlug || !files || !Array.isArray(files) || files.length === 0) {
      return err('toolSlug dan files wajib diisi.')
    }

    if (!jobId) {
      return err('jobId wajib diisi.')
    }

    // ── Step 2: Validasi tool ────────────────────────────
    const tool = await db.toolConfig.findUnique({
      where: { toolSlug },
    })

    if (!tool || !tool.isActive) {
      return notFound('Tool tidak ditemukan atau tidak aktif.')
    }

    if (auth.user.role !== 'super_admin' && tool.isMaintenance) {
      return err(tool.maintenanceMessage ?? 'Tool sedang dalam maintenance.', 503)
    }

    // ── Jika useUploadedFiles, verifikasi file di storage ──
    if (useUploadedFiles) {
      const uploadDir = path.join(process.cwd(), 'storage/uploads', jobId)
      if (!fs.existsSync(uploadDir)) {
        return err('File upload tidak ditemukan. Silakan upload ulang.')
      }

      for (const f of files) {
        const filePath = path.join(uploadDir, f.name)
        if (!fs.existsSync(filePath)) {
          return err(`File "${f.name}" tidak ditemukan di storage.`)
        }
      }
    }

    // ── Hitung total unit & cost (saldo-only) ─────────────
    const isFileBased = tool.pricingUnit === 'file'
    const totalUnits = files.reduce((sum: number, f: { pages?: number }) => {
      return sum + (isFileBased ? 1 : (f.pages ?? 1))
    }, 0)

    const isInternal = auth.user.isInternal
    const totalCost = isInternal ? 0 : totalUnits * tool.pricePerUnit

    // ── Step 3: Cek saldo (internal = skip) ─────────────
    if (!isInternal && auth.user.saldoRupiah < totalCost) {
      return err(
        `Saldo tidak mencukupi. Butuh Rp${totalCost.toLocaleString('id-ID')}, saldo saat ini Rp${auth.user.saldoRupiah.toLocaleString('id-ID')}.`,
        402,
      )
    }

    // ── Step 4: Prisma transaction — potong saldo + buat records ──
    const costType = 'saldo'

    const scannedWarnings: string[] = []
    if (useUploadedFiles) {
      for (const f of files) {
        if (f.isScanned) {
          scannedWarnings.push(
            `${f.name} terdeteksi hasil scan. Hasil convert mungkin tidak akurat.`,
          )
        }
      }
    }

    const result = await db.$transaction(async (tx) => {
      // 4a. Update token: potong saldo
      if (totalCost > 0) {
        await tx.token.update({
          where: { id: auth.user.tokenId },
          data: { saldoRupiah: { decrement: totalCost } },
        })
      }

      // 4b. Buat WalletTransaction (deduct)
      await tx.walletTransaction.create({
        data: {
          tokenId: auth.user.tokenId,
          type: 'deduct',
          amount: totalCost,
          pages: totalUnits,
          toolSlug: tool.toolSlug,
          description: `Convert ${tool.toolName} (${totalUnits} ${isFileBased ? 'file' : 'halaman'})`,
          referenceId: jobId,
        },
      })

      // 4c. Buat PageUsageLog per file (status: processing)
      let orderIdx = 0

      for (const f of files) {
        const fileUnits = isFileBased ? 1 : (f.pages ?? 1)
        const fileCost = isInternal ? 0 : fileUnits * tool.pricePerUnit

        const sourceFileUrl = useUploadedFiles
          ? `storage/uploads/${jobId}/${f.name}`
          : undefined

        await tx.pageUsageLog.create({
          data: {
            tokenId: auth.user.tokenId,
            jobId,
            jobOrder: orderIdx,
            toolSlug: tool.toolSlug,
            toolName: tool.toolName,
            fileName: f.name ?? null,
            pages: fileUnits,
            costRupiah: fileCost,
            costType,
            status: 'processing',
            ipAddress: clientIp,
            sourceFileUrl,
          },
        })

        orderIdx++
      }

      return { totalUnits, totalCost, costType }
    })

    // ── Step 5: Proses konversi (mock) ───────────────────
    // NOTE: Saat ini menggunakan mock. Saat terkoneksi ke backend Python,
    // ganti bagian ini dengan panggilan ke service konversi.
    // Jika service gagal, otomatis refund saldo user biasa (bukan internal).
    const resultFiles: Array<{ name: string; resultFile: string; status: 'success' | 'failed'; errorMessage?: string }> = []
    const failedFiles: string[] = []

    for (const f of files) {
      try {
        const baseName = (f.name as string).replace(/\.pdf$/i, '')
        const resultFileName = `${baseName}_result.txt`
        const resultContent = `Conversion result for ${f.name}\nTool: ${tool.toolName}\nPages: ${f.pages ?? 1}\nJob ID: ${jobId}\n\n[MOCK] Ini adalah file hasil konversi percobaan.`
        const resultBuffer = Buffer.from(resultContent, 'utf-8')

        await saveResultFile(jobId, resultFileName, resultBuffer)

        resultFiles.push({
          name: f.name,
          resultFile: resultFileName,
          status: 'success',
        })
      } catch (convertErr) {
        // ── FILE GAGAL CONVERT ──────────────────────────
        const errMsg = convertErr instanceof Error ? convertErr.message : 'Gagal memproses file'
        failedFiles.push(f.name as string)

        resultFiles.push({
          name: f.name,
          resultFile: '',
          status: 'failed',
          errorMessage: errMsg,
        })

        console.error(`[convert/submit] File ${f.name} gagal:`, errMsg)
      }
    }

    // ── Update PageUsageLog per file (success/failed) ────
    const logs = await db.pageUsageLog.findMany({
      where: { jobId },
      orderBy: { jobOrder: 'asc' },
    })

    for (let i = 0; i < logs.length; i++) {
      const rf = resultFiles[i]
      if (!rf) continue

      const updateData: Record<string, unknown> = {
        status: rf.status,
      }

      if (rf.status === 'success') {
        updateData.resultFileUrl = `storage/results/${jobId}/${rf.resultFile}`
      } else {
        updateData.errorMessage = rf.errorMessage || 'Gagal mengkonversi file'
        // Mark as refunded for regular users (refund happens below)
        if (!isInternal) {
          updateData.status = 'refunded'
        }
      }

      await db.pageUsageLog.update({
        where: { id: logs[i].id },
        data: updateData,
      })
    }

    // ── REFUND: Jika ada file gagal, refund saldo user biasa ──
    if (failedFiles.length > 0 && !isInternal) {
      // Hitung refund berdasarkan jumlah halaman/file yang gagal (sesuai pricing unit)
      let refundAmount = 0
      for (const fName of failedFiles) {
        const fData = files.find((f: { name: string; pages?: number }) => f.name === fName)
        const units = isFileBased ? 1 : (fData?.pages ?? 1)
        refundAmount += units * tool.pricePerUnit
      }

      if (refundAmount > 0) {
        await db.$transaction(async (tx) => {
          // Refund saldo
          await tx.token.update({
            where: { id: auth.user.tokenId },
            data: { saldoRupiah: { increment: refundAmount } },
          })

          // Catat refund di wallet
          await tx.walletTransaction.create({
            data: {
              tokenId: auth.user.tokenId,
              type: 'refund',
              amount: refundAmount,
              pages: failedFiles.length,
              toolSlug: tool.toolSlug,
              description: `Refund otomatis: ${failedFiles.length} file gagal convert ${tool.toolName}`,
              referenceId: jobId,
            },
          })
        })

        console.log(`[convert/submit] Refund Rp${refundAmount} untuk ${failedFiles.length} file gagal (tokenId: ${auth.user.tokenId})`)
      }
    }

    // ── Return response ──────────────────────────────────
    const fileResults = resultFiles.map((rf) => ({
      name: rf.name,
      pages: files.find((f: { name: string }) => f.name === rf.name)?.pages ?? 1,
      status: rf.status,
      errorMessage: rf.errorMessage,
    }))

    const hasFailures = failedFiles.length > 0
    const allFailed = failedFiles.length === files.length
    const successCount = files.length - failedFiles.length

    return ok({
      jobId,
      toolSlug: tool.toolSlug,
      totalUnits: result.totalUnits,
      totalCost: result.totalCost,
      costType: result.costType,
      files: fileResults,
      scannedWarnings,
      isInternal,
      hasFailures,
      allFailed,
      failedFiles,
      failedCount: failedFiles.length,
      successCount,
      refundAmount: (!isInternal && hasFailures) ? (() => {
        let amt = 0
        for (const fName of failedFiles) {
          const fData = files.find((f: { name: string; pages?: number }) => f.name === fName)
          amt += (isFileBased ? 1 : (fData?.pages ?? 1)) * tool.pricePerUnit
        }
        return amt
      })() : 0,
      message: allFailed
        ? `Semua file gagal dikonversi.${!isInternal ? ' Saldo telah dikembalikan otomatis.' : ''}`
        : hasFailures
          ? `${successCount} file berhasil, ${failedFiles.length} file gagal.${!isInternal ? ' Saldo untuk file gagal telah dikembalikan otomatis.' : ''}`
          : `Pemrosesan selesai. ${files.length} file berhasil dikonversi.`,
    })
  } catch (e) {
    return serverError('Gagal memproses konversi', e)
  }
}