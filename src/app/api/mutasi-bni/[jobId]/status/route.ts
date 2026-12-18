import { authenticate } from '@/lib/auth'
import { ok, notFound } from '@/lib/api-response'
import { db } from '@/lib/db'

const PYTHON_SERVICE = 'http://localhost:5006'

const finalizedJobs = new Set<string>()

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const auth = await authenticate()
  if ('status' in auth) return auth

  const { jobId } = await params

  try {
    const resp = await fetch(`${PYTHON_SERVICE}/status/${jobId}`)

    if (!resp.ok) {
      if (resp.status === 404) return notFound('Job tidak ditemukan')
      return new Response(
        JSON.stringify({ success: false, error: 'Gagal mengecek status' }),
        { status: resp.status, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const data = await resp.json()
    const jobData = data
    const status: string = jobData.status

    // Finalize log status when job completes — only once
    if ((status === 'done' || status === 'error' || status === 'expired') && !finalizedJobs.has(jobId)) {
      finalizedJobs.add(jobId)

      try {
        const usageLog = await db.pageUsageLog.findFirst({ where: { jobId } })

        if (usageLog && usageLog.status === 'processing') {
          if (status === 'done') {
            await db.pageUsageLog.update({
              where: { id: usageLog.id },
              data: { status: 'success' },
            })
          } else if (status === 'error' || status === 'expired') {
            await db.pageUsageLog.update({
              where: { id: usageLog.id },
              data: {
                status: 'failed',
                errorMessage: jobData.message || 'Proses gagal',
              },
            })

            if (usageLog.costRupiah > 0 && !auth.user.isInternal) {
              await db.token.update({
                where: { id: auth.user.tokenId },
                data: { saldoRupiah: { increment: usageLog.costRupiah } },
              })
              await db.walletTransaction.create({
                data: {
                  tokenId: auth.user.tokenId,
                  type: 'refund',
                  amount: usageLog.costRupiah,
                  pages: usageLog.pages,
                  toolSlug: 'mutasi-bni',
                  description: `Refund mutasi bni gagal/kedaluwarsa`,
                  referenceId: usageLog.id,
                },
              })
            }
          }
        }
      } catch (dbErr) {
        console.error('[mutasi-bni/status] DB update error:', dbErr)
      }
    }

    return ok(jobData)
  } catch {
    return new Response(
      JSON.stringify({ success: false, error: 'Gagal terhubung ke service mutasi bni.' }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    )
  }
}