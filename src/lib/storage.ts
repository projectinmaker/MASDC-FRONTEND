import fs from 'fs'
import path from 'path'

// ═══════════════════════════════════════════════════════════════
// File Storage Utilities — MAS Digital Converter v6
// Development: local filesystem. Production: swap ke S3/CDN.
// ═══════════════════════════════════════════════════════════════

// Direktori dasar (relatif terhadap project root)
const UPLOAD_DIR = 'storage/uploads' // PDF yang diupload user
const RESULT_DIR = 'storage/results' // File hasil konversi (Excel, dll)

// ── Pastikan direktori ada, buat jika belum ─────────────────
export function ensureDir(dir: string): void {
  const fullPath = path.join(process.cwd(), dir)
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true })
  }
}

// ── Path untuk file upload ─────────────────────────────────
export function getUploadPath(jobId: string, fileName: string): string {
  return path.join(UPLOAD_DIR, jobId, fileName)
}

// ── Path untuk file hasil ──────────────────────────────────
export function getResultPath(jobId: string, fileName: string): string {
  return path.join(RESULT_DIR, jobId, fileName)
}

// ── Simpan file upload ke storage ──────────────────────────
// Mengembalikan path relatif yang disimpan
export async function saveUploadedFile(
  jobId: string,
  fileName: string,
  buffer: Buffer,
): Promise<string> {
  const filePath = getUploadPath(jobId, fileName)
  const fullPath = path.join(process.cwd(), filePath)
  ensureDir(path.dirname(filePath))

  fs.writeFileSync(fullPath, buffer)
  return filePath
}

// ── Simpan file hasil konversi ke storage ──────────────────
// Mengembalikan path relatif yang disimpan
export async function saveResultFile(
  jobId: string,
  fileName: string,
  buffer: Buffer,
): Promise<string> {
  const filePath = getResultPath(jobId, fileName)
  const fullPath = path.join(process.cwd(), filePath)
  ensureDir(path.dirname(filePath))

  fs.writeFileSync(fullPath, buffer)
  return filePath
}

// ── Baca file hasil konversi ───────────────────────────────
// Mengembalikan null jika file tidak ditemukan
export function getResultFile(jobId: string, fileName: string): Buffer | null {
  const filePath = getResultPath(jobId, fileName)
  const fullPath = path.join(process.cwd(), filePath)

  if (!fs.existsSync(fullPath)) {
    return null
  }

  return fs.readFileSync(fullPath)
}

// ── Hapus semua file untuk sebuah job ──────────────────────
export function deleteJobFiles(jobId: string): void {
  // Hapus file upload
  const uploadDir = path.join(process.cwd(), UPLOAD_DIR, jobId)
  if (fs.existsSync(uploadDir)) {
    fs.rmSync(uploadDir, { recursive: true, force: true })
  }

  // Hapus file hasil
  const resultDir = path.join(process.cwd(), RESULT_DIR, jobId)
  if (fs.existsSync(resultDir)) {
    fs.rmSync(resultDir, { recursive: true, force: true })
  }
}