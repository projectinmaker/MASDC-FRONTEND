import { db } from '@/lib/db';
import { authenticateAdmin } from '@/lib/auth';
import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { Prisma } from '@prisma/client';

function formatDtJakarta(d: Date): string {
  const jakarta = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${jakarta.getFullYear()}-${pad(jakarta.getMonth() + 1)}-${pad(jakarta.getDate())} ${pad(jakarta.getHours())}:${pad(jakarta.getMinutes())}`;
}

export async function GET(request: Request) {
  const auth = await authenticateAdmin();
  if ('status' in auth) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search') || '';
    const source = searchParams.get('source');

    // Bangun where clause (sama seperti list, tapi tanpa pagination)
    const where: Prisma.RegistrationWhereInput = {};

    if (status === 'pending') {
      where.isVerified = false;
    } else if (status === 'approved') {
      where.isVerified = true;
    }

    if (source === 'ad' || source === 'organic' || source === 'lynk') {
      where.source = source;
    }

    if (search) {
      where.OR = [{ nama: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }, { whatsapp: { contains: search, mode: 'insensitive' } }, { namaPerusahaan: { contains: search, mode: 'insensitive' } }, { token: { token: { contains: search, mode: 'insensitive' } } }];
    }

    // Ambil SEMUA data (tanpa limit)
    const registrations = await db.registration.findMany({
      where,
      include: { token: { select: { token: true, isActive: true } } },
      orderBy: { createdAt: 'desc' }
    });

    // Mapping ke baris Excel
    const rows = registrations.map((r, i) => ({
      No: i + 1,
      Nama: r.nama,
      Email: r.email,
      WhatsApp: r.whatsapp,
      'Tipe Akun': r.tipeAkun === 'perusahaan' ? 'Perusahaan' : 'Individu',
      'Nama Perusahaan': r.namaPerusahaan || '-',
      'Bidang Usaha': r.bidangUsaha || '-',
      Status: r.isVerified ? 'Terverifikasi' : 'Menunggu',
      'Sumber Trafik': r.source === 'ad' ? 'Iklan' : r.source === 'lynk' ? 'Lynk.id' : 'Organik',
      Token: r.token?.token || '-',
      'Tanggal Daftar': formatDtJakarta(r.createdAt)
    }));

    // Buat workbook & worksheet
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);

    // Auto-width kolom
    const colWidths = Object.keys(rows[0] || {}).map((key) => {
      const maxLen = Math.max(key.length, ...rows.map((r) => String(r[key as keyof typeof r]).length));
      return { wch: Math.min(maxLen + 2, 40) };
    });
    ws['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(wb, ws, 'Pendaftaran');

    // Generate buffer
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    // Nama file dengan timestamp
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const filename = `Pendaftaran_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}.xlsx`;

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`
      }
    });
  } catch (e) {
    console.error('[EXPORT] Gagal:', e);
    return NextResponse.json({ error: 'Gagal mengekspor data' }, { status: 500 });
  }
}
