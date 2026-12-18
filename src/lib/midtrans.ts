import type { Prisma } from '@prisma/client';
import crypto from 'crypto';

// ═══════════════════════════════════════════════════════════════
// Midtrans API Helper — Server-side only
//
// Digunakan untuk:
// 1. Membuat SNAP transaction (get snap_token + redirect_url)
// 2. Memverifikasi webhook signature
//
// Note: midtrans-client library di-import secara dinamis
//       karena dependensinya tidak kompatibel dengan edge runtime.
// ═══════════════════════════════════════════════════════════════

interface SnapTransactionResult {
  token: string; // snap_token — dipakai frontend untuk snap.show()
  redirect_url: string;
  transaction_id?: string;
}

// ── Lazy-load Midtrans Snap (dynamic import) ──────────────
let _snapApi: InstanceType<typeof import('midtrans-client').Snap> | null = null;

async function getSnapApi() {
  if (_snapApi) return _snapApi;

  const { Snap } = await import('midtrans-client');
  _snapApi = new Snap({
    isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
    serverKey: process.env.MIDTRANS_SERVER_KEY
  });
  return _snapApi;
}

// ── Create SNAP Transaction ───────────────────────────────
// Mengembalikan snap_token dan redirect_url ke frontend
export async function createSnapTransaction(params: { orderId: string; amount: number; customerName: string; customerEmail: string; customerPhone?: string }): Promise<SnapTransactionResult> {
  const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY;
  if (!SERVER_KEY) {
    throw new Error('MIDTRANS_SERVER_KEY belum dikonfigurasi di .env');
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  const snap = await getSnapApi();
  const parameter = {
    transaction_details: {
      order_id: params.orderId,
      gross_amount: params.amount
    },
    customer_details: {
      first_name: params.customerName,
      email: params.customerEmail,
      phone: params.customerPhone || ''
    },
    callbacks: {
      // Finish redirect — user dikembalikan ke sini setelah bayar
      finish: `${appUrl}/payment-status?order_id=${params.orderId}`,
      error: `${appUrl}/payment-status?status=error&order_id=${params.orderId}`,
      pending: `${appUrl}/payment-status?status=pending&order_id=${params.orderId}`
    },
    // Custom field untuk identifikasi
    custom_field1: 'mas-digital-converter-v2'
  };

  const transaction = await snap.createTransaction(parameter);

  return {
    token: transaction.token,
    redirect_url: transaction.redirect_url,
    transaction_id: transaction.transaction_id
  };
}

// ── Verify Webhook Signature ──────────────────────────────
// Dipakai di /api/wallet/topup/webhook untuk memverifikasi
// bahwa notifikasi benar-benar dari Midtrans
export function verifySignature(payload: { order_id: string; status_code: string; gross_amount: string; server_key: string; signature_key: string }): boolean {
  const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY;
  if (!SERVER_KEY) return false;

  const hash = crypto
    .createHash('sha512')
    .update(payload.order_id + payload.status_code + payload.gross_amount + SERVER_KEY)
    .digest('hex');

  return hash === payload.signature_key;
}

// ── Check if Midtrans is configured ───────────────────────
export function isMidtransConfigured(): boolean {
  return !!(process.env.MIDTRANS_SERVER_KEY && process.env.MIDTRANS_CLIENT_KEY);
}

// ── Get client key (safe to expose to frontend) ───────────
export function getClientKey(): string {
  return process.env.MIDTRANS_CLIENT_KEY || '';
}
