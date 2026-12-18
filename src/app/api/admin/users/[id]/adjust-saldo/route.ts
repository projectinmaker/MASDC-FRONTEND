import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, err, notFound, serverError } from '@/lib/api-response'

// ═══════════════════════════════════════════════════════════════
// POST /api/admin/users/[id]/adjust-saldo — Tambah/Kurangi saldo manual
//
// Digunakan admin untuk:
// - Koreksi saldo saat webhook Midtrans gagal
// - Bonus saldo khusus
// - Penyesuaian saldo lainnya
//
// Body: { amount: number, reason: string, type: 'add' | 'deduct' }
// ═══════════════════════════════════════════════════════════════

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  const { id } = await params

  try {
    const user = await db.token.findUnique({
      where: { id },
      include: { registration: { select: { nama: true, email: true } } },
    })

    if (!user) return notFound('Pengguna tidak ditemukan.')

    const body = await request.json()
    const { amount, reason, type } = body

    if (typeof amount !== 'number' || amount <= 0) {
      return err('Jumlah saldo harus berupa angka positif.')
    }
    if (!reason || typeof reason !== 'string' || reason.trim().length === 0) {
      return err('Alasan penyesuaian wajib diisi.')
    }
    if (type !== 'add' && type !== 'deduct') {
      return err('Tipe harus "add" atau "deduct".')
    }

    const actualAmount = type === 'deduct' ? -amount : amount
    const walletType = type === 'deduct' ? 'deduct' : 'bonus'

    if (type === 'deduct' && user.saldoRupiah < amount) {
      return err(`Saldo user tidak cukup. Saldo saat ini: Rp${user.saldoRupiah.toLocaleString('id-ID')}`)
    }

    await db.$transaction(async (tx) => {
      await tx.token.update({
        where: { id },
        data: { saldoRupiah: { increment: actualAmount } },
      })

      await tx.walletTransaction.create({
        data: {
          tokenId: id,
          type: walletType,
          amount,
          pages: 0,
          toolSlug: null,
          description: `[Admin] ${type === 'add' ? 'Tambah' : 'Kurangi'} saldo: ${reason.trim()}`,
        },
      })
    })

    const updated = await db.token.findUnique({ where: { id } })

    return ok({
      tokenId: id,
      nama: user.registration.nama,
      email: user.registration.email,
      adjustment: type === 'add' ? `+Rp${amount.toLocaleString('id-ID')}` : `-Rp${amount.toLocaleString('id-ID')}`,
      newSaldo: updated?.saldoRupiah || 0,
      reason,
    })
  } catch (e) {
    return serverError('Gagal menyesuaikan saldo', e)
  }
}
