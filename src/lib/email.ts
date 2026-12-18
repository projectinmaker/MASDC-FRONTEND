/**
 * Email Utility — MAS Digital Converter v6
 *
 * Production: Nodemailer + SMTP
 * Fallback:   console.log jika SMTP tidak dikonfigurasi
 */

import nodemailer from 'nodemailer'

// ── Types ──────────────────────────────────────────────
interface EmailPayload {
  to: string
  subject: string
  html: string
}

interface SmtpConfig {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  fromName: string
  fromAddress: string
}

// ── SMTP Config (from env) ─────────────────────────────
function getSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS

  if (!host || !user || !pass) return null

  return {
    host,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user,
    pass,
    fromName: process.env.EMAIL_FROM_NAME || 'MAS Digital Converter',
    fromAddress: process.env.EMAIL_FROM_ADDRESS || 'noreply@masconsulting.co.id',
  }
}

// ── Create transporter (cached) ────────────────────────
let _transporter: nodemailer.Transporter | null = null

function getTransporter(config: SmtpConfig): nodemailer.Transporter {
  if (!_transporter) {
    _transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    })
  }
  return _transporter
}

// ── Public: is SMTP configured? ────────────────────────
export function isSmtpConfigured(): boolean {
  return getSmtpConfig() !== null
}

// ═══════════════════════════════════════════════════════
// Kirim email
// ═══════════════════════════════════════════════════════
export async function sendEmail(payload: EmailPayload): Promise<boolean> {
  const smtp = getSmtpConfig()

  if (!smtp) {
    // ── Fallback: log ke console jika SMTP tidak dikonfigurasi ──
    console.log('══════════════════════════════════════════════════')
    console.log('📧 EMAIL (SMTP tidak dikonfigurasi — simulasi)')
    console.log(`   Kepada  : ${payload.to}`)
    console.log(`   Subjek  : ${payload.subject}`)
    console.log(`   Isi     : (lihat HTML di bawah)`)
    console.log('──────────────────────────────────────────────────')
    console.log(payload.html)
    console.log('══════════════════════════════════════════════════')
    return true
  }

  // ── Production: kirim via SMTP ──────────────────────────
  try {
    const transporter = getTransporter(smtp)
    await transporter.sendMail({
      from: `"${smtp.fromName}" <${smtp.fromAddress}>`,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
    })
    console.log(`📧 Email terkirim ke ${payload.to}`)
    return true
  } catch (error) {
    console.error('❌ Gagal mengirim email:', error)
    throw error
  }
}

// ═══════════════════════════════════════════════════════
// Default template (digunakan jika tidak ada di SystemSetting)
// ═══════════════════════════════════════════════════════

const DEFAULT_SUBJECT = 'Token Login Anda — MAS Digital Converter'

const DEFAULT_BODY = `
<div style="font-family: Poppins, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: #dc2626; padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
    <h1 style="color: white; margin: 0; font-size: 24px;">MAS Digital Converter</h1>
  </div>
  <div style="border: 1px solid #e5e7eb; border-top: none; padding: 30px; border-radius: 0 0 8px 8px;">
    <p style="color: #374151; font-size: 16px;">Halo <strong>{{nama}}</strong>,</p>
    <p style="color: #374151; font-size: 16px;">
      Pendaftaran Anda telah berhasil! Berikut token login Anda:
    </p>
    <div style="background: #fff0f0; border: 2px dashed #dc2626; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
      <p style="color: #6b7280; font-size: 14px; margin: 0 0 8px 0;">Token Login Anda</p>
      <p style="color: #dc2626; font-size: 22px; font-weight: bold; margin: 0; letter-spacing: 2px;">{{token}}</p>
    </div>
    <p style="color: #374151; font-size: 16px;">
      Simpan token ini dengan baik. Gunakan token ini untuk login di
      <strong> MAS Digital Converter</strong>.
    </p>
    <p style="color: #6b7280; font-size: 14px; margin-top: 20px;">
      Jangan bagikan token ini kepada siapa pun. Jika token hilang, hubungi admin.
    </p>
  </div>
  <p style="color: #9ca3af; font-size: 12px; text-align: center; margin-top: 20px;">
    &copy; {{tahun}} MAS Digital Converter
  </p>
</div>
`.trim()

// ═══════════════════════════════════════════════════════
// Build token email — baca template dari SystemSetting
// ═══════════════════════════════════════════════════════
export async function buildTokenEmail(nama: string, token: string): Promise<EmailPayload> {
  let subject = DEFAULT_SUBJECT
  let body = DEFAULT_BODY

  try {
    const { db } = await import('@/lib/db')
    const settings = await db.systemSetting.findMany({
      where: { key: { in: ['email_subject', 'email_body'] } },
    })
    const map = Object.fromEntries(settings.map(s => [s.key, s.value]))

    if (map.email_subject) subject = map.email_subject
    if (map.email_body) body = map.email_body
  } catch {
    // Fallback to defaults if DB read fails
  }

  // Replace placeholders
  const replacements: Record<string, string> = {
    '{{nama}}': nama,
    '{{token}}': token,
    '{{tahun}}': String(new Date().getFullYear()),
    '{{email}}': '', // placeholder, filled if we add it later
  }

  const processTemplate = (str: string) => {
    let result = str
    for (const [key, val] of Object.entries(replacements)) {
      result = result.replaceAll(key, val)
    }
    return result
  }

  return {
    to: '', // akan diisi saat pemanggilan
    subject: processTemplate(subject),
    html: processTemplate(body),
  }
}

// ═══════════════════════════════════════════════════════
// Get default templates (untuk admin UI)
// ═══════════════════════════════════════════════════════
export function getDefaultTemplates() {
  return { subject: DEFAULT_SUBJECT, body: DEFAULT_BODY }
}

// ═══════════════════════════════════════════════════════
// Verify SMTP connection (untuk test di admin)
// ═══════════════════════════════════════════════════════
export async function verifySmtp(): Promise<{ ok: boolean; message: string }> {
  const smtp = getSmtpConfig()
  if (!smtp) {
    return { ok: false, message: 'SMTP belum dikonfigurasi. Tambahkan SMTP_HOST, SMTP_USER, dan SMTP_PASS di file .env' }
  }

  try {
    const transporter = getTransporter(smtp)
    await transporter.verify()
    return { ok: true, message: `SMTP terhubung ke ${smtp.host}:${smtp.port}` }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    return { ok: false, message: `Gagal terhubung ke SMTP: ${msg}` }
  }
}