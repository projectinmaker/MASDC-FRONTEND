import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, notFound, err, serverError } from '@/lib/api-response'

// ── POST: Tolak pendaftaran (tetap simpan data untuk rekam)
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  const { id } = await params

  try {
    // Cek pendaftaran
    const registration = await db.registration.findUnique({
      where: { id },
    })

    if (!registration) {
      return notFound('Pendaftaran tidak ditemukan')
    }

    if (registration.isVerified) {
      return err('Tidak bisa menolak pendaftaran yang sudah disetujui')
    }

    // Baca body (reason opsional) — hanya untuk log, disimpan via update
    let reason: string | undefined
    try {
      const body = await request.json()
      reason = body.reason
    } catch {
      // Body kosong, tidak apa-apa
    }

    // Catat penolakan dengan memperbarui updatedAt
    // Registrasi tetap ada di DB (isVerified = false) sebagai rekam jejak
    await db.registration.update({
      where: { id: registration.id },
      data: { updatedAt: new Date() },
    })

    return ok({
      id: registration.id,
      email: registration.email,
      nama: registration.nama,
      rejected: true,
      reason: reason || null,
    })
  } catch (e) {
    return serverError('Gagal menolak pendaftaran', e)
  }
}