import { authenticate } from '@/lib/auth';
import { db } from '@/lib/db';
import { ok, forbidden, serverError } from '@/lib/api-response';

// ═══════════════════════════════════════════════════════════════
// GET /api/user/bonus — Ambil bonus perusahaan (user sendiri)
// Hanya untuk tipe perusahaan, mengembalikan kredensial MAS Cloud
// dan URL Coretax Bulk Download Extension
// ═══════════════════════════════════════════════════════════════
export async function GET() {
  try {
    const auth = await authenticate();
    if ('status' in auth) return auth;

    if (auth.user.tipeAkun !== 'perusahaan') {
      return forbidden('Bonus hanya tersedia untuk akun tipe Perusahaan.');
    }

    const bonus = await db.companyBonus.findUnique({
      where: { tokenId: auth.user.tokenId }
    });

    if (!bonus) {
      return ok(null);
    }

    return ok({
      hasBonus: true,
      cloudUsername: bonus.cloudUsername,
      cloudPassword: bonus.cloudPassword,
      cloudUrl: bonus.cloudUrl,
      coretaxUrl: bonus.coretaxUrl,
      sentAt: bonus.sentAt.toISOString()
    });
  } catch (e) {
    return serverError('Gagal memuat bonus', e);
  }
}
