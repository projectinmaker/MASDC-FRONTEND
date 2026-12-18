import { db } from '@/lib/db';
import { authenticateAdmin } from '@/lib/auth';
import { ok, serverError } from '@/lib/api-response';
import { Prisma } from '@prisma/client';

// ── Format datetime ke "YYYY-MM-DD HH:mm" (Jakarta) ─
function formatDtJakarta(d: Date): string {
  const jakarta = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${jakarta.getFullYear()}-${pad(jakarta.getMonth() + 1)}-${pad(jakarta.getDate())} ${pad(jakarta.getHours())}:${pad(jakarta.getMinutes())}`;
}

// ── GET: Daftar pendaftaran (paginasi + filter + search)
export async function GET(request: Request) {
  const auth = await authenticateAdmin();
  if ('status' in auth) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status'); // pending | approved
    const search = searchParams.get('search') || '';
    const source = searchParams.get('source'); // organic | ad
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const skip = (page - 1) * limit;

    // Bangun where clause
    const where: Prisma.RegistrationWhereInput = {};

    if (status === 'pending') {
      where.isVerified = false;
    } else if (status === 'approved') {
      where.isVerified = true;
    }

    // ✅ BARU — lynk ikut ke-filter
    if (source === 'ad' || source === 'organic' || source === 'lynk') {
      where.source = source;
    }

    if (search) {
      where.OR = [{ nama: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }, { whatsapp: { contains: search, mode: 'insensitive' } }, { namaPerusahaan: { contains: search, mode: 'insensitive' } }, { token: { token: { contains: search, mode: 'insensitive' } } }];
    }

    // Hitung total & pending
    const [total, pendingCount, registrations] = await db.$transaction([
      db.registration.count({ where }),
      db.registration.count({ where: { isVerified: false } }),
      db.registration.findMany({
        where,
        include: { token: { select: { id: true, token: true, isActive: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      })
    ]);

    const items = registrations.map((r) => ({
      id: r.id,
      nama: r.nama,
      email: r.email,
      whatsapp: r.whatsapp,
      tipeAkun: r.tipeAkun,
      namaPerusahaan: r.namaPerusahaan,
      bidangUsaha: r.bidangUsaha,
      isVerified: r.isVerified,
      source: r.source,
      token: r.token ? { token: r.token.token, isActive: r.token.isActive } : null,
      createdAt: formatDtJakarta(r.createdAt)
    }));

    return ok({
      registrations: items,
      total,
      pending: pendingCount,
      page
    });
  } catch (e) {
    return serverError('Gagal memuat pendaftaran', e);
  }
}
