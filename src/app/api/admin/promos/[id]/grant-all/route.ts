import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, notFound, serverError } from '@/lib/api-response'
import { Prisma } from '@prisma/client'

// ── POST: Berikan bonus promo ke semua user aktif yang belum klaim
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  const { id } = await params

  try {
    // Cek promo
    const promo = await db.promo.findUnique({ where: { id } })
    if (!promo) return notFound('Promo tidak ditemukan')

    // Cari user aktif, non-internal, yang belum klaim promo ini
    const eligibleTokens = await db.token.findMany({
      where: {
        isActive: true,
        isInternal: false,
        // Tidak punya PromoGrant untuk promo ini
        promoGrants: { none: { promoId: id } },
      },
      select: { id: true },
    })

    if (eligibleTokens.length === 0) {
      return ok({ grantedCount: 0, message: 'Tidak ada user yang belum klaim promo ini' })
    }

    // Proses dalam transaction
    const grantedCount = await db.$transaction(async (tx) => {
      let count = 0

      for (const t of eligibleTokens) {
        // 1. Buat PromoGrant
        await tx.promoGrant.create({
          data: {
            tokenId: t.id,
            promoId: id,
            bonusPages: promo.bonusPages,
          },
        })

        // 2. Tambah freePagesTotal
        await tx.token.update({
          where: { id: t.id },
          data: { freePagesTotal: { increment: promo.bonusPages } },
        })

        // 3. Buat WalletTransaction
        await tx.walletTransaction.create({
          data: {
            tokenId: t.id,
            type: 'bonus_promo',
            amount: 0,
            pages: promo.bonusPages,
            description: `Bonus ${promo.bonusPages} halaman dari promo "${promo.name}" (grant all)`,
          },
        })

        count++
      }

      return count
    })

    return ok({ grantedCount })
  } catch (e) {
    return serverError('Gagal memberikan bonus promo', e)
  }
}