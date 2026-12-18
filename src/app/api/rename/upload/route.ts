import { authenticate } from '@/lib/auth'
import { ok, unauthorized } from '@/lib/api-response'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getClientIp } from '@/lib/ip'

const PYTHON_SERVICE = 'http://localhost:5001'
const PRICE_PER_FILE = 100 // Rp100 per file

export async function POST(req: NextRequest) {
  // 1. Validate auth
  const auth = await authenticate()
  if ('status' in auth) return auth

  const userId = auth.user.id
  const tokenId = auth.user.tokenId
  const isInternal = auth.user.isInternal

  // 2. Forward the request to Python service
  try {
    const formData = await req.formData()

    // Extract fields for balance check
    const jenisFaktur = formData.get('jenis_faktur') as string
    const perusahaan = formData.get('perusahaan') as string
    const files = formData.getAll('pdf_files') as File[]
    const fileCount = files.length

    if (fileCount === 0) {
      return NextResponse.json(
        { success: false, error: 'File PDF wajib diupload' },
        { status: 400 }
      )
    }

    // 3. Balance check (skip for internal users)
    if (!isInternal) {
      const token = await db.token.findUnique({ where: { id: tokenId } })
      if (!token) return unauthorized('Token tidak valid.')

      const totalCost = fileCount * PRICE_PER_FILE

      if (token.saldoRupiah < totalCost) {
        return NextResponse.json(
          {
            success: false,
            error: 'Saldo tidak cukup.',
            insufficientBalance: true,
            requiredAmount: totalCost,
            currentBalance: token.saldoRupiah,
            fileCount,
            pricePerFile: PRICE_PER_FILE,
          },
          { status: 402 }
        )
      }

      // 4. Deduct balance
      await db.token.update({
        where: { id: tokenId },
        data: { saldoRupiah: { decrement: totalCost } },
      })

      // 5. Create wallet transaction
      await db.walletTransaction.create({
        data: {
          tokenId,
          type: 'deduct',
          amount: -totalCost,
          pages: fileCount,
          toolSlug: 'rename-faktur',
          description: `Rename ${fileCount} file faktur pajak (${jenisFaktur} - ${perusahaan})`,
        },
      })
    }

    // 6. Create PageUsageLog (for riwayat convert)
    const usageLog = await db.pageUsageLog.create({
      data: {
        tokenId,
        jobId: `pending-${Date.now()}`, // will be updated with real job_id
        toolSlug: 'rename-faktur',
        toolName: 'Rename Faktur Pajak PDF',
        fileName: fileCount === 1
          ? (files[0] as File).name
          : `${fileCount} file faktur pajak`,
        pages: fileCount,
        costRupiah: isInternal ? 0 : fileCount * PRICE_PER_FILE,
        costType: isInternal ? 'free' : 'saldo',
        status: 'processing',
        ipAddress: getClientIp(req),
      },
    })

    // Append user_id for the Python service
    formData.append('user_id', userId)

    const resp = await fetch(`${PYTHON_SERVICE}/upload`, {
      method: 'POST',
      body: formData,
    })

    const data = await resp.json()

    if (!resp.ok) {
      // Python service error — update log to failed & refund
      await db.pageUsageLog.update({
        where: { id: usageLog.id },
        data: { status: 'failed', errorMessage: data.error || 'Gagal memproses' },
      })
      if (!isInternal) {
        const refundAmount = fileCount * PRICE_PER_FILE
        await db.token.update({
          where: { id: tokenId },
          data: { saldoRupiah: { increment: refundAmount } },
        })
        await db.walletTransaction.create({
          data: {
            tokenId,
            type: 'refund',
            amount: refundAmount,
            pages: fileCount,
            toolSlug: 'rename-faktur',
            description: `Refund gagal rename ${fileCount} file`,
            referenceId: usageLog.id,
          },
        })
      }

      return new Response(
        JSON.stringify({ success: false, error: data.error || 'Gagal memproses upload' }),
        { status: resp.status, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 7. Update usage log with real job_id
    const jobId = data.data?.job_id
    if (jobId) {
      await db.pageUsageLog.update({
        where: { id: usageLog.id },
        data: { jobId },
      })
    }

    return ok({
      job_id: jobId,
      cost: isInternal ? 0 : fileCount * PRICE_PER_FILE,
      fileCount,
      usageLogId: usageLog.id,
    })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Gagal terhubung ke service rename.'
    console.error('[rename/upload] Service error:', message)
    return NextResponse.json(
      { success: false, error: 'Service rename tidak tersedia. Coba beberapa saat lagi.' },
      { status: 502 }
    )
  }
}