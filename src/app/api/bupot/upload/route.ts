import { authenticate } from '@/lib/auth'
import { ok, unauthorized } from '@/lib/api-response'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { countPdfPages } from '@/lib/pdf-utils'
import { getClientIp } from '@/lib/ip'

const PYTHON_SERVICE = 'http://localhost:5002'
const PRICE_PER_PAGE = 1000 // Rp1.000 per halaman

export async function POST(req: NextRequest) {
  // 1. Validate auth
  const auth = await authenticate()
  if ('status' in auth) return auth

  const userId = auth.user.id
  const tokenId = auth.user.tokenId
  const isInternal = auth.user.isInternal

  try {
    const formData = await req.formData()

    // Extract fields
    const mode = (formData.get('mode') as string) || 'convert'
    const files = formData.getAll('pdf_files') as File[]
    const fileCount = files.length

    if (fileCount === 0) {
      return NextResponse.json(
        { success: false, error: 'File PDF wajib diupload' },
        { status: 400 }
      )
    }

    // Validate mode
    if (!['convert', 'jurnal', 'keluaran_jurnal'].includes(mode)) {
      return NextResponse.json(
        { success: false, error: 'Mode tidak valid' },
        { status: 400 }
      )
    }

    // 2. Count total pages across all PDFs
    let totalPages = 0
    const filePageMap: { name: string; pages: number }[] = []

    for (const file of files) {
      const buffer = await file.arrayBuffer()
      const pages = await countPdfPages(buffer)
      console.log(`[bupot/upload] ${file.name}: ${pages} halaman (${(buffer.byteLength / 1024).toFixed(1)} KB)`)
      totalPages += pages
      filePageMap.push({ name: file.name, pages })
    }

    console.log(`[bupot/upload] Total: ${fileCount} file, ${totalPages} halaman, biaya Rp${(totalPages * PRICE_PER_PAGE).toLocaleString('id-ID')}`)

    // 3. Balance check (skip for internal users)
    const totalCost = totalPages * PRICE_PER_PAGE

    if (!isInternal) {
      const token = await db.token.findUnique({ where: { id: tokenId } })
      if (!token) return unauthorized('Token tidak valid.')

      if (token.saldoRupiah < totalCost) {
        return NextResponse.json(
          {
            success: false,
            error: 'Saldo tidak cukup.',
            insufficientBalance: true,
            requiredAmount: totalCost,
            currentBalance: token.saldoRupiah,
            totalPages,
            fileCount,
            pricePerPage: PRICE_PER_PAGE,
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
          pages: totalPages,
          toolSlug: 'bupot-pajak',
          description: `Convert ${fileCount} file bupot pajak (${totalPages} halaman, mode: ${mode})`,
        },
      })
    }

    // 6. Create PageUsageLog
    const usageLog = await db.pageUsageLog.create({
      data: {
        tokenId,
        jobId: `pending-${Date.now()}`,
        toolSlug: 'bupot-pajak',
        toolName: 'Converter Bukti Potong Pajak',
        fileName: fileCount === 1
          ? (files[0] as File).name
          : `${fileCount} file bupot pajak`,
        pages: totalPages,
        costRupiah: isInternal ? 0 : totalCost,
        costType: isInternal ? 'free' : 'saldo',
        status: 'processing',
        ipAddress: getClientIp(req),
      },
    })

    // 7. Forward to Python service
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
        const refundAmount = totalCost
        await db.token.update({
          where: { id: tokenId },
          data: { saldoRupiah: { increment: refundAmount } },
        })
        await db.walletTransaction.create({
          data: {
            tokenId,
            type: 'refund',
            amount: refundAmount,
            pages: totalPages,
            toolSlug: 'bupot-pajak',
            description: `Refund gagal convert ${fileCount} file bupot pajak`,
            referenceId: usageLog.id,
          },
        })
      }

      return new Response(
        JSON.stringify({ success: false, error: data.error || 'Gagal memproses upload' }),
        { status: resp.status, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 8. Update usage log with real job_id
    const jobId = data.data?.job_id
    if (jobId) {
      await db.pageUsageLog.update({
        where: { id: usageLog.id },
        data: { jobId },
      })
    }

    return ok({
      job_id: jobId,
      cost: isInternal ? 0 : totalCost,
      totalPages,
      fileCount,
      usageLogId: usageLog.id,
    })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Gagal terhubung ke service bupot.'
    console.error('[bupot/upload] Service error:', message)
    return NextResponse.json(
      { success: false, error: 'Service bupot tidak tersedia. Coba beberapa saat lagi.' },
      { status: 502 }
    )
  }
}