import { authenticateAdmin } from '@/lib/auth'
import { ok, err } from '@/lib/api-response'
import { sendEmail, buildTokenEmail, verifySmtp, isSmtpConfigured, getDefaultTemplates } from '@/lib/email'

// ═══════════════════════════════════════════════════════
// POST /api/admin/email-test
// Test kirim email token ke alamat yang ditentukan admin
// Body: { to: string } atau { to: string, nama: string, token: string }
// ═══════════════════════════════════════════════════════
export async function POST(request: Request) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    const body = await request.json()
    const { to, nama, token } = body as { to?: string; nama?: string; token?: string }

    if (!to || typeof to !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim())) {
      return err('Alamat email tujuan tidak valid.')
    }

    if (!isSmtpConfigured()) {
      return err('SMTP belum dikonfigurasi. Tambahkan SMTP_HOST, SMTP_USER, dan SMTP_PASS di file .env server.')
    }

    const testNama = nama || 'Admin Test'
    const testToken = token || 'MAS-TEST01'

    const payload = await buildTokenEmail(testNama, testToken)
    payload.to = to.trim()

    await sendEmail(payload)

    return ok({ message: `Email test berhasil dikirim ke ${to.trim()}` })
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    return err(`Gagal mengirim email test: ${detail}`, 500)
  }
}

// ═══════════════════════════════════════════════════════
// GET /api/admin/email-test
// Cek status koneksi SMTP + default template
// ═══════════════════════════════════════════════════════
export async function GET() {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  const smtpStatus = await verifySmtp()
  const defaults = getDefaultTemplates()

  return ok({
    smtpConfigured: isSmtpConfigured(),
    smtp: smtpStatus,
    defaults,
  })
}