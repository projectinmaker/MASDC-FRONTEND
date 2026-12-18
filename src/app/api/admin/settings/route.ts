import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, err, serverError } from '@/lib/api-response'
import type { Prisma } from '@prisma/client'

// ── Default settings jika belum ada di DB ──────────────────
const DEFAULTS: Record<string, { value: string; type: string; label: string; description?: string }> = {
  default_price_per_page: { value: '1000', type: 'number', label: 'Harga per Halaman', description: 'Rupiah per halaman convert (kecuali rename faktur)' },
  price_rename_per_file: { value: '100', type: 'number', label: 'Harga Rename per File', description: 'Rupiah per file rename faktur pajak' },
  bonus_saldo: { value: '10000', type: 'number', label: 'Bonus Saldo Akun Baru (Rp)', description: 'Saldo gratis untuk akun baru' },
  min_topup_amount: { value: '10000', type: 'number', label: 'Minimum Top-up', description: 'Nominal minimum top-up saldo (Rupiah)' },
  device_lock_enabled: { value: 'false', type: 'boolean', label: 'Device Lock', description: 'Batasi akses akun hanya dari 1 device' },
  max_file_size_mb: { value: '50', type: 'number', label: 'Max Ukuran File', description: 'Ukuran maksimal file PDF yang bisa diupload (MB)' },
  max_files_per_batch: { value: '500', type: 'number', label: 'Max File per Batch', description: 'Jumlah maksimal file dalam satu batch upload' },
  email_subject: { value: 'Token Login Anda — MAS Digital Converter', type: 'string', label: 'Subject Email Token', description: 'Subjek email saat kirim token ke user baru. Placeholder: {{nama}}, {{token}}, {{tahun}}' },
  email_body: { value: '', type: 'string', label: 'Body HTML Email Token', description: 'Isi HTML email token. Kosongkan untuk menggunakan template default. Placeholder: {{nama}}, {{token}}, {{tahun}}' },
}

// ── Ensure all default settings exist in DB ─────────────────
async function ensureDefaults() {
  const keys = Object.keys(DEFAULTS)
  const existing = await db.systemSetting.findMany({
    where: { key: { in: keys } },
  })
  const existingKeys = new Set(existing.map(s => s.key))
  const missing = keys.filter(k => !existingKeys.has(k))

  if (missing.length > 0) {
    await db.systemSetting.createMany({
      data: missing.map(k => ({
        key: k,
        value: DEFAULTS[k].value,
        label: DEFAULTS[k].label,
        description: DEFAULTS[k].description || null,
        type: DEFAULTS[k].type,
      })),
    })
  }
}

// ── GET: Ambil semua setting sebagai flat object ────────────
export async function GET() {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    await ensureDefaults()
    const settings = await db.systemSetting.findMany({ orderBy: { key: 'asc' } })

    const flat: Record<string, string> = {}
    for (const s of settings) {
      flat[s.key] = s.value
    }

    // Ensure all keys exist (fallback to defaults)
    for (const [key, def] of Object.entries(DEFAULTS)) {
      if (!(key in flat)) {
        flat[key] = def.value
      }
    }

    return ok({ settings: flat })
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e)
    return err(`Gagal memuat pengaturan: ${detail}`, 500)
  }
}

// ── PUT: Update banyak setting sekaligus ────────────────────
export async function PUT(request: Request) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    const body = await request.json()
    const { settings } = body as { settings: Record<string, string> }

    if (!settings || typeof settings !== 'object') {
      return err('Body harus berisi objek "settings"')
    }

    await ensureDefaults()

    const keys = Object.keys(settings)
    const existing = await db.systemSetting.findMany({
      where: { key: { in: keys } },
    })
    const existingMap = new Map(existing.map(s => [s.key, s]))

    const updates: Prisma.SystemSettingUpdateManyMutationInput[] = []
    const whereClauses: Prisma.SystemSettingWhereUniqueInput[] = []

    for (const key of keys) {
      const raw = settings[key]
      const record = existingMap.get(key)!
      let parsedValue: string

      if (record.type === 'number') {
        const num = parseInt(raw, 10)
        if (isNaN(num)) return err(`Nilai "${key}" harus berupa angka`)
        parsedValue = String(num)
      } else if (record.type === 'boolean') {
        parsedValue = raw === 'true' ? 'true' : 'false'
      } else {
        parsedValue = raw
      }

      whereClauses.push({ key })
      updates.push({ value: parsedValue })
    }

    await db.$transaction(
      keys.map((key, i) =>
        db.systemSetting.update({
          where: { key },
          data: { value: updates[i].value },
        })
      )
    )

    return ok({ message: 'Pengaturan berhasil disimpan.' })
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e)
    return err(`Gagal menyimpan pengaturan: ${detail}`, 500)
  }
}