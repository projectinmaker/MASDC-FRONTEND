import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, serverError } from '@/lib/api-response'

// ── Format datetime ke "YYYY-MM-DD HH:mm" (Jakarta) ─
function formatDtJakarta(d: Date): string {
  const jakarta = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${jakarta.getFullYear()}-${pad(jakarta.getMonth() + 1)}-${pad(jakarta.getDate())} ${pad(jakarta.getHours())}:${pad(jakarta.getMinutes())}`
}

// ── GET /api/admin/convert — Riwayat konversi semua user (paginasi + filter)
// ───────────────────────────────────────────────────────────────
export async function GET(request: Request) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1)
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get('limit') ?? '20', 10) || 20),
    )
    const tool = searchParams.get('tool')
    const status = searchParams.get('status')

    // ── Build where clause ──────────────────────────────
    const where: Record<string, unknown> = {}
    if (tool) where.toolSlug = tool
    if (status) where.status = status

    const [items, total] = await Promise.all([
      db.pageUsageLog.findMany({
        where,
        include: {
          token: {
            include: {
              registration: {
                select: { nama: true, email: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.pageUsageLog.count({ where }),
    ])

    const data = {
      logs: items.map((log) => ({
        id: log.id,
        toolSlug: log.toolSlug,
        toolName: log.toolName,
        fileName: log.fileName ?? '',
        pages: log.pages,
        costRupiah: log.costRupiah,
        status: log.status,
        ipAddress: log.ipAddress ?? null,
        user: {
          nama: log.token.registration.nama,
          email: log.token.registration.email,
          token: log.token.token,
        },
        createdAt: formatDtJakarta(log.createdAt),
      })),
      total,
      page,
    }

    return ok(data)
  } catch (e) {
    return serverError('Gagal memuat riwayat konversi admin', e)
  }
}