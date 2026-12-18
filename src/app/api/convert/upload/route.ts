import { db } from '@/lib/db'
import { authenticate } from '@/lib/auth'
import { ok, err, serverError } from '@/lib/api-response'
import { saveUploadedFile } from '@/lib/storage'
import crypto from 'crypto'
import path from 'fs'

// ── Next.js route config: allow large uploads (up to 2 GB) ──
export const maxDuration = 60

// ═══════════════════════════════════════════════════════════════
// POST /api/convert/upload — Upload PDF files for conversion
// Flow: Client → Validate limits → Save to disk → Analyze → Return
// ═══════════════════════════════════════════════════════════════

export async function POST(request: Request) {
  try {
    const auth = await authenticate()
    if ('status' in auth) return auth

    // ── 1. Read admin-configured limits from DB ──────────
    const settings = await db.systemSetting.findMany({
      where: {
        key: { in: ['max_file_size_mb', 'max_files_per_batch'] },
      },
      select: { key: true, value: true },
    })

    const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]))
    const maxFileSizeMb = parseInt(settingsMap.max_file_size_mb || '50', 10)
    const maxFilesPerBatch = parseInt(settingsMap.max_files_per_batch || '500', 10)
    const maxFileSizeBytes = maxFileSizeMb * 1024 * 1024

    // ── 2. Parse FormData ───────────────────────────────
    const formData = await request.formData()
    const toolSlug = formData.get('toolSlug') as string | null

    if (!toolSlug) {
      return err('toolSlug wajib diisi.')
    }

    // Collect all file entries
    const fileEntries: File[] = []
    const files = formData.getAll('files')
    for (const f of files) {
      if (f instanceof File) {
        fileEntries.push(f)
      }
    }

    if (fileEntries.length === 0) {
      return err('Tidak ada file yang dipilih.')
    }

    // ── 3. Validate file count ──────────────────────────
    if (fileEntries.length > maxFilesPerBatch) {
      return err(
        `Jumlah file melebihi batas. Maksimal ${maxFilesPerBatch} file per batch, Anda memilih ${fileEntries.length} file.`,
        400,
      )
    }

    // ── 4. Validate each file extension and size ────────
    const oversizedFiles: string[] = []
    const invalidFiles: string[] = []

    for (const f of fileEntries) {
      if (!f.name.toLowerCase().endsWith('.pdf')) {
        invalidFiles.push(f.name)
      }
      if (f.size > maxFileSizeBytes) {
        oversizedFiles.push(`${f.name} (${(f.size / (1024 * 1024)).toFixed(1)}MB)`)
      }
    }

    if (invalidFiles.length > 0) {
      return err(`Hanya file PDF yang diperbolehkan. File tidak valid: ${invalidFiles.slice(0, 3).join(', ')}${invalidFiles.length > 3 ? ` dan ${invalidFiles.length - 3} lainnya` : ''}`)
    }

    if (oversizedFiles.length > 0) {
      return err(
        `${oversizedFiles.length > 1 ? 'Beberapa file' : 'File'} melebihi batas ukuran ${maxFileSizeMb}MB: ${oversizedFiles.slice(0, 3).join(', ')}${oversizedFiles.length > 3 ? ` dan ${oversizedFiles.length - 3} lainnya` : ''}`,
        400,
      )
    }

    // ── 5. Validate tool exists and is active ───────────
    const tool = await db.toolConfig.findUnique({
      where: { toolSlug },
    })

    if (!tool || !tool.isActive) {
      return err('Tool tidak ditemukan atau tidak aktif.', 404)
    }

    if (auth.user.role !== 'super_admin' && tool.isMaintenance) {
      return err(tool.maintenanceMessage ?? 'Tool sedang dalam maintenance.', 503)
    }

    // ── 6. Generate jobId & save files ──────────────────
    const jobId = crypto.randomUUID()

    const savedFiles: Array<{
      name: string
      pages: number
      isScanned: boolean
      size: number
    }> = []

    for (const f of fileEntries) {
      // Save file to storage
      const arrayBuffer = await f.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      await saveUploadedFile(jobId, f.name, buffer)

      // Mock analysis: estimate pages from file size
      // In production, use a PDF library (pdf-parse, pdf-lib) for actual page count
      const sizeKB = f.size / 1024
      const estimatedPages = Math.max(1, Math.round(sizeKB / 100)) // ~100KB per page

      // Mock scan detection: files > 5MB with few "pages" per MB are likely scanned
      const pagesPerMB = sizeKB > 0 ? (estimatedPages / (f.size / (1024 * 1024))) : 0
      const isScanned = f.size > 5 * 1024 * 1024 && pagesPerMB < 2

      savedFiles.push({
        name: f.name,
        pages: estimatedPages,
        isScanned,
        size: f.size,
      })
    }

    // ── 7. Return result ────────────────────────────────
    const totalPages = savedFiles.reduce((sum, f) => sum + f.pages, 0)
    const hasScannedFiles = savedFiles.some((f) => f.isScanned)

    return ok({
      jobId,
      toolSlug,
      files: savedFiles,
      totalPages,
      hasScannedFiles,
      message: `${savedFiles.length} file berhasil diupload.`,
    })
  } catch (e) {
    if (e instanceof TypeError && e.message.includes('FormData')) {
      return err('Gagal membaca data upload. Silakan coba lagi.')
    }
    return serverError('Gagal mengupload file', e)
  }
}