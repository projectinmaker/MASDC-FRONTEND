import { authenticate } from '@/lib/auth'
import { db } from '@/lib/db'
import { ok, serverError } from '@/lib/api-response'

// ═══════════════════════════════════════════════════════════════
// GET /api/auth/check
// PRD §5.1 — Cek sesi token, return profil user saat ini
// Digunakan untuk session check / saat refresh halaman
// ═══════════════════════════════════════════════════════════════

function formatDateJakarta(d: Date): string {
  const jakarta = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${jakarta.getFullYear()}-${pad(jakarta.getMonth() + 1)}-${pad(jakarta.getDate())}`
}

export async function GET() {
  try {
    const auth = await authenticate()

    // Jika authenticate() return NextResponse (error), langsung kembalikan
    if ('status' in auth) return auth

    const { user } = auth

    // Ambil createdAt dari registration
    let createdAt = ''
    try {
      const reg = await db.registration.findUnique({
        where: { id: user.id },
        select: { createdAt: true },
      })
      if (reg?.createdAt) {
        createdAt = formatDateJakarta(reg.createdAt)
      }
    } catch { /* ignore */ }

    // ── Format response sama dengan login (untuk konsistensi) ─
    const data = {
      nama: user.nama,
      email: user.email,
      phone: user.phone,
      token: user.token,
      tipeAkun: user.tipeAkun,
      role: user.role,
      saldoRupiah: user.saldoRupiah,
      isInternal: user.isInternal,
      createdAt,
    }

    return ok(data)
  } catch (error) {
    return serverError('Gagal mengecek sesi.', error)
  }
}