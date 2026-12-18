import { db } from '@/lib/db'
import { authenticate } from '@/lib/auth'
import { ok, notFound, err, serverError } from '@/lib/api-response'

// ── POST /api/wallet/topup/confirm — Simulasi konfirmasi pembayaran (DEV ONLY)
// PRODUCTION: Diganti oleh Midtrans webhook → /api/wallet/topup/webhook
// Endpoint ini tetap tersedia untuk testing tanpa Midtrans
export async function POST(request: Request) {
  try {
    const auth = await authenticate()
    if ('status' in auth) return auth

    const body = await request.json()
    const { topupId } = body

    if (!topupId) {
      return err('ID top-up wajib diisi.')
    }

    // Cari transaksi topup
    const topup = await db.topupTransaction.findUnique({
      where: { id: topupId },
    })

    if (!topup || topup.tokenId !== auth.user.tokenId) {
      return notFound('Transaksi top-up tidak ditemukan.')
    }

    if (topup.status !== 'pending') {
      return err('Transaksi sudah diproses sebelumnya.', 409)
    }

    if (topup.expiresAt && topup.expiresAt < new Date()) {
      return err('Pembayaran sudah kedaluwarsa. Silakan buat top-up baru.', 410)
    }

    // ── Prisma transaction: atomic update saldo + buat record ──
    const result = await db.$transaction(async (tx) => {
      // Update topup ke success
      const updated = await tx.topupTransaction.update({
        where: { id: topup.id },
        data: {
          status: 'success',
          paidAt: new Date(),
          paidAmount: topup.amount,
          gatewayStatus: 'settlement',
          gatewayTransactionId: `MIDTRANS-DEV-${Date.now()}`,
        },
      })

      // Tambah saldo ke Token
      await tx.token.update({
        where: { id: topup.tokenId },
        data: { saldoRupiah: { increment: topup.amount } },
      })

      // Buat wallet transaction
      const walletTx = await tx.walletTransaction.create({
        data: {
          tokenId: topup.tokenId,
          type: 'topup',
          amount: topup.amount,
          pages: 0,
          toolSlug: null,
          description: `Top-up saldo (Rp${topup.amount.toLocaleString('id-ID')})`,
          referenceId: topup.id,
        },
      })

      // Link wallet transaction ke topup
      await tx.topupTransaction.update({
        where: { id: topup.id },
        data: { walletTransactionId: walletTx.id },
      })

      // ── Grant Voucher Bonus (dev confirm juga handle voucher) ──
      let voucherGranted = false
      if (topup.voucherId) {
        const voucher = await tx.voucher.findUnique({
          where: { id: topup.voucherId },
        })

        if (voucher && voucher.isActive) {
          const existingUse = await tx.voucherUse.findUnique({
            where: {
              tokenId_voucherId: {
                tokenId: topup.tokenId,
                voucherId: voucher.id,
              },
            },
          })

          if (!existingUse) {
            // Voucher bonus: tambah saldo (bonusPages field = nominal Rp)
            await tx.token.update({
              where: { id: topup.tokenId },
              data: { saldoRupiah: { increment: voucher.bonusPages } },
            })

            await tx.voucherUse.create({
              data: {
                tokenId: topup.tokenId,
                voucherId: voucher.id,
                bonusPages: voucher.bonusPages,
              },
            })

            await tx.voucher.update({
              where: { id: voucher.id },
              data: { currentUses: { increment: 1 } },
            })

            await tx.walletTransaction.create({
              data: {
                tokenId: topup.tokenId,
                type: 'bonus_promo',
                amount: voucher.bonusPages,
                pages: 0,
                toolSlug: null,
                description: `Bonus saldo Rp${voucher.bonusPages.toLocaleString('id-ID')} dari voucher ${voucher.code}`,
                referenceId: topup.id,
              },
            })

            voucherGranted = true
          }
        }
      }

      return { updated, walletTx, voucherGranted }
    })

    return ok({
      id: result.updated.id,
      amount: result.updated.amount,
      status: result.updated.status,
      paidAmount: result.updated.paidAmount,
      voucherGranted: result.voucherGranted,
      message: 'Top-up berhasil! Saldo telah ditambahkan.',
    })
  } catch (e) {
    return serverError('Gagal mengkonfirmasi top-up', e)
  }
}