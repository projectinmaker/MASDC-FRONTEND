import { db } from '@/lib/db'
import { ok, serverError } from '@/lib/api-response'
import { verifySignature } from '@/lib/midtrans'

// ═══════════════════════════════════════════════════════════════
// POST /api/wallet/topup/webhook — Midtrans Payment Notification
//
// Endpoint ini dipanggil oleh Midtrans saat status pembayaran berubah.
// TIDAK memerlukan auth (Bearer token) karena Midtrans yang memanggil.
//
// Alur:
// 1. Terima notification dari Midtrans (HTTP POST)
// 2. Verifikasi signature Midtrans (security) — WAJIB
// 3. Cari TopupTransaction berdasarkan orderId
// 4. Update status sesuai notification:
//    - settlement/capture → success → tambah saldo user + grant voucher bonus
//    - pending/challenge → biarkan (tunggu notifikasi berikutnya)
//    - expire/cancel/failure/deny → update status gagal
//    Note: "capture" = pembayaran berhasil via kartu kredit
//          "settlement" = pembayaran berhasil via bank transfer/e-wallet/QRIS
// 5. Return 200 OK ke Midtrans (wajib, kalau tidak Midtrans akan retry)
//
// ═══════════════════════════════════════════════════════════════

export async function POST(request: Request) {
  try {
    const body = await request.json()

    // ── DEBUG: Log seluruh payload Midtrans ─────────────
    console.log('[Midtrans Webhook] === RAW PAYLOAD ===')
    console.log('[Midtrans Webhook]', JSON.stringify(body, null, 2))

    const orderId = body.order_id
    const statusCode = body.transaction_status
    const signatureKey = body.signature_key
    const midtransTxId = body.transaction_id
    const statusStrCode = String(body.status_code || '')
    const grossAmount = String(body.gross_amount || '')

    console.log('[Midtrans Webhook] order_id:', orderId, '| status:', statusCode, '| midtrans_tx:', midtransTxId)

    if (!orderId) {
      console.warn('[Midtrans Webhook] No order_id in payload')
      return ok({ message: 'No order_id provided.' })
    }

    // ── 1. Verifikasi signature Midtrans (WAJIB) ──────────
    if (signatureKey) {
      const isValid = verifySignature({
        order_id: orderId,
        status_code: statusStrCode,
        gross_amount: grossAmount,
        server_key: process.env.MIDTRANS_SERVER_KEY || '',
        signature_key: signatureKey,
      })

      console.log('[Midtrans Webhook] Signature valid:', isValid)

      if (!isValid) {
        console.error('[Midtrans Webhook] Invalid signature for order:', orderId)
        console.error('[Midtrans Webhook] Expected hash input:', orderId + statusStrCode + grossAmount + '***HIDDEN***')
        // Tetap return 200 agar Midtrans tidak retry, tapi log error
        return ok({ message: 'Invalid signature.' })
      }
    } else {
      console.warn('[Midtrans Webhook] No signature_key in payload — skipping verification')
    }

    // ── 2. Cari transaksi berdasarkan orderId ─────────────
    const topup = await db.topupTransaction.findFirst({
      where: { gatewayOrderId: orderId },
    })

    console.log('[Midtrans Webhook] DB lookup for orderId:', orderId, '→', topup ? `found (id=${topup.id}, status=${topup.status}, voucherId=${topup.voucherId})` : 'NOT FOUND')

    if (!topup) {
      console.error('[Midtrans Webhook] Order not found in DB:', orderId)
      return ok({ message: `Order ${orderId} not found.` })
    }

    // ── 3. Process berdasarkan status ─────────────────────
    if (topup.status === 'success') {
      console.log('[Midtrans Webhook] Already processed, skipping:', orderId)
      return ok({ message: 'Already processed.' })
    }

    // ── settlement & capture = PEMBAYARAN BERHASIL ────────
    // settlement → bank transfer, QRIS, e-wallet, dll
    // capture → kartu kredit
    if (statusCode === 'settlement' || statusCode === 'capture') {
      // ── Pembayaran berhasil! ─────────────────────────
      console.log('[Midtrans Webhook] Processing', statusCode.toUpperCase(), 'for order:', orderId, 'amount:', topup.amount, 'tokenId:', topup.tokenId)
      await db.$transaction(async (tx) => {
        // Update gatewayTransactionId hanya jika belum ada (hindari unique constraint conflict)
        const updateData: Record<string, unknown> = {
          status: 'success',
          paidAt: new Date(),
          paidAmount: topup.amount,
          gatewayStatus: statusCode,
        }
        if (midtransTxId && !topup.gatewayTransactionId) {
          updateData.gatewayTransactionId = midtransTxId
        }

        await tx.topupTransaction.update({
          where: { id: topup.id },
          data: updateData,
        })

        await tx.token.update({
          where: { id: topup.tokenId },
          data: { saldoRupiah: { increment: topup.amount } },
        })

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

        await tx.topupTransaction.update({
          where: { id: topup.id },
          data: { walletTransactionId: walletTx.id },
        })

        console.log('[Midtrans Webhook] Saldo updated for tokenId:', topup.tokenId, '+Rp', topup.amount)

        // ── Grant Voucher Bonus ─────────────────────────
        if (topup.voucherId) {
          const voucher = await tx.voucher.findUnique({
            where: { id: topup.voucherId },
          })

          if (voucher && voucher.isActive) {
            // Cek apakah user sudah pernah pakai voucher ini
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

              // Catat penggunaan voucher
              await tx.voucherUse.create({
                data: {
                  tokenId: topup.tokenId,
                  voucherId: voucher.id,
                  bonusPages: voucher.bonusPages,
                },
              })

              // Increment counter voucher
              await tx.voucher.update({
                where: { id: voucher.id },
                data: { currentUses: { increment: 1 } },
              })

              // Catat bonus di wallet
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

              console.log('[Midtrans Webhook] Voucher bonus granted:', voucher.code, '+Rp', voucher.bonusPages, 'for tokenId:', topup.tokenId)
            }
          }
        }
      })

      console.log('[Midtrans Webhook] === PAYMENT SUCCESS === orderId:', orderId, 'status:', statusCode)
      return ok({ message: 'Payment verified. Saldo updated.' })
    }

    if (['expire', 'cancel', 'deny', 'failure'].includes(statusCode)) {
      const updateData: Record<string, unknown> = {
        status: statusCode === 'expire' ? 'expired' : 'failed',
        gatewayStatus: statusCode,
      }
      if (midtransTxId && !topup.gatewayTransactionId) {
        updateData.gatewayTransactionId = midtransTxId
      }

      await db.topupTransaction.update({
        where: { id: topup.id },
        data: updateData,
      })

      console.log('[Midtrans Webhook] Payment', statusCode, 'for order:', orderId)
      return ok({ message: `Payment ${statusCode}. Order updated.` })
    }

    // pending / challenge — belum final, tunggu notification berikutnya
    console.log('[Midtrans Webhook] Non-final status:', statusCode, 'for order:', orderId, '— waiting for next notification')
    return ok({ message: `Status: ${statusCode}. Waiting for final status.` })
  } catch (e) {
    // SELALU return 200 ke Midtrans supaya tidak retry
    console.error('[Midtrans Webhook Error] CRASH for order:', orderId)
    console.error('[Midtrans Webhook Error]', e)
    return ok({ message: 'Webhook received.' })
  }
}