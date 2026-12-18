import { authenticate, type AuthUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { ok, serverError } from '@/lib/api-response'

// ── Format tanggal ke YYYY-MM-DD (Jakarta) ──────────
function formatDateJakarta(d: Date): string {
  return d
    .toLocaleDateString('id-ID', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    .split('/')
    .reverse()
    .join('-')
}

// ── GET /api/user/profile — Profil user + wallet info
export async function GET() {
  try {
    const auth = await authenticate()
    if ('status' in auth) return auth

    const u: AuthUser = auth.user
    const reg = await db.registration.findUnique({
      where: { id: u.id },
      select: { createdAt: true },
    })

    const data = {
      nama: u.nama,
      email: u.email,
      phone: u.phone,
      token: u.token,
      tipeAkun: u.tipeAkun as 'individu' | 'perusahaan',
      saldoRupiah: u.saldoRupiah,
      createdAt: reg?.createdAt ? formatDateJakarta(reg.createdAt) : '',
    }

    return ok(data)
  } catch (e) {
    return serverError('Gagal memuat profil', e)
  }
}