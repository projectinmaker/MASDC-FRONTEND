import { db } from '@/lib/db'
import { authenticate } from '@/lib/auth'
import { ok, serverError } from '@/lib/api-response'

// ── Format datetime ke "YYYY-MM-DD HH:mm" (Jakarta) ─
function formatDtJakarta(d: Date): string {
  const jakarta = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${jakarta.getFullYear()}-${pad(jakarta.getMonth() + 1)}-${pad(jakarta.getDate())} ${pad(jakarta.getHours())}:${pad(jakarta.getMinutes())}`
}

// ── GET /api/convert/history — Riwayat konversi (paginasi, filter by tool)
export async function GET(request: Request) {
  try {
    const auth = await authenticate()
    if ('status' in auth) return auth

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1)
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get('limit') ?? '20', 10) || 20),
    )
    const toolSlug = searchParams.get('tool')

    const where: Record<string, unknown> = { tokenId: auth.user.tokenId }
    if (toolSlug) where.toolSlug = toolSlug

    const [items, total] = await Promise.all([
      db.pageUsageLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.pageUsageLog.count({ where }),
    ])

    const data = {
      items: items.map((log) => ({
        id: log.id,
        toolName: log.toolName,
        toolSlug: log.toolSlug,
        pages: log.pages,
        cost: log.costRupiah,
        status: log.status as 'success' | 'failed' | 'refunded',
        fileName: log.fileName ?? undefined,
        createdAt: formatDtJakarta(log.createdAt),
      })),
      total,
      page,
      limit,
    }

    return ok(data)
  } catch (e) {
    return serverError('Gagal memuat riwayat konversi', e)
  }
}