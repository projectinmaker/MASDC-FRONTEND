import { db } from '@/lib/db'
import { authenticate } from '@/lib/auth'
import { ok, notFound, serverError } from '@/lib/api-response'

// ── GET /api/convert/[jobId]/status — Cek status semua file dalam job
// ───────────────────────────────────────────────────────────────
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  try {
    const auth = await authenticate()
    if ('status' in auth) return auth

    const { jobId } = await params

    const logs = await db.pageUsageLog.findMany({
      where: {
        tokenId: auth.user.tokenId,
        jobId,
      },
      orderBy: { jobOrder: 'asc' },
    })

    if (logs.length === 0) {
      return notFound('Job tidak ditemukan atau bukan milik Anda.')
    }

    const files = logs.map((log) => {
      const entry: Record<string, unknown> = {
        name: log.fileName ?? `file_${(log.jobOrder ?? 0) + 1}.pdf`,
        status: log.status,
      }

      if (log.resultFileUrl) {
        entry.resultFile = log.resultFileUrl
      }
      if (log.errorMessage) {
        entry.errorMessage = log.errorMessage
      }

      return entry
    })

    const completedCount = logs.filter((l) => l.status === 'success').length
    const failedCount = logs.filter((l) => l.status === 'failed').length
    const processingCount = logs.filter(
      (l) => l.status === 'processing' || l.status === 'pending',
    ).length

    return ok({
      jobId,
      toolSlug: logs[0].toolSlug,
      files,
      completedCount,
      failedCount,
      processingCount,
      allDone: processingCount === 0,
    })
  } catch (e) {
    return serverError('Gagal memuat status job', e)
  }
}