import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, err, serverError } from '@/lib/api-response'
import { Prisma } from '@prisma/client'
import { sendEmail, buildTokenEmail } from '@/lib/email'

// ── Helper: generate token unik MAS-XXXXXX ────────────────
function generateTokenString(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return `MAS-${code}`
}

// ── Format datetime ke "YYYY-MM-DD HH:mm" (Jakarta) ─
function formatDtJakarta(d: Date): string {
  const jakarta = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${jakarta.getFullYear()}-${pad(jakarta.getMonth() + 1)}-${pad(jakarta.getDate())} ${pad(jakarta.getHours())}:${pad(jakarta.getMinutes())}`
}

const VALID_ROLES = ['user', 'staff', 'super_admin'] as const
const VALID_TIPE_AKUN = ['individu', 'perusahaan', 'internal'] as const

// ── POST: Buat akun baru langsung dari admin panel ──────
export async function POST(request: Request) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    const body = await request.json()
    const { nama, email, whatsapp, tipeAkun, role, namaPerusahaan, bidangUsaha } = body

    // ── Validasi input ──────────────────────────────────
    if (!nama || typeof nama !== 'string' || nama.trim().length < 2) {
      return err('Nama minimal 2 karakter.')
    }
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return err('Format email tidak valid.')
    }
    if (!whatsapp || typeof whatsapp !== 'string' || whatsapp.trim().length < 8) {
      return err('Nomor WhatsApp minimal 8 digit.')
    }
    // Untuk role internal, tipeAkun otomatis di-set 'internal'
    const isInternal = role === 'staff' || role === 'super_admin'
    const finalTipeAkun = isInternal ? 'internal' : tipeAkun

    if (!VALID_TIPE_AKUN.includes(finalTipeAkun)) {
      return err('Tipe akun harus "individu", "perusahaan", atau "internal".')
    }
    if (!VALID_ROLES.includes(role)) {
      return err('Role harus "user", "staff", atau "super_admin".')
    }

    // Internal role tidak boleh pakai tipe perusahaan
    if (isInternal && tipeAkun && tipeAkun !== 'internal') {
      return err('Role staff/super_admin secara otomatis bertipe "internal".')
    }

    // Validasi tambahan untuk perusahaan
    if (tipeAkun === 'perusahaan') {
      if (!namaPerusahaan || typeof namaPerusahaan !== 'string' || namaPerusahaan.trim().length < 2) {
        return err('Nama perusahaan minimal 2 karakter.')
      }
      if (!bidangUsaha || typeof bidangUsaha !== 'string' || bidangUsaha.trim().length < 2) {
        return err('Bidang usaha harus dipilih.')
      }
    }

    // Cek email unik
    const existingReg = await db.registration.findUnique({ where: { email: email.trim().toLowerCase() } })
    if (existingReg) {
      return err('Email sudah terdaftar.')
    }

    // Cek whatsapp unik
    const existingWa = await db.registration.findFirst({ where: { whatsapp: whatsapp.trim() } })
    if (existingWa) {
      return err('Nomor WhatsApp sudah terdaftar.')
    }

    // Generate token unik
    let tokenStr: string
    let tokenExists = true
    let attempts = 0
    do {
      tokenStr = generateTokenString()
      tokenExists = (await db.token.count({ where: { token: tokenStr } })) > 0
      attempts++
      if (attempts > 50) {
        return serverError('Gagal generate token unik.')
      }
    } while (tokenExists)

    // Transaction: Registration + Token + Wallet
    const result = await db.$transaction(async (tx) => {
      const registration = await tx.registration.create({
        data: {
          nama: nama.trim(),
          email: email.trim().toLowerCase(),
          whatsapp: whatsapp.trim(),
          tipeAkun: finalTipeAkun,
          namaPerusahaan: tipeAkun === 'perusahaan' ? namaPerusahaan.trim() : undefined,
          bidangUsaha: tipeAkun === 'perusahaan' ? bidangUsaha.trim() : undefined,
          isVerified: true,
          verifiedAt: new Date(),
        },
      })

      const token = await tx.token.create({
        data: {
          token: tokenStr,
          registrationId: registration.id,
          tipeAkun: finalTipeAkun,
          role,
          isInternal,
          saldoRupiah: isInternal ? 0 : 10000,
          freePagesTotal: 0,
          freePagesUsed: 0,
          isActive: true,
        },
      })

      // Wallet transaction untuk bonus saldo (non-internal only)
      if (!isInternal) {
        await tx.walletTransaction.create({
          data: {
            tokenId: token.id,
            type: 'bonus',
            amount: 10000,
            pages: 0,
            description: `Bonus saldo Rp10.000 (akun baru - ${role})`,
          },
        })
      }

      return { registration, token }
    })

    // ── Kirim token ke email (sama seperti flow form daftar) ──
    try {
      const emailPayload = await buildTokenEmail(result.registration.nama, result.token.token)
      emailPayload.to = result.registration.email
      await sendEmail(emailPayload)
    } catch (emailErr) {
      console.error(`[admin/create-user] Gagal mengirim email ke ${result.registration.email}:`, emailErr)
      // Tidak membatalkan pembuatan akun — akun tetap dibuat, tapi email gagal
    }

    return ok({
      id: result.token.id,
      nama: result.registration.nama,
      email: result.registration.email,
      token: result.token.token,
      tipeAkun: result.token.tipeAkun,
      role: result.token.role,
      isInternal: result.token.isInternal,
      saldoRupiah: result.token.saldoRupiah,
      isActive: true,
      createdAt: formatDtJakarta(result.token.createdAt),
    })
  } catch (e) {
    return serverError('Gagal membuat akun', e)
  }
}

// ── GET: Daftar user (Token + Registration), paginasi + pencarian
export async function GET(request: Request) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)))
    const skip = (page - 1) * limit

    // Bangun where clause
    const where: Prisma.TokenWhereInput = {}
    if (search) {
      where.OR = [
        { token: { contains: search, mode: 'insensitive' } },
        { registration: {
          OR: [
            { nama: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { whatsapp: { contains: search, mode: 'insensitive' } },
            { namaPerusahaan: { contains: search, mode: 'insensitive' } },
          ],
        }},
      ]
    }

    const [total, users] = await db.$transaction([
      db.token.count({ where }),
      db.token.findMany({
        where,
        include: { registration: { select: { nama: true, email: true, whatsapp: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ])

    const items = users.map(u => ({
      id: u.id,
      nama: u.registration.nama,
      email: u.registration.email,
      token: u.token,
      tipeAkun: u.tipeAkun,
      role: u.role,
      saldoRupiah: u.saldoRupiah,
      isInternal: u.isInternal,
      isActive: u.isActive,
      deviceId: u.deviceId,
      createdAt: formatDtJakarta(u.createdAt),
    }))

    return ok({ users: items, total, page })
  } catch (e) {
    return serverError('Gagal memuat daftar user', e)
  }
}