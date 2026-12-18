import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { created, err, serverError } from '@/lib/api-response';
import { sendEmail, buildTokenEmail } from '@/lib/email';
import { verifyCaptcha } from '@/lib/captcha';

// ═══════════════════════════════════════════════════════════════
// POST /api/auth/register
// Pendaftaran user baru — AUTO APPROVE
// Langsung verifikasi, generate token, kirim ke email
// Bonus: saldo Rp10.000 (bukan halaman gratis)
// ═══════════════════════════════════════════════════════════════

interface RegisterBody {
  nama: string;
  whatsapp: string;
  email: string;
  tipeAkun: 'individu' | 'perusahaan';
  namaPerusahaan?: string;
  bidangUsaha?: string;
  captchaToken?: string;
}

function generateTokenString(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MAS-${code}`;
}

export async function POST(request: NextRequest) {
  try {
    const body: RegisterBody = await request.json();
    const { nama, whatsapp, email, tipeAkun, namaPerusahaan, bidangUsaha, captchaToken } = body;

    // ── Cloudflare Turnstile verification ──────────────────
    const captcha = await verifyCaptcha(captchaToken);
    if (!captcha.valid) {
      return err(captcha.error || 'Verifikasi captcha gagal.');
    }

    // ── Validasi field wajib ──────────────────────────────────
    if (!nama || typeof nama !== 'string' || nama.trim().length < 2) {
      return err('Nama wajib diisi (minimal 2 karakter).');
    }

    if (!whatsapp || typeof whatsapp !== 'string' || whatsapp.trim().length < 8) {
      return err('Nomor WhatsApp wajib diisi (minimal 8 digit).');
    }

    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return err('Email wajib diisi dengan format yang valid.');
    }

    if (!tipeAkun || !['individu', 'perusahaan'].includes(tipeAkun)) {
      return err('Tipe akun harus "individu" atau "perusahaan".');
    }

    if (tipeAkun === 'perusahaan') {
      if (!namaPerusahaan || typeof namaPerusahaan !== 'string' || namaPerusahaan.trim().length < 2) {
        return err('Nama perusahaan wajib diisi untuk akun perusahaan.');
      }
      if (!bidangUsaha || typeof bidangUsaha !== 'string' || bidangUsaha.trim().length < 2) {
        return err('Bidang usaha wajib diisi untuk akun perusahaan.');
      }
    }

    const trimmedEmail = email.trim().toLowerCase();

    // ── Cek keunikan email ────────────────────────────────────
    const existing = await db.registration.findUnique({
      where: { email: trimmedEmail },
      include: { token: true }
    });

    if (existing) {
      if (existing.isVerified && existing.token) {
        return err('Email sudah terdaftar. Silakan login dengan token Anda.');
      }
      return err('Email sudah terdaftar. Silakan hubungi admin jika belum menerima token.');
    }

    // ── Ambil bonus_saldo dari SystemSetting ──────────────────
    const bonusSetting = await db.systemSetting.findUnique({
      where: { key: 'bonus_saldo' }
    });
    const bonusSaldo = bonusSetting ? parseInt(bonusSetting.value, 10) : 10000;

    // ── Generate token unik ───────────────────────────────────
    let tokenStr: string;
    let tokenExists = true;
    let attempts = 0;
    do {
      tokenStr = generateTokenString();
      tokenExists = (await db.token.count({ where: { token: tokenStr } })) > 0;
      attempts++;
      if (attempts > 50) {
        return serverError('Gagal generate token unik setelah beberapa percobaan.');
      }
    } while (tokenExists);

    // ── Jalankan dalam transaction: daftar + approve + token ──
    const result = await db.$transaction(async (tx) => {
      const registration = await tx.registration.create({
        data: {
          nama: nama.trim(),
          whatsapp: whatsapp.trim(),
          email: trimmedEmail,
          tipeAkun,
          namaPerusahaan: tipeAkun === 'perusahaan' ? namaPerusahaan!.trim() : null,
          bidangUsaha: tipeAkun === 'perusahaan' ? bidangUsaha!.trim() : null,
          isVerified: true,
          verifiedAt: new Date()
        }
      });

      const newToken = await tx.token.create({
        data: {
          token: tokenStr,
          registrationId: registration.id,
          saldoRupiah: bonusSaldo,
          freePagesTotal: 0,
          freePagesUsed: 0,
          tipeAkun,
          isInternal: false,
          isActive: true
        }
      });

      await tx.walletTransaction.create({
        data: {
          tokenId: newToken.id,
          type: 'bonus',
          amount: bonusSaldo,
          pages: 0,
          description: `Bonus saldo Rp${bonusSaldo.toLocaleString('id-ID')} (akun baru)`
        }
      });

      return { registration, newToken };
    });

    // ── Kirim token ke email (async) ──
    const emailPayload = await buildTokenEmail(nama.trim(), tokenStr);
    emailPayload.to = trimmedEmail;
    await sendEmail(emailPayload);

    return created({
      message: 'Pendaftaran berhasil! Token login telah dikirim ke email Anda.',
      email: trimmedEmail,
      token: tokenStr,
      tipeAkun: body.tipeAkun,
      bonusFreePages: bonusSaldo,
      bonusSaldo
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return err(`Gagal melakukan pendaftaran: ${detail}`, 500);
  }
}
