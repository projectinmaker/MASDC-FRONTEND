import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, notFound, err, forbidden, serverError } from '@/lib/api-response'

// ── DELETE /api/admin/users/[id] — Hapus user dan semua data terkait (cascade)
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  const { id } = await params

  try {
    const user = await db.token.findUnique({
      where: { id },
      include: { registration: { select: { nama: true, email: true } } },
    })

    if (!user) {
      return notFound('User tidak ditemukan.')
    }

    // Super admin tidak boleh dihapus
    if (user.role === 'super_admin') {
      return forbidden('Akun Super Admin tidak dapat dihapus.')
    }

    // Cascade delete: Token → Registration, WalletTransaction, PageUsageLog, TopupTransaction, PromoGrant
    // Prisma onDelete: Cascade handles all child records
    await db.token.delete({ where: { id } })

    return ok({ deleted: true, nama: user.registration.nama, token: user.token })
  } catch (e) {
    return serverError('Gagal menghapus user', e)
  }
}

// ── PUT /api/admin/users/[id] — Update user (toggle active, adjust saldo, etc.)
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  const { id } = await params

  try {
    const user = await db.token.findUnique({
      where: { id },
      include: { registration: { select: { nama: true, email: true } } },
    })

    if (!user) {
      return notFound('User tidak ditemukan.')
    }

    const body = await request.json()

    // Super admin tidak boleh diubah statusnya
    if (user.role === 'super_admin' && 'isActive' in body) {
      return forbidden('Akun Super Admin tidak dapat dinonaktifkan.')
    }

    const data: Record<string, unknown> = {}

    if ('isActive' in body) {
      data.isActive = Boolean(body.isActive)
    }
    if ('saldoRupiah' in body) {
      const val = parseInt(body.saldoRupiah, 10)
      if (isNaN(val) || val < 0) return err('saldoRupiah harus berupa angka non-negatif')
      data.saldoRupiah = val
    }
    if ('resetDeviceId' in body && body.resetDeviceId === true) {
      data.deviceId = null
    }

    if (Object.keys(data).length === 0) {
      return err('Tidak ada field yang diupdate.')
    }

    const updated = await db.token.update({
      where: { id },
      data,
      include: { registration: { select: { nama: true, email: true } } },
    })

    return ok({
      id: updated.id,
      nama: updated.registration.nama,
      email: updated.registration.email,
      token: updated.token,
      tipeAkun: updated.tipeAkun,
      saldoRupiah: updated.saldoRupiah,
      isInternal: updated.isInternal,
      isActive: updated.isActive,
    })
  } catch (e) {
    return serverError('Gagal mengupdate user', e)
  }
}