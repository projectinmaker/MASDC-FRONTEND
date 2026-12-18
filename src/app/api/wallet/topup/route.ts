import { db } from '@/lib/db';
import { authenticate } from '@/lib/auth';
import { ok, err, created, serverError } from '@/lib/api-response';
import { createSnapTransaction, isMidtransConfigured } from '@/lib/midtrans';

// ═══════════════════════════════════════════════════════════════
// GET /api/wallet/topup — List riwayat transaksi topup user
// ═══════════════════════════════════════════════════════════════

// ── Format datetime ke "YYYY-MM-DD HH:mm" (Jakarta) ─
function formatDtJakarta(d: Date): string {
  const jakarta = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${jakarta.getFullYear()}-${pad(jakarta.getMonth() + 1)}-${pad(jakarta.getDate())} ${pad(jakarta.getHours())}:${pad(jakarta.getMinutes())}`;
}

export async function GET(request: Request) {
  try {
    const auth = await authenticate();
    if ('status' in auth) return auth;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') ?? '20', 10) || 20));
    const statusFilter = searchParams.get('status'); // pending|success|failed|expired

    const where: Record<string, unknown> = { tokenId: auth.user.tokenId };
    if (statusFilter) where.status = statusFilter;

    const [items, total] = await Promise.all([
      db.topupTransaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit
      }),
      db.topupTransaction.count({ where })
    ]);

    // Auto-expire any pending orders past their expiry
    const now = new Date();
    const toExpire = items.filter((t) => t.status === 'pending' && t.expiresAt && t.expiresAt < now);
    if (toExpire.length > 0) {
      await Promise.all(toExpire.map((t) => db.topupTransaction.update({ where: { id: t.id }, data: { status: 'expired' } })));
      toExpire.forEach((t) => {
        t.status = 'expired';
      });
    }

    return ok({
      items: items.map((t) => ({
        id: t.id,
        amount: t.amount,
        status: t.status,
        paymentMethod: t.paymentMethod,
        gatewayOrderId: t.gatewayOrderId,
        snapToken: t.status === 'pending' ? t.snapToken || null : null, // ← reopen payment dari riwayat
        qrCodeUrl: t.qrCodeUrl,
        expiresAt: t.expiresAt ? formatDtJakarta(t.expiresAt) : null,
        paidAt: t.paidAt ? formatDtJakarta(t.paidAt) : null,
        paidAmount: t.paidAmount,
        createdAt: formatDtJakarta(t.createdAt)
      })),
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    });
  } catch (e) {
    return serverError('Gagal memuat riwayat top-up', e);
  }
}

// ═══════════════════════════════════════════════════════════════
// POST /api/wallet/topup — Buat transaksi topup
//
// MIDTRANS CONNECTED:
//   Memanggil Midtrans SNAP API, mendapatkan snap_token
//   Frontend membuka Snap popup (snap.show()) untuk pembayaran
//
// FALLBACK (tanpa MIDTRANS_SERVER_KEY):
//   Menghasilkan mock QR code untuk simulasi dev
//
// VOUCHER:
//   Jika voucherCode dikirim & valid:
//   - Cek minTopupAmount
//   - Cek 1 user = 1x pakai per voucher
//   - Cek maxUses & expiresAt
//   - Link voucherId ke TopupTransaction
//   - Bonus saldo diberikan di webhook saat settlement
// ═══════════════════════════════════════════════════════════════

interface VoucherValidateResult {
  valid: boolean;
  voucherId?: string;
  code?: string;
  bonusPages?: number;
  error?: string;
}

async function validateVoucher(voucherCode: string, tokenId: string, amount: number): Promise<VoucherValidateResult> {
  const normalizedCode = voucherCode.trim().toUpperCase();

  const voucher = await db.voucher.findUnique({ where: { code: normalizedCode } });
  if (!voucher) return { valid: false, error: 'Kode voucher tidak ditemukan' };
  if (!voucher.isActive) return { valid: false, error: 'Voucher sudah tidak aktif' };

  // Cek kadaluarsa
  if (voucher.expiresAt && voucher.expiresAt < new Date()) {
    return { valid: false, error: 'Voucher sudah kadaluarsa' };
  }

  // Cek maxUses
  if (voucher.maxUses !== null && voucher.currentUses >= voucher.maxUses) {
    return { valid: false, error: 'Voucher sudah mencapai batas penggunaan' };
  }

  // Cek minTopupAmount
  if (amount < voucher.minTopupAmount) {
    return {
      valid: false,
      error: `Minimum top-up untuk voucher ini adalah Rp${voucher.minTopupAmount.toLocaleString('id-ID')}`
    };
  }

  // Cek 1 user = 1x per voucher
  const existingUse = await db.voucherUse.findUnique({
    where: { tokenId_voucherId: { tokenId, voucherId: voucher.id } }
  });
  if (existingUse) {
    return { valid: false, error: 'Kamu sudah pernah menggunakan voucher ini' };
  }

  return {
    valid: true,
    voucherId: voucher.id,
    code: voucher.code,
    bonusPages: voucher.bonusPages
  };
}

export async function POST(request: Request) {
  try {
    const auth = await authenticate();
    if ('status' in auth) return auth;

    const body = await request.json();
    const amount = parseInt(body.amount, 10);

    if (!amount || amount <= 0) {
      return err('Nominal top-up tidak valid.');
    }

    // Ambil minimum topup dari SystemSetting — PRD §5.8
    const minSetting = await db.systemSetting.findUnique({
      where: { key: 'min_topup_amount' }
    });
    const minTopup = minSetting ? parseInt(minSetting.value, 10) : 10000;

    if (amount < minTopup) {
      return err(`Nominal minimum top-up adalah Rp${minTopup.toLocaleString('id-ID')}.`);
    }

    // ── Validasi Voucher (opsional) ──────────────────────
    let voucherResult: VoucherValidateResult | null = null;
    let voucherId: string | null = null;

    if (body.voucherCode && typeof body.voucherCode === 'string' && body.voucherCode.trim()) {
      voucherResult = await validateVoucher(body.voucherCode, auth.user.tokenId, amount);
      if (!voucherResult.valid) {
        return err(voucherResult.error || 'Voucher tidak valid');
      }
      voucherId = voucherResult.voucherId || null;
    }

    // Berlaku 15 menit
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const gatewayOrderId = `MAS-TOPUP-${Date.now()}`;

    // ── Ambil data user untuk Midtrans ──────────────────
    const tokenData = await db.token.findUnique({
      where: { id: auth.user.tokenId },
      include: { registration: true }
    });
    const customerName = tokenData?.registration?.nama || 'User';
    const customerEmail = tokenData?.registration?.email || '';
    const customerPhone = tokenData?.registration?.whatsapp || '';

    // ── MIDTRANS: Call SNAP API ─────────────────────────
    if (isMidtransConfigured()) {
      try {
        const snapResult = await createSnapTransaction({
          orderId: gatewayOrderId,
          amount,
          customerName,
          customerEmail,
          customerPhone
        });

        const topup = await db.topupTransaction.create({
          data: {
            tokenId: auth.user.tokenId,
            amount,
            paymentMethod: 'midtrans',
            paymentGateway: 'midtrans',
            gatewayOrderId,
            gatewayTransactionId: snapResult.transaction_id,
            snapToken: snapResult.token, // ← reopen payment dari riwayat
            status: 'pending',
            expiresAt,
            voucherId
          }
        });

        const remainingSeconds = Math.max(Math.floor((topup.expiresAt!.getTime() - Date.now()) / 1000), 0);

        return created({
          id: topup.id,
          amount: topup.amount,
          status: topup.status,
          snapToken: snapResult.token,
          redirectUrl: snapResult.redirect_url,
          expiresAt: formatDtJakarta(topup.expiresAt!),
          expiresInSeconds: remainingSeconds,
          voucherInfo: voucherResult?.valid ? { code: voucherResult.code, bonusPages: voucherResult.bonusPages, voucherId: voucherResult.voucherId } : null
        });
      } catch (midtransErr) {
        console.error('[Midtrans SNAP Error]', midtransErr);
        // Fallback ke mock mode dengan pesan error
        return err(`Gagal terhubung ke payment gateway: ${midtransErr instanceof Error ? midtransErr.message : 'Unknown error'}`);
      }
    }

    // ── FALLBACK: Mock mode (tanpa Midtrans key) ────────
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(gatewayOrderId)}`;
    const paymentMethod = 'midtrans';

    const topup = await db.topupTransaction.create({
      data: {
        tokenId: auth.user.tokenId,
        amount,
        paymentMethod,
        paymentGateway: 'midtrans',
        gatewayOrderId,
        status: 'pending',
        qrCodeUrl,
        expiresAt,
        voucherId
      }
    });

    const remainingSeconds = Math.max(Math.floor((topup.expiresAt!.getTime() - Date.now()) / 1000), 0);

    return created({
      id: topup.id,
      amount: topup.amount,
      status: topup.status,
      qrCodeUrl: topup.qrCodeUrl,
      expiresAt: formatDtJakarta(topup.expiresAt!),
      expiresInSeconds: remainingSeconds,
      voucherInfo: voucherResult?.valid ? { code: voucherResult.code, bonusPages: voucherResult.bonusPages, voucherId: voucherResult.voucherId } : null
    });
  } catch (e) {
    return serverError('Gagal membuat transaksi top-up', e);
  }
}
