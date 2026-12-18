import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, notFound, err, serverError } from '@/lib/api-response'

// ── Helper: format date to Asia/Jakarta ──────────────────────
function toJakarta(date: Date | null): string | null {
  if (!date) return null
  try {
    return new Date(date).toLocaleString('sv-SE', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return date.toISOString()
  }
}

// ── PUT: Update voucher
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  const { id } = await params

  try {
    const body = await request.json()

    // Cek voucher ada
    const existing = await db.voucher.findUnique({ where: { id } })
    if (!existing) return notFound('Voucher tidak ditemukan')

    // Field yang boleh diupdate — sesuai model Voucher
    const data: Record<string, unknown> = {}

    if ('code' in body && body.code) {
      const normalizedCode = String(body.code).trim().toUpperCase()
      if (!/^[A-Z0-9-]+$/.test(normalizedCode) || normalizedCode.length < 4) {
        return err('Kode voucher harus uppercase, alphanumeric+dash, minimal 4 karakter')
      }
      // Cek keunikan jika kode berubah
      if (normalizedCode !== existing.code) {
        const dup = await db.voucher.findUnique({ where: { code: normalizedCode } })
        if (dup) return err('Kode voucher sudah digunakan')
      }
      data.code = normalizedCode
    }
    if ('bonusPages' in body && typeof body.bonusPages === 'number') {
      if (body.bonusPages < 1) return err('bonusPages harus positif')
      data.bonusPages = body.bonusPages
    }
    if ('minTopupAmount' in body && typeof body.minTopupAmount === 'number') {
      if (body.minTopupAmount < 0) return err('minTopupAmount harus non-negatif')
      data.minTopupAmount = body.minTopupAmount
    }
    if ('maxUses' in body) {
      if (body.maxUses === null || body.maxUses === undefined) {
        data.maxUses = null
      } else if (typeof body.maxUses === 'number' && body.maxUses >= 1) {
        data.maxUses = body.maxUses
      } else {
        return err('maxUses harus angka positif atau null')
      }
    }
    if ('isActive' in body) {
      data.isActive = Boolean(body.isActive)
    }
    if ('expiresAt' in body) {
      if (body.expiresAt === null || body.expiresAt === '') {
        data.expiresAt = null
      } else {
        const d = new Date(body.expiresAt)
        if (isNaN(d.getTime())) return err('Format expiresAt tidak valid')
        data.expiresAt = d
      }
    }

    if (Object.keys(data).length === 0) {
      return err('Tidak ada field yang diupdate')
    }

    const updated = await db.voucher.update({
      where: { id },
      data,
      include: { _count: { select: { uses: true } } },
    })

    return ok({
      id: updated.id,
      code: updated.code,
      bonusPages: updated.bonusPages,
      minTopupAmount: updated.minTopupAmount,
      maxUses: updated.maxUses,
      currentUses: updated.currentUses,
      isActive: updated.isActive,
      expiresAt: toJakarta(updated.expiresAt),
      useCount: updated._count.uses,
      createdAt: toJakarta(updated.createdAt),
    })
  } catch (e) {
    return serverError('Gagal mengupdate voucher', e)
  }
}

// ── DELETE: Hapus voucher beserta uses-nya
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  const { id } = await params

  try {
    const existing = await db.voucher.findUnique({ where: { id } })
    if (!existing) return notFound('Voucher tidak ditemukan')

    // Hapus uses dulu (cascade juga menangani, tapi eksplisit lebih aman)
    await db.voucherUse.deleteMany({ where: { voucherId: id } })
    await db.voucher.delete({ where: { id } })

    return ok({ deleted: true, id })
  } catch (e) {
    return serverError('Gagal menghapus voucher', e)
  }
}