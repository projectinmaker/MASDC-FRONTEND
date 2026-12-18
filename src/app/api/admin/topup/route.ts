import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, serverError } from '@/lib/api-response'

// ── Format datetime ke "YYYY-MM-DD HH:mm" (Jakarta) ─
function formatDtJakarta(d: Date): string {
  const jakarta = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${jakarta.getFullYear()}-${pad(jakarta.getMonth() + 1)}-${pad(jakarta.getDate())} ${pad(jakarta.getHours())}:${pad(jakarta.getMinutes())}`
}

// ── GET /api/admin/topup — Riwayat topup semua user (paginasi + filter)
export async function GET(request: Request) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)))
    const status = searchParams.get('status') // pending|success|failed|expired

    const where: Record<string, unknown> = {}
    if (status) where.status = status

    const [items, total] = await Promise.all([
      db.topupTransaction.findMany({
        where,
        include: {
          token: {
            include: {
              registration: { select: { nama: true, email: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.topupTransaction.count({ where }),
    ])

    return ok({
      items: items.map((t) => ({
        id: t.id,
        amount: t.amount,
        status: t.status,
        paymentMethod: t.paymentMethod,
        paymentGateway: t.paymentGateway,
        gatewayOrderId: t.gatewayOrderId,
        gatewayStatus: t.gatewayStatus,
        paidAt: t.paidAt ? formatDtJakarta(t.paidAt) : null,
        paidAmount: t.paidAmount,
        expiresAt: t.expiresAt ? formatDtJakarta(t.expiresAt) : null,
        createdAt: formatDtJakarta(t.createdAt),
        user: {
          nama: t.token.registration.nama,
          email: t.token.registration.email,
          token: t.token.token,
        },
      })),
      total,
      page,
    })
  } catch (e) {
    return serverError('Gagal memuat riwayat top-up admin', e)
  }
}