import { authenticate } from '@/lib/auth'
import { NextResponse } from 'next/server'

const PYTHON_SERVICE = 'http://localhost:5004'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ jobId: string }> }
) {
  // Validate auth
  const auth = await authenticate()
  if ('status' in auth) return auth

  const { jobId } = await params

  try {
    const resp = await fetch(`${PYTHON_SERVICE}/download/${jobId}`)

    if (!resp.ok) {
      if (resp.status === 404) {
        return NextResponse.json(
          { success: false, error: 'File tidak tersedia' },
          { status: 404 }
        )
      }
      if (resp.status === 410) {
        return NextResponse.json(
          { success: false, error: 'File sudah kedaluwarsa, silakan proses ulang.' },
          { status: 410 }
        )
      }
      return NextResponse.json(
        { success: false, error: 'Gagal mengunduh file' },
        { status: resp.status }
      )
    }

    // Stream the Excel file back to the client
    const contentType = resp.headers.get('content-type') || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    const contentDisposition = resp.headers.get('content-disposition') || 'attachment; filename="mutasi_mandiri.xlsx"'

    return new Response(resp.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': contentDisposition,
      },
    })
  } catch {
    return NextResponse.json(
      { success: false, error: 'Gagal terhubung ke service mutasi mandiri.' },
      { status: 502 }
    )
  }
}