import { authenticate } from '@/lib/auth';
import { ok, unauthorized } from '@/lib/api-response';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { countPdfPages } from '@/lib/pdf-utils';
import { getClientIp } from '@/lib/ip';

const PYTHON_SERVICE = 'http://localhost:5007';
const PRICE_PER_PAGE = 1000; // Rp1.000 per halaman
const FLASK_TIMEOUT_MS = 120_000; // 2 menit timeout

export async function POST(req: NextRequest) {
  const auth = await authenticate();
  if ('status' in auth) return auth;

  const userId = auth.user.id;
  const tokenId = auth.user.tokenId;
  const isInternal = auth.user.isInternal;

  try {
    const formData = await req.formData();
    const files = formData.getAll('pdf_files') as File[];
    const fileCount = files.length;

    if (fileCount === 0) {
      return NextResponse.json({ success: false, error: 'File PDF wajib diupload' }, { status: 400 });
    }

    // Count pages & store buffers
    let totalPages = 0;
    const fileBuffers: { name: string; type: string; buffer: ArrayBuffer; pages: number }[] = [];

    for (const file of files) {
      const buffer = await file.arrayBuffer();
      const pages = await countPdfPages(buffer);
      console.log(`[mutasi-bri/upload] ${file.name}: ${pages} halaman (${(buffer.byteLength / 1024).toFixed(1)} KB)`);
      totalPages += pages;
      fileBuffers.push({ name: file.name, type: file.type || 'application/pdf', buffer, pages });
    }

    const totalCost = totalPages * PRICE_PER_PAGE;
    console.log(`[mutasi-bri/upload] Total: ${fileCount} file, ${totalPages} halaman, biaya Rp${totalCost.toLocaleString('id-ID')}`);

    // Balance check only — saldo NOT deducted yet
    if (!isInternal) {
      const token = await db.token.findUnique({ where: { id: tokenId } });
      if (!token) return unauthorized('Token tidak valid.');

      if (token.saldoRupiah < totalCost) {
        return NextResponse.json(
          {
            success: false,
            error: 'Saldo tidak cukup.',
            insufficientBalance: true,
            requiredAmount: totalCost,
            currentBalance: token.saldoRupiah,
            totalPages,
            fileCount,
            pricePerPage: PRICE_PER_PAGE
          },
          { status: 402 }
        );
      }
    }

    // Forward to Flask FIRST — saldo untouched
    const pythonForm = new FormData();
    for (const { name, type, buffer } of fileBuffers) {
      pythonForm.append('files', new File([buffer], name, { type }));
    }
    pythonForm.append('user_id', userId);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), FLASK_TIMEOUT_MS);

    let resp: Response;
    try {
      resp = await fetch(`${PYTHON_SERVICE}/`, {
        method: 'POST',
        body: pythonForm,
        signal: controller.signal
      });
    } catch (fetchErr: unknown) {
      clearTimeout(timeoutId);
      const errMsg = fetchErr instanceof Error ? fetchErr.message : String(fetchErr);
      const isTimeout = fetchErr instanceof DOMException && fetchErr.name === 'AbortError';
      console.error(`[mutasi-bri/upload] Fetch to Flask failed (${isTimeout ? 'TIMEOUT' : 'ERROR'}): ${errMsg}`);
      return NextResponse.json({ success: false, error: isTimeout ? 'Proses terlalu lama. Coba file lebih kecil atau coba lagi nanti.' : 'Service mutasi BRI tidak tersedia. Coba beberapa saat lagi.' }, { status: 502 });
    }
    clearTimeout(timeoutId);

    const data = await resp.json();

    if (!resp.ok) {
      console.error(`[mutasi-bri/upload] Flask error ${resp.status}:`, data.error);
      return new Response(JSON.stringify({ success: false, error: data.error || 'Gagal memproses upload' }), { status: resp.status, headers: { 'Content-Type': 'application/json' } });
    }

    // Flask succeeded — NOW deduct saldo
    const jobId = data.job_id;

    if (!isInternal) {
      await db.token.update({
        where: { id: tokenId },
        data: { saldoRupiah: { decrement: totalCost } }
      });

      await db.walletTransaction.create({
        data: {
          tokenId,
          type: 'deduct',
          amount: -totalCost,
          pages: totalPages,
          toolSlug: 'mutasi-bri',
          description: `Convert ${fileCount} file rekening koran BRI (${totalPages} halaman)`
        }
      });
    }

    await db.pageUsageLog.create({
      data: {
        tokenId,
        jobId: jobId || `pending-${Date.now()}`,
        toolSlug: 'mutasi-bri',
        toolName: 'Converter Rekening Koran BRI',
        fileName: fileCount === 1 ? files[0].name : `${fileCount} file rekening koran BRI`,
        pages: totalPages,
        costRupiah: isInternal ? 0 : totalCost,
        costType: isInternal ? 'free' : 'saldo',
        status: 'processing',
        ipAddress: getClientIp(req)
      }
    });

    return ok({
      job_id: jobId,
      cost: isInternal ? 0 : totalCost,
      totalPages,
      fileCount
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Gagal terhubung ke service mutasi BRI.';
    console.error('[mutasi-bri/upload] Unexpected error:', e instanceof Error ? e.stack || message : message);
    return NextResponse.json({ success: false, error: 'Service mutasi BRI tidak tersedia. Coba beberapa saat lagi.' }, { status: 502 });
  }
}
