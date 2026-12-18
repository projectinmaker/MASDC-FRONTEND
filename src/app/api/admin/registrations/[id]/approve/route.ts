import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, notFound, err, serverError } from '@/lib/api-response'

// ── Helper: generate token unik MAS-XXXXXX ────────────────
function generateTokenString(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return `MAS-${code}`
}

// ── POST: Setujui pendaftaran, buat token + bonus saldo ──
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  const { id } = await params

  try {
    const registration = await db.registration.findUnique({
      where: { id },
      include: { token: true },
    })

    if (!registration) {
      return notFound('Pendaftaran tidak ditemukan')
    }

    if (registration.isVerified) {
      return err('Pendaftaran sudah disetujui sebelumnya')
    }

    // Ambil bonus_saldo dari SystemSetting
    const bonusSetting = await db.systemSetting.findUnique({
      where: { key: 'bonus_saldo' },
    })
    const bonusSaldo = bonusSetting ? parseInt(bonusSetting.value, 10) : 10000

    // Generate token unik
    let tokenStr: string
    let tokenExists = true
    let attempts = 0
    do {
      tokenStr = generateTokenString()
      tokenExists = (await db.token.count({ where: { token: tokenStr } })) > 0
      attempts++
      if (attempts > 50) {
        return serverError('Gagal generate token unik setelah beberapa percobaan')
      }
    } while (tokenExists)

    // Jalankan dalam transaction
    const result = await db.$transaction(async (tx) => {
      // 1. Buat Token — bonus berupa saldo
      const newToken = await tx.token.create({
        data: {
          token: tokenStr,
          registrationId: registration.id,
          saldoRupiah: bonusSaldo,
          freePagesTotal: 0,
          freePagesUsed: 0,
          tipeAkun: registration.tipeAkun,
          isInternal: false,
          isActive: true,
        },
      })

      // 2. Update Registration
      await tx.registration.update({
        where: { id: registration.id },
        data: { isVerified: true, verifiedAt: new Date() },
      })

      // 3. Buat WalletTransaction untuk bonus saldo
      await tx.walletTransaction.create({
        data: {
          tokenId: newToken.id,
          type: 'bonus',
          amount: bonusSaldo,
          pages: 0,
          description: `Bonus saldo Rp${bonusSaldo.toLocaleString('id-ID')} (akun baru)`,
        },
      })

      return newToken
    })

    return ok({
      tokenId: result.id,
      token: result.token,
      nama: registration.nama,
      email: registration.email,
      bonusSaldo,
    })
  } catch (e) {
    return serverError('Gagal menyetujui pendaftaran', e)
  }
}