import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, err, notFound, serverError } from '@/lib/api-response'

// ═══════════════════════════════════════════════════════════════
// GET /api/auth/registration-status?email=xxx@example.com
// Cek status pendaftaran: approved / not_found
// (Registrasi sekarang auto-approve, tidak ada status pending)
// ═══════════════════════════════════════════════════════════════

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const email = searchParams.get('email')

    // ── Validasi parameter ────────────────────────────────────
    if (!email || typeof email !== 'string') {
      return err('Parameter email wajib diisi.')
    }

    const trimmedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return err('Format email tidak valid.')
    }

    // ── Cari data registrasi ──────────────────────────────────
    const registration = await db.registration.findUnique({
      where: { email: trimmedEmail },
    })

    if (!registration) {
      return notFound('Email tidak ditemukan dalam sistem.')
    }

    // ── Status (auto-approve, jadi selalu approved jika ada) ──
    return ok({
      status: 'approved',
      message: 'Akun Anda sudah aktif. Gunakan token yang dikirim ke email Anda untuk login.',
    })
  } catch (error) {
    return serverError('Gagal mengecek status pendaftaran.', error)
  }
}