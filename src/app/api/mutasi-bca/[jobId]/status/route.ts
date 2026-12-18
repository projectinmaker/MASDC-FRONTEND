import { authenticate } from '@/lib/auth'
import { ok, notFound } from '@/lib/api-response'
import { db } from '@/lib/db'

const PYTHON_SERVICE = 'http://localhost:5005'

// Track which jobs we've already finalized (in-memory, per server instance)
const finalizedJobs = new Set<string>()

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ jobId: string }> }
) {
  // Validate auth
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
    // Flask returns { status, download_name, message } directly (NOT wrapped in { data: {...} })
    const jobData = data
    const status: string = jobData.status

    // Finalize log status when job completes (done/error/expired) — only once
    if ((status === 'done' || status === 'error' || status === 'expired') && !finalizedJobs.has(jobId)) {
      finalizedJobs.add(jobId)

      try {
        // Find the usage log for this job
        const usageLog = await db.pageUsageLog.findFirst({
          where: { jobId },
        })

        if (usageLog && usageLog.status === 'processing') {
          if (status === 'done') {
            await db.pageUsageLog.update({
              where: { id: usageLog.id },
              data: { status: 'success' },
            })
          } else if (status === 'error' || status === 'expired') {
            // Full refund on error/expired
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
                  toolSlug: 'mutasi-bca',
                  description: `Refund mutasi bca gagal/kedaluwarsa`,
                  referenceId: usageLog.id,
                },
              })
            }
          }
        }
      } catch (dbErr) {
        console.error('[mutasi-bca/status] DB update error:', dbErr)
      }
    }

    return ok(jobData)
  } catch {
    return new Response(
      JSON.stringify({ success: false, error: 'Gagal terhubung ke service mutasi bca.' }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    )
  }
}