import fs from 'fs'
import path from 'path'
import { db } from '@/lib/db'
import { authenticate } from '@/lib/auth'
import { unauthorized, notFound, serverError } from '@/lib/api-response'
import { NextResponse } from 'next/server'

// ── GET /api/convert/[jobId]/download?file=FP_001_converted.xlsx&type=result
//    type=result  → storage/results/{jobId}/{file}  (default)
//    type=source  → storage/uploads/{jobId}/{file}
// ───────────────────────────────────────────────────────────────
export async function GET(
  request: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  try {
    const auth = await authenticate()
    if ('status' in auth) return auth

    const { jobId } = await params
    const { searchParams } = new URL(request.url)
    const file = searchParams.get('file')
    const type = searchParams.get('type') ?? 'result'

    if (!file) {
      return unauthorized('Parameter file wajib diisi.')
    }

    // ── Verify the job belongs to this user ──────────────
    const logs = await db.pageUsageLog.findMany({
      where: {
        tokenId: auth.user.tokenId,
        jobId,
      },
      select: { fileName: true, resultFileUrl: true, sourceFileUrl: true },
    })

    if (logs.length === 0) {
      return notFound('Job tidak ditemukan atau bukan milik Anda.')
    }

    // Determine the expected filename field based on type
    const matchField = type === 'source' ? 'sourceFileUrl' : 'resultFileUrl'

    // Check that the requested file belongs to this job
    const belongsToJob = logs.some(
      (log) =>
        log[matchField] === file ||
        log.fileName === file ||
        file.endsWith(log.fileName ?? ''),
    )

    if (!belongsToJob) {
      return notFound('File tidak ditemukan dalam job ini.')
    }

    // ── Resolve file path ────────────────────────────────
    const baseDir =
      type === 'source'
        ? path.join(process.cwd(), 'storage', 'uploads', jobId)
        : path.join(process.cwd(), 'storage', 'results', jobId)

    const filePath = path.join(baseDir, file)

    // Security: prevent directory traversal
    const resolvedBase = path.resolve(baseDir)
    const resolvedFile = path.resolve(filePath)
    if (!resolvedFile.startsWith(resolvedBase)) {
      return unauthorized('Akses file ditolak.')
    }

    if (!fs.existsSync(filePath)) {
      return notFound('File tidak ditemukan di storage.')
    }

    // ── Read & return file ───────────────────────────────
    const buffer = fs.readFileSync(filePath)

    // Determine content type
    let contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    if (type === 'source' && file.toLowerCase().endsWith('.pdf')) {
      contentType = 'application/pdf'
    }

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${encodeURIComponent(file)}"`,
        'Content-Length': String(buffer.length),
      },
    })
  } catch (e) {
    return serverError('Gagal mengunduh file', e)
  }
}