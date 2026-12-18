import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, err, serverError } from '@/lib/api-response'

// ═══════════════════════════════════════════════════════════════
// POST /api/admin/migrate-free-pages
// Migrasi satu kali: konversi sisa free pages user → saldo
// Tarif konversi: 1 halaman = Rp1.000
// Setelah migrasi, freePagesTotal & freePagesUsed di-set ke 0
// ═══════════════════════════════════════════════════════════════

const PRICE_PER_PAGE = 1000

export async function POST() {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    // Cari semua user non-internal yang masih punya free pages tersisa
    const users = await db.token.findMany({
      where: {
        isInternal: false,
        isActive: true,
        freePagesTotal: { gt: 0 },
      },
      select: {
        id: true,
        freePagesTotal: true,
        freePagesUsed: true,
        registration: { select: { nama: true, email: true } },
      },
    })

    if (users.length === 0) {
      return ok({ migratedCount: 0, message: 'Tidak ada user dengan sisa free pages.' })
    }

    let migratedCount = 0
    let totalSaldoGranted = 0

    await db.$transaction(async (tx) => {
      for (const u of users) {
        const remaining = Math.max(0, u.freePagesTotal - u.freePagesUsed)
        if (remaining === 0) continue

        const saldoToAdd = remaining * PRICE_PER_PAGE

        // Tambah saldo
        await tx.token.update({
          where: { id: u.id },
          data: {
            saldoRupiah: { increment: saldoToAdd },
            freePagesTotal: 0,
            freePagesUsed: 0,
          },
        })

        // Catat di wallet transaction
        await tx.walletTransaction.create({
          data: {
            tokenId: u.id,
            type: 'bonus',
            amount: saldoToAdd,
            pages: 0,
            description: `Migrasi ${remaining} halaman gratis → saldo Rp${saldoToAdd.toLocaleString('id-ID')}`,
          },
        })

        migratedCount++
        totalSaldoGranted += saldoToAdd
      }
    })

    return ok({
      migratedCount,
      totalSaldoGranted,
      message: `Berhasil migrasi ${migratedCount} user. Total saldo ditambahkan: Rp${totalSaldoGranted.toLocaleString('id-ID')}`,
    })
  } catch (e) {
    return serverError('Gagal melakukan migrasi', e)
  }
}

// GET: Cek berapa user yang masih punya free pages (preview)
export async function GET() {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    const users = await db.token.findMany({
      where: {
        isInternal: false,
        freePagesTotal: { gt: 0 },
      },
      select: {
        id: true,
        freePagesTotal: true,
        freePagesUsed: true,
        saldoRupiah: true,
        registration: { select: { nama: true, email: true } },
      },
    })

    const preview = users.map(u => ({
      nama: u.registration.nama,
      email: u.registration.email,
      freePagesRemaining: u.freePagesTotal - u.freePagesUsed,
      willReceive: (u.freePagesTotal - u.freePagesUsed) * PRICE_PER_PAGE,
      currentSaldo: u.saldoRupiah,
    }))

    const totalSaldo = preview.reduce((s, p) => s + p.willReceive, 0)

    return ok({
      userCount: users.length,
      totalSaldoToGrant: totalSaldo,
      users: preview,
    })
  } catch (e) {
    return serverError('Gagal memuat preview migrasi', e)
  }
}