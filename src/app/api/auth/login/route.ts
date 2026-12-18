import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { ok, err, serverError, unauthorized } from '@/lib/api-response';
import { verifyCaptcha } from '@/lib/captcha';

// ═══════════════════════════════════════════════════════════════
// POST /api/auth/login
// PRD §5.1 — Login via token unik (MAS-A1B2C3), bukan email/password
// Device Lock: Jika diaktifkan admin, cek deviceId cocok
// ═══════════════════════════════════════════════════════════════

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token: inputToken, deviceId: clientDeviceId, captchaToken } = body;

    // ── Cloudflare Turnstile verification ──────────────────
    const captcha = await verifyCaptcha(captchaToken);
    if (!captcha.valid) {
      return err(captcha.error || 'Verifikasi captcha gagal.');
    }

    // ── Validasi input ────────────────────────────────────────
    if (!inputToken || typeof inputToken !== 'string') {
      return err('Token wajib diisi.');
    }

    const trimmedToken = inputToken.trim();
    if (!trimmedToken) {
      return err('Token tidak boleh kosong.');
    }

    // ── Cari token di database beserta data registrasi ────────
    const record = await db.token.findUnique({
      where: { token: trimmedToken },
      include: { registration: true }
    });

    if (!record) {
      return unauthorized('Token tidak ditemukan.');
    }

    if (!record.isActive) {
      return unauthorized('Akun tidak aktif. Hubungi admin.');
    }

    // ── Device Lock check ─────────────────────────────────────
    const deviceLockSetting = await db.systemSetting.findUnique({
      where: { key: 'device_lock_enabled' }
    });
    const deviceLockEnabled = deviceLockSetting?.value === 'true';

    if (deviceLockEnabled && !record.isInternal && record.deviceId) {
      if (clientDeviceId && clientDeviceId !== record.deviceId) {
        return err('Akun ini terkunci ke perangkat lain. Jika Anda ingin login dari perangkat ini, hubungi admin untuk reset device lock.', 403);
      }
    }

    // ── Update lastLoginAt, deviceId, lastLoginIp ────────────
    const updateData: Record<string, unknown> = { lastLoginAt: new Date() };

    if (deviceLockEnabled && clientDeviceId) {
      updateData.deviceId = clientDeviceId;
    }

    const forwarded = request.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0].trim() : request.headers.get('x-real-ip') || null;
    if (ip) {
      updateData.lastLoginIp = ip;
    }

    await db.token.update({
      where: { id: record.id },
      data: updateData
    });

    // ── Format response sesuai spesifikasi frontend ──────────
    const reg = record.registration;
    const data = {
      nama: reg.nama,
      email: reg.email,
      phone: reg.whatsapp,
      token: record.token,
      tipeAkun: record.tipeAkun,
      role: record.role,
      saldoRupiah: record.saldoRupiah,
      isInternal: record.isInternal,
      createdAt: reg.createdAt.toISOString().split('T')[0]
    };

    return ok(data);
  } catch (error) {
    return serverError('Gagal melakukan login.', error);
  }
}
