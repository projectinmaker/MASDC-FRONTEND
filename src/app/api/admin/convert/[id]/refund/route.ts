import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, err, notFound, serverError } from '@/lib/api-response'

// ── POST /api/admin/convert/[id]/refund — Refund manual (PRD §5.10)
//    Hanya status "success" yang bisa di-refund (sudah terpotong)
// ───────────────────────────────────────────────────────────────
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    const { id } = await params

    // ── Look up the usage log ───────────────────────────
    const log = await db.pageUsageLog.findUnique({
      where: { id },
      include: { token: true },
    })

    if (!log) {
      return notFound('Log konversi tidak ditemukan.')
    }

    if (log.status !== 'success') {
      return err(
        `Hanya konversi dengan status "success" yang bisa di-refund. Status saat ini: ${log.status}`,
        400,
      )
    }

    if (log.costRupiah <= 0) {
      return err('Tidak ada saldo yang bisa di-refund (konversi menggunakan free pages).', 400)
    }

    // ── Atomic refund transaction ───────────────────────
    const result = await db.$transaction(async (tx) => {
      // 1. Create WalletTransaction (refund)
      await tx.walletTransaction.create({
        data: {
          tokenId: log.tokenId,
          type: 'refund',
          amount: log.costRupiah,
          pages: log.pages,
          toolSlug: log.toolSlug,
          description: `Refund ${log.toolName} — ${log.fileName ?? 'file'}`,
          referenceId: log.id,
        },
      })

      // 2. Credit saldo back to user's Token
      const updatedToken = await tx.token.update({
        where: { id: log.tokenId },
        data: {
          saldoRupiah: { increment: log.costRupiah },
        },
      })

      // 3. Update PageUsageLog status to "refunded"
      await tx.pageUsageLog.update({
        where: { id: log.id },
        data: { status: 'refunded' },
      })

      return updatedToken
    })

    return ok({
      refundAmount: log.costRupiah,
      newSaldo: result.saldoRupiah,
      message: `Refund berhasil untuk ${log.fileName ?? 'file'}`,
    })
  } catch (e) {
    return serverError('Gagal melakukan refund', e)
  }
}