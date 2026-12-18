import { db } from '@/lib/db'
import { authenticate } from '@/lib/auth'
import { ok, notFound, serverError } from '@/lib/api-response'

// ── Format datetime ke "YYYY-MM-DD HH:mm" (Jakarta) ─
function formatDtJakarta(d: Date): string {
  const jakarta = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${jakarta.getFullYear()}-${pad(jakarta.getMonth() + 1)}-${pad(jakarta.getDate())} ${pad(jakarta.getHours())}:${pad(jakarta.getMinutes())}`
}

// ── GET /api/wallet/topup/[id] — Cek status transaksi topup
// Digunakan untuk polling dari frontend saat menunggu pembayaran QRIS
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticate()
    if ('status' in auth) return auth

    const { id } = await params

    const topup = await db.topupTransaction.findUnique({
      where: { id },
    })

    if (!topup || topup.tokenId !== auth.user.tokenId) {
      return notFound('Transaksi top-up tidak ditemukan.')
    }

    // Auto-expire jika sudah melewati batas waktu dan masih pending
    let currentStatus = topup.status
    if (
      topup.status === 'pending' &&
      topup.expiresAt &&
      topup.expiresAt < new Date()
    ) {
      await db.topupTransaction.update({
        where: { id: topup.id },
        data: { status: 'expired' },
      })
      currentStatus = 'expired'
    }

    return ok({
      id: topup.id,
      amount: topup.amount,
      status: currentStatus,
      paymentMethod: topup.paymentMethod,
      paymentGateway: topup.paymentGateway,
      gatewayOrderId: topup.gatewayOrderId,
      qrCodeUrl: topup.qrCodeUrl,
      expiresAt: topup.expiresAt ? formatDtJakarta(topup.expiresAt) : null,
      paidAt: topup.paidAt ? formatDtJakarta(topup.paidAt) : null,
      paidAmount: topup.paidAmount,
      createdAt: formatDtJakarta(topup.createdAt),
    })
  } catch (e) {
    return serverError('Gagal mengecek status top-up', e)
  }
}