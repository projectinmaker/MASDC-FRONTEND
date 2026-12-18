import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, notFound, err, serverError } from '@/lib/api-response'

// ═══════════════════════════════════════════════════════════════
// DELETE /api/admin/registrations/[id] — Hapus pendaftaran
// Jika sudah verified (punya Token), cascade hapus semua data:
//   Token → WalletTransaction, PageUsageLog, TopupTransaction, VoucherUse → Registration
// Jika belum verified, langsung hapus Registration saja.
// ═══════════════════════════════════════════════════════════════
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  const { id } = await params

  try {
    const registration = await db.registration.findUnique({
      where: { id },
      include: { token: { select: { id: true, token: true, role: true } } },
    })

    if (!registration) {
      return notFound('Pendaftaran tidak ditemukan.')
    }

    // Jika punya token dengan role super_admin, tolak hapus
    if (registration.token && registration.token.role === 'super_admin') {
      return err('Akun Super Admin tidak dapat dihapus.')
    }

    // Jika punya token, hapus token (cascade akan menghapus registration + semua child)
    if (registration.token) {
      await db.token.delete({ where: { id: registration.token.id } })
    } else {
      // Tidak punya token, hapus registration langsung
      await db.registration.delete({ where: { id } })
    }

    return ok({
      deleted: true,
      nama: registration.nama,
      email: registration.email,
      hadToken: !!registration.token,
    })
  } catch (e) {
    return serverError('Gagal menghapus pendaftaran', e)
  }
}