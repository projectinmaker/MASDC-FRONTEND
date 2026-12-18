import { db } from '@/lib/db';
import { authenticateAdmin } from '@/lib/auth';
import { ok, err, notFound, serverError } from '@/lib/api-response';

// ═══════════════════════════════════════════════════════════════
// PUT /api/admin/users/[id]/bonus — Kirim/Update bonus perusahaan
// Body: { cloudUsername, cloudPassword, coretaxUrl }
// ═══════════════════════════════════════════════════════════════
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authenticateAdmin();
  if ('status' in auth) return auth;

  const { id } = await params;

  try {
    const user = await db.token.findUnique({
      where: { id },
      include: { registration: { select: { nama: true, email: true } } }
    });

    if (!user) return notFound('Pengguna tidak ditemukan.');
    if (user.tipeAkun !== 'perusahaan') {
      return err('Bonus hanya tersedia untuk akun tipe Perusahaan.');
    }

    const body = await request.json();
    const { cloudUsername, cloudPassword, cloudUrl, coretaxUrl } = body;

    // Validasi minimal 1 field diisi
    if (!cloudUsername && !cloudPassword && !cloudUrl && !coretaxUrl) {
      return err('Isi minimal 1 field: Username, Password, URL MAS Cloud, atau URL Coretax.');
    }

    // Upsert: buat baru atau update yang sudah ada
    const bonus = await db.companyBonus.upsert({
      where: { tokenId: id },
      create: {
        tokenId: id,
        cloudUsername: cloudUsername || null,
        cloudPassword: cloudPassword || null,
        cloudUrl: cloudUrl || null,
        coretaxUrl: coretaxUrl || null,
        sentAt: new Date()
      },
      update: {
        ...(cloudUsername !== undefined && { cloudUsername: cloudUsername || null }),
        ...(cloudPassword !== undefined && { cloudPassword: cloudPassword || null }),
        ...(cloudUrl !== undefined && { cloudUrl: cloudUrl || null }),
        ...(coretaxUrl !== undefined && { coretaxUrl: coretaxUrl || null }),
        sentAt: new Date()
      }
    });

    return ok({
      bonusId: bonus.id,
      nama: user.registration.nama,
      email: user.registration.email
    });
  } catch (e) {
    return serverError('Gagal mengirim bonus', e);
  }
}

// ═══════════════════════════════════════════════════════════════
// GET /api/admin/users/[id]/bonus — Ambil bonus perusahaan (admin)
// ═══════════════════════════════════════════════════════════════
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authenticateAdmin();
  if ('status' in auth) return auth;

  const { id } = await params;

  try {
    const bonus = await db.companyBonus.findUnique({
      where: { tokenId: id }
    });

    return ok(
      bonus
        ? {
            id: bonus.id,
            cloudUsername: bonus.cloudUsername,
            cloudUrl: bonus.cloudUrl,
            coretaxUrl: bonus.coretaxUrl,
            sentAt: bonus.sentAt.toISOString()
          }
        : null
    );
  } catch (e) {
    return serverError('Gagal memuat bonus', e);
  }
}
