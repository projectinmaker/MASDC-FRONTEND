import { db } from '@/lib/db'
import { authenticate } from '@/lib/auth'
import { ok, err, serverError } from '@/lib/api-response'

// ── Format datetime ke "YYYY-MM-DD HH:mm" (Jakarta) ─
function formatDtJakarta(d: Date): string {
  const jakarta = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${jakarta.getFullYear()}-${pad(jakarta.getMonth() + 1)}-${pad(jakarta.getDate())} ${pad(jakarta.getHours())}:${pad(jakarta.getMinutes())}`
}

// ── GET /api/wallet/transactions — Riwayat transaksi wallet (paginasi)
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
    const typeFilter = searchParams.get('type') // topup|deduct|refund|bonus

    const where: Record<string, unknown> = { tokenId: auth.user.tokenId }
    if (typeFilter) where.type = typeFilter

    const [items, total] = await Promise.all([
      db.walletTransaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.walletTransaction.count({ where }),
    ])

    const data = {
      items: items.map((t) => ({
        id: t.id,
        type: t.type,
        amount:
          t.type === 'deduct'
            ? -Math.abs(t.amount)
            : t.type === 'refund' || t.type === 'topup'
              ? t.amount
              : t.amount,
        pages: t.pages,
        tool: t.toolSlug ?? null,
        description: t.description,
        createdAt: formatDtJakarta(t.createdAt),
      })),
      total,
      page,
      limit,
    }

    return ok(data)
  } catch (e) {
    return serverError('Gagal memuat riwayat transaksi', e)
  }
}