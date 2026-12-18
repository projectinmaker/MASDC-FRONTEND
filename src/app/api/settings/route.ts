import { db } from '@/lib/db'
import { ok, serverError } from '@/lib/api-response'

// ═══════════════════════════════════════════════════════════════
// GET /api/settings
// Public endpoint — return user-facing settings (tanpa auth)
// ═══════════════════════════════════════════════════════════════

const DEFAULTS: Record<string, string> = {
  min_topup_amount: '10000',
  bonus_saldo: '10000',
  harga_per_halaman: '1000',
  harga_rename_per_file: '100',
  max_file_size_mb: '50',
  max_files_per_batch: '500',
}

export async function GET() {
  try {
    const keys = Object.keys(DEFAULTS)
    const rows = await db.systemSetting.findMany({
      where: { key: { in: keys } },
      select: { key: true, value: true },
    })

    const settings: Record<string, string> = { ...DEFAULTS }
    for (const row of rows) {
      settings[row.key] = row.value
    }

    return ok({
      minTopupAmount: parseInt(settings.min_topup_amount, 10) || 10000,
      bonusSaldo: parseInt(settings.bonus_saldo, 10) || 10000,
      hargaPerHalaman: parseInt(settings.harga_per_halaman, 10) || 1000,
      hargaRenamePerFile: parseInt(settings.harga_rename_per_file, 10) || 100,
      maxFileSizeMb: parseInt(settings.max_file_size_mb, 10) || 50,
      maxFilesPerBatch: parseInt(settings.max_files_per_batch, 10) || 500,
    })
  } catch (e) {
    return serverError('Gagal memuat pengaturan.', e)
  }
}