import { PDFDocument } from 'pdf-lib'
import { execFile } from 'child_process'
import { inflateSync } from 'zlib'

// ═══════════════════════════════════════════════════════════════
// PDF Processing Utilities — MAS Digital Converter v8
// 4 method: pdf-lib → PyMuPDF (Python) → raw regex → decomp regex
// v8: Tambah PyMuPDF fallback untuk encrypted + ObjStm PDF
//      (pdf-lib & regex GAGAL pada PDF bank yang di-encrypt)
// ═══════════════════════════════════════════════════════════════

// ── Method 4: PyMuPDF via Python subprocess ─────────────
//    Handles encrypted PDFs, ObjStm, linearized, semua format
//   Requires: python3 + pymupdf (fitz) installed on server
// ───────────────────────────────────────────────────────────
const PYMUPDF_SCRIPT = 'import sys,fitz;d=fitz.open(stream=sys.stdin.buffer.read(),filetype="pdf");print(len(d));d.close()'
const PYMUPDF_PYTHON_BIN = process.env.PYMUPDF_PYTHON_BIN || 'python3'

function countPdfPagesPyMuPDF(buffer: ArrayBuffer): Promise<{ count: number; error: string | null }> {
  return new Promise((resolve) => {
    const proc = execFile(
      PYMUPDF_PYTHON_BIN,
      ['-c', PYMUPDF_SCRIPT],
      { timeout: 15_000, maxBuffer: 1024 },
      (error, stdout) => {
        if (error) {
          // Check if PyMuPDF is not installed
          const msg = error.message || ''
          const notInstalled = msg.includes('ModuleNotFoundError') || msg.includes('No module named')
          resolve({
            count: 0,
            error: notInstalled ? 'pymupdf-not-installed' : msg.substring(0, 200),
          })
        } else {
          const n = parseInt(stdout.trim(), 10)
          resolve({ count: isNaN(n) ? 0 : n, error: null })
        }
      }
    )
    proc.stdin!.end(Buffer.from(buffer))
  })
}

// ── Regex fallback: baca /Count dari page tree PDF ────────
function countPdfPagesRegex(raw: string): number {
  const forward = raw.match(/\/Type\s*\/Pages\b.{0,500}?\/Count\s+(\d+)/s)
  if (forward && parseInt(forward[1]) > 0) return parseInt(forward[1])

  const reverse = raw.match(/\/Count\s+(\d+).{0,500}?\/Type\s*\/Pages\b/s)
  if (reverse && parseInt(reverse[1]) > 0) return parseInt(reverse[1])

  const allForward = raw.match(/\/Type\s*\/Pages\b.*?\/Count\s+(\d+)/gs)
  const allReverse = raw.match(/\/Count\s+(\d+).*?\/Type\s*\/Pages\b/gs)
  const allMatches = [...(allForward || []), ...(allReverse || [])]
  if (allMatches.length > 0) {
    const counts = allMatches
      .map((m) => { const num = m.match(/\/Count\s+(\d+)/); return num ? parseInt(num[1]) : 0 })
      .filter((c) => c > 0)
    if (counts.length > 0) return Math.max(...counts)
  }

  const pageObjMatches = raw.match(/\/Type\s*\/Page(?!s)\b/g)
  if (pageObjMatches && pageObjMatches.length > 0) return pageObjMatches.length

  return 0
}

// ── Scan decompressed streams untuk /Count ────────────────
function countFromDecompressedStreams(buffer: ArrayBuffer): number {
  const buf = Buffer.from(buffer)
  let combined = ''
  const streamNl = Buffer.from('stream\n')
  const streamCrNl = Buffer.from('stream\r\n')
  const endstreamNl = Buffer.from('\nendstream')
  const endstreamCrNl = Buffer.from('\r\nendstream')
  let pos = 0
  while (pos < buf.length) {
    let startIdx = buf.indexOf(streamNl, pos)
    const startIdxR = buf.indexOf(streamCrNl, pos)
    if (startIdx === -1 || (startIdxR !== -1 && startIdxR < startIdx)) startIdx = startIdxR
    if (startIdx === -1) break
    const afterStream = startIdx + (buf[startIdx + 6] === 0x0d ? 8 : 7)
    let endIdx = buf.indexOf(endstreamNl, afterStream)
    const endIdxR = buf.indexOf(endstreamCrNl, afterStream)
    if (endIdx === -1 || (endIdxR !== -1 && endIdxR < endIdx)) endIdx = endIdxR
    if (endIdx === -1) break
    const streamData = buf.subarray(afterStream, endIdx)
    try { combined += inflateSync(streamData).toString('latin1') } catch { combined += streamData.toString('latin1') }
    pos = endIdx + (buf[endIdx] === 0x0d ? 12 : 11)
  }
  if (combined.length === 0) return 0
  return countPdfPagesRegex(combined)
}

// ── Hitung jumlah halaman PDF ──────────────────────────────
//    Prioritas: pdf-lib → PyMuPDF → raw regex → decomp regex
// ───────────────────────────────────────────────────────────
export async function countPdfPages(buffer: ArrayBuffer): Promise<number> {
  const fileSizeKB = (buffer.byteLength / 1024).toFixed(1)
  const methods: { name: string; count: number }[] = []

  // Method 1: pdf-lib ( tercepat, untuk PDF standar )
  try {
    const doc = await PDFDocument.load(buffer, { ignoreEncryption: true })
    const libCount = doc.getPageCount()
    if (libCount > 0) {
      methods.push({ name: 'pdf-lib', count: libCount })
    }
  } catch (e) {
    console.warn(`[pdf-utils] pdf-lib failed (${fileSizeKB} KB):`, e instanceof Error ? e.message : e)
  }

  // Method 2: PyMuPDF via Python ( handles encrypted + ObjStm PDFs )
  //    Dipicu jika pdf-lib gagal ATAU mengembalikan hasil yang mencurigakan
  const pdfLibFailed = methods.length === 0
  if (pdfLibFailed) {
    try {
      const pymupdf = await countPdfPagesPyMuPDF(buffer)
      if (pymupdf.error === 'pymupdf-not-installed') {
        console.warn('[pdf-utils] PyMuPDF not installed, skipping')
      } else if (pymupdf.error) {
        console.warn(`[pdf-utils] PyMuPDF error (${fileSizeKB} KB):`, pymupdf.error)
      } else if (pymupdf.count > 0) {
        methods.push({ name: 'pymupdf', count: pymupdf.count })
      }
    } catch (e) {
      console.warn('[pdf-utils] PyMuPDF subprocess failed:', e instanceof Error ? e.message : e)
    }
  }

  // Method 3: Raw regex ( fallback untuk PDF tanpa encryption )
  const raw = new TextDecoder('latin1', { fatal: false }).decode(new Uint8Array(buffer))
  const regexCount = countPdfPagesRegex(raw)
  if (regexCount > 0) {
    methods.push({ name: 'regex-raw', count: regexCount })
  }

  // Method 4: Decompressed streams ( fallback terakhir )
  if (methods.length === 0) {
    try {
      const decompCount = countFromDecompressedStreams(buffer)
      if (decompCount > 0) {
        methods.push({ name: 'regex-decompressed', count: decompCount })
      }
    } catch (e) {
      console.warn(`[pdf-utils] decompressed stream scan failed:`, e instanceof Error ? e.message : e)
    }
  }

  // ── Keputusan akhir ──
  if (methods.length === 0) {
    console.error(`[pdf-utils] ALL methods failed for ${fileSizeKB} KB file — returning 1 as absolute fallback`)
    return 1
  }

  // Ambil nilai yang disepakati ( ≥2 method setuju )
  const countFreq: Record<number, number> = {}
  for (const m of methods) {
    countFreq[m.count] = (countFreq[m.count] || 0) + 1
  }
  const agreed = Object.entries(countFreq)
    .filter(([, freq]) => freq >= 2)
    .sort((a, b) => parseInt(b[0]) - parseInt(a[0]))

  if (agreed.length > 0) {
    const result = parseInt(agreed[0][0])
    console.log(`[pdf-utils] ${fileSizeKB} KB → ${result} pages (agreed by ${countFreq[result]} methods: ${methods.map((m) => `${m.name}=${m.count}`).join(', ')})`)
    return result
  }

  // Tidak ada kesepakatan — ambil nilai terbesar ( aman untuk billing )
  const maxCount = Math.max(...methods.map((m) => m.count))
  console.log(`[pdf-utils] ${fileSizeKB} KB → ${maxCount} pages (from: ${methods.map((m) => `${m.name}=${m.count}`).join(', ')})`)
  return maxCount
}

// ── Client-side page count ( untuk preview di browser ) ────
//    Dipakai oleh frontend untuk estimasi biaya sebelum upload
//    Menggunakan pdf-lib saja ( browser-compatible )
//    NOTE: Tidak bisa decrypt — jika PDF encrypted, return 0
// ───────────────────────────────────────────────────────────
export async function countPdfPagesClient(file: File): Promise<number> {
  try {
    const buffer = await file.arrayBuffer()
    const doc = await PDFDocument.load(buffer, { ignoreEncryption: true })
    return doc.getPageCount()
  } catch {
    return 0 // signal failure — encrypted PDFs can't be read client-side
  }
}

// ── Decompress semua FlateDecode streams dari PDF ──────────
function extractDecompressedStreams(buffer: ArrayBuffer): string {
  const buf = Buffer.from(buffer)
  let combined = ''
  const streamNl = Buffer.from('stream\n')
  const streamCrNl = Buffer.from('stream\r\n')
  const endstreamNl = Buffer.from('\nendstream')
  const endstreamCrNl = Buffer.from('\r\nendstream')
  let pos = 0
  while (pos < buf.length) {
    let startIdx = buf.indexOf(streamNl, pos)
    const startIdxR = buf.indexOf(streamCrNl, pos)
    if (startIdx === -1 || (startIdxR !== -1 && startIdxR < startIdx)) startIdx = startIdxR
    if (startIdx === -1) break
    const afterStream = startIdx + (buf[startIdx + 6] === 0x0d ? 8 : 7)
    let endIdx = buf.indexOf(endstreamNl, afterStream)
    const endIdxR = buf.indexOf(endstreamCrNl, afterStream)
    if (endIdx === -1 || (endIdxR !== -1 && endIdxR < endIdx)) endIdx = endIdxR
    if (endIdx === -1) break
    const streamData = buf.subarray(afterStream, endIdx)
    try { combined += inflateSync(streamData).toString('latin1') } catch { combined += streamData.toString('latin1') }
    pos = endIdx + (buf[endIdx] === 0x0d ? 12 : 11)
  }
  return combined
}

// ── Deteksi apakah PDF hasil scan ( tidak punya text layer ) ─
export async function detectScanStatus(
  buffer: ArrayBuffer,
): Promise<{ isScanned: boolean; confidence: string; textSample: string }> {
  try {
    const decompressed = extractDecompressedStreams(buffer)
    const textOps = /\b(TJ|Tj)\b/g
    const matches = decompressed.match(textOps)
    if (!matches || matches.length === 0) {
      return { isScanned: true, confidence: 'tinggi', textSample: '(tidak ada text layer terdeteksi)' }
    }
    const tjIdx = decompressed.indexOf('Tj')
    if (tjIdx === -1) {
      return { isScanned: false, confidence: 'sedang', textSample: '(text terdeteksi)' }
    }
    const contextStart = Math.max(0, tjIdx - 200)
    const contextEnd = Math.min(decompressed.length, tjIdx + 10)
    const context = decompressed.substring(contextStart, contextEnd)
    const hexMatch = context.match(/<([0-9A-Fa-f]+)>/)
    if (hexMatch && hexMatch[1].length >= 4) {
      let text = ''
      const hex = hexMatch[1]
      for (let i = 0; i < hex.length; i += 2) {
        const code = parseInt(hex.substring(i, i + 2), 16)
        if (code >= 32 && code <= 126) text += String.fromCharCode(code)
      }
      if (text.trim().length > 0) {
        return { isScanned: false, confidence: 'tinggi', textSample: text.trim().substring(0, 200) }
      }
    }
    const strMatch = context.match(/\(([^)]+)\)/)
    if (strMatch) {
      return { isScanned: false, confidence: 'tinggi', textSample: strMatch[1].trim().substring(0, 200) }
    }
    return { isScanned: false, confidence: 'sedang', textSample: '(text terdeteksi)' }
  } catch {
    return { isScanned: true, confidence: 'rendah (error parse)', textSample: '(gagal membaca PDF)' }
  }
}

// ── Gabungkan: hitung halaman + deteksi scan ───────────────
export async function getPdfInfo(
  buffer: ArrayBuffer,
): Promise<{ pages: number; isScanned: boolean; textSample: string }> {
  const [pages, scanStatus] = await Promise.all([
    countPdfPages(buffer),
    detectScanStatus(buffer),
  ])
  return { pages, isScanned: scanStatus.isScanned, textSample: scanStatus.textSample }
}
