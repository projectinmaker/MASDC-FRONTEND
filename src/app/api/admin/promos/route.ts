import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, created, err, serverError } from '@/lib/api-response'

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

// ── GET: List all vouchers with use count
export async function GET() {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    const vouchers = await db.voucher.findMany({
      include: { _count: { select: { uses: true } } },
      orderBy: { createdAt: 'desc' },
    })

    const data = vouchers.map(v => ({
      id: v.id,
      code: v.code,
      bonusPages: v.bonusPages,
      minTopupAmount: v.minTopupAmount,
      maxUses: v.maxUses,
      currentUses: v.currentUses,
      isActive: v.isActive,
      expiresAt: toJakarta(v.expiresAt),
      useCount: v._count.uses,
      createdAt: toJakarta(v.createdAt),
    }))

    return ok(data)
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e)
    return err(`Gagal memuat daftar voucher: ${detail}`, 500)
  }
}

// ── POST: Create new voucher
export async function POST(request: Request) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    const body = await request.json()
    const {
      code,
      bonusPages,
      minTopupAmount,
      maxUses,
      expiresAt,
      isActive,
    } = body

    // Validate code
    if (!code || typeof code !== 'string') {
      return err('Field "code" wajib diisi')
    }
    const normalizedCode = code.trim().toUpperCase()
    if (!/^[A-Z0-9-]+$/.test(normalizedCode) || normalizedCode.length < 4) {
      return err('Kode voucher harus uppercase, alphanumeric+dash, minimal 4 karakter')
    }

    // Validate bonusPages
    const finalBonusPages = bonusPages ?? 5
    if (typeof finalBonusPages !== 'number' || finalBonusPages < 1) {
      return err('Field "bonusPages" harus berupa angka positif')
    }

    // Validate minTopupAmount
    const finalMinTopup = minTopupAmount ?? 50000
    if (typeof finalMinTopup !== 'number' || finalMinTopup < 0) {
      return err('Field "minTopupAmount" harus berupa angka non-negatif')
    }

    // Validate maxUses (optional)
    if (maxUses !== undefined && maxUses !== null) {
      if (typeof maxUses !== 'number' || maxUses < 1) {
        return err('Field "maxUses" harus berupa angka positif atau null')
      }
    }

    // Validate expiresAt (optional)
    let parsedExpiry: Date | null = null
    if (expiresAt) {
      const d = new Date(expiresAt)
      if (isNaN(d.getTime())) {
        return err('Format "expiresAt" tidak valid')
      }
      parsedExpiry = d
    }

    // Check code uniqueness
    const existing = await db.voucher.findUnique({
      where: { code: normalizedCode },
    })
    if (existing) {
      return err('Kode voucher sudah digunakan')
    }

    const voucher = await db.voucher.create({
      data: {
        code: normalizedCode,
        bonusPages: finalBonusPages,
        minTopupAmount: finalMinTopup,
        maxUses: maxUses ?? null,
        expiresAt: parsedExpiry,
        isActive: isActive !== false,
      },
    })

    return created({
      id: voucher.id,
      code: voucher.code,
      bonusPages: voucher.bonusPages,
      minTopupAmount: voucher.minTopupAmount,
      maxUses: voucher.maxUses,
      currentUses: voucher.currentUses,
      isActive: voucher.isActive,
      expiresAt: toJakarta(voucher.expiresAt),
      useCount: 0,
      createdAt: toJakarta(voucher.createdAt),
    })
  } catch (e) {
    return serverError('Gagal membuat voucher', e)
  }
}