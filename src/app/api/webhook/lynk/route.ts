import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';
import { buildTokenEmail, sendEmail } from '@/lib/email';

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  Lynk.id Webhook — PRODUCTION READY                                      ║
// ║                                                                           ║
// ║  SIGNATURE: SHA256(amount + ref_id + message_id + merchant_key)            ║
// ║  Sumber: https://tutorial.starsender.id/docs/integrasi-lynk-id-x-starsender ║
// ║                                                                           ║
// ║  PAYLOAD: payload.data.message_data.{customer, items, refId,               ║
// ║          totals, ...}  +  payload.data.message_id                          ║
// ║                                                                           ║
// ║  DB: Registration (relasi) → Token (saldoRupiah) → WalletTransaction       ║
// ╚═══════════════════════════════════════════════════════════════════════════╝

// ── Types ──────────────────────────────────────────────────────────────────
interface LynkCustomer {
  email?: string;
  name?: string;
  phone?: string;
}
interface LynkItem {
  addons?: { name?: string; price?: string | number }[];
  name?: string;
  questions?: string;
  [key: string]: unknown;
}
interface LynkMessageData {
  customer?: LynkCustomer;
  items?: LynkItem[];
  refId?: string;
  totals?: { grandTotal?: number; [key: string]: unknown };
  [key: string]: unknown;
}
interface LynkData {
  message_data?: LynkMessageData;
  message_id?: string;
  [key: string]: unknown;
}
interface LynkPayload {
  event: string;
  data: LynkData;
}

// ── Package Config ─────────────────────────────────────────────────────────
interface PaketConfig {
  saldo: number; // saldo dasar yang didapat
  bonus: number; // saldo bonus tambahan
}

const PAKET_CONFIG: Record<string, PaketConfig> = {
  GRATIS: { saldo: 10_000, bonus: 0 },
  STARTER: { saldo: 50_000, bonus: 0 },
  PROFESSIONAL: { saldo: 130_000, bonus: 0 },
  AGENCY: { saldo: 250_000, bonus: 0 }
};

// ── Signature Verification ────────────────────────────────────────────────
function verifyLynkSignature(rawBody: string, receivedSignature: string): { valid: boolean; debug?: Record<string, string> } {
  const merchantKey = process.env.LYNK_MERCHANT_KEY;
  if (!merchantKey) return { valid: false, debug: { reason: 'LYNK_MERCHANT_KEY not set' } };

  let payload: LynkPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return { valid: false, debug: { reason: 'Invalid JSON' } };
  }

  const d = payload.data;
  const amount = d?.message_data?.totals?.grandTotal ?? 0;
  const refId = d?.message_data?.refId ?? '';
  const msgId = d?.message_id ?? '';

  // Primary: SHA256(amount + ref_id + message_id + merchant_key)
  const input = `${amount}${refId}${msgId}${merchantKey}`;
  const expected = crypto.createHash('sha256').update(input).digest('hex');
  if (expected === receivedSignature) return { valid: true };

  const debug: Record<string, string> = {
    formula: 'SHA256(amount + refId + messageId + merchantKey)',
    amount: String(amount),
    refId,
    messageId,
    merchantKey: `${merchantKey.substring(0, 4)}...${merchantKey.slice(-4)}`,
    expected,
    received: receivedSignature
  };

  // Fallback: 2-decimal amount
  const e2 = crypto
    .createHash('sha256')
    .update(`${Number(amount).toFixed(2)}${refId}${msgId}${merchantKey}`)
    .digest('hex');
  debug['alt_decimal'] = `${e2.substring(0, 12)}.. ${e2 === receivedSignature ? '✅' : '❌'}`;
  if (e2 === receivedSignature) return { valid: true, debug };

  // Fallback: HMAC
  const hmac = crypto.createHmac('sha256', merchantKey).update(`${amount}${refId}${msgId}`).digest('hex');
  debug['alt_hmac'] = `${hmac.substring(0, 12)}.. ${hmac === receivedSignature ? '✅' : '❌'}`;
  if (hmac === receivedSignature) return { valid: true, debug };

  debug['reason'] = 'No strategy matched';
  return { valid: false, debug };
}

// ── Generate Token ─────────────────────────────────────────────────────────
function generateTokenCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
  return `MAS-${code}`;
}

async function generateUniqueToken(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const code = generateTokenCode();
    const exists = await db.token.findFirst({ where: { token: { equals: code } } });
    if (!exists) return code;
  }
  throw new Error('Failed to generate unique token after 10 attempts');
}

// ── Identify Package ───────────────────────────────────────────────────────
function identifyPackage(itemName: string): { paket: string; config: PaketConfig } {
  const upper = itemName.toUpperCase();
  for (const [key, config] of Object.entries(PAKET_CONFIG)) {
    if (upper.includes(key)) return { paket: key, config };
  }
  return { paket: 'UNKNOWN', config: { saldo: 0, bonus: 0 } };
}

function formatRupiah(n: number): string {
  return new Intl.NumberFormat('id-ID').format(n);
}

// ── Normalize Tipe Akun ───────────────────────────────────────────────────
// Lynk.id form mengirim "Individu" / "Perusahaan" → normalize ke lowercase
const VALID_TIPE_AKUN = ['individu', 'perusahaan'] as const;
function normalizeTipeAkun(raw: string): string {
  const lower = raw.toLowerCase().trim();
  // Map common variations
  if (lower.includes('perusahaan') || lower.includes('company') || lower.includes('bisnis')) {
    return 'perusahaan';
  }
  return 'individu';
}

// ── POST Handler ───────────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  const startTime = Date.now();

  let rawBody = '';
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: 'Failed to read body' }, { status: 400 });
  }

  let payload: LynkPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const signature = request.headers.get('x-lynk-signature');
  const userAgent = request.headers.get('user-agent') ?? '';
  const data = payload.data;
  const event = payload.event;
  const grandTotal = data?.message_data?.totals?.grandTotal ?? 0;
  const refId = data?.message_data?.refId ?? '';
  const messageId = data?.message_id ?? '';
  const customer = data?.message_data?.customer ?? {};
  const itemName = data?.message_data?.items?.[0]?.addons?.[0]?.name || data?.message_data?.items?.[0]?.name || '';
  const questionsRaw = data?.message_data?.items?.[0]?.questions;

  let questions: Record<string, string> = {};
  if (questionsRaw && typeof questionsRaw === 'string') {
    try {
      questions = JSON.parse(questionsRaw);
    } catch {
      /* ignore */
    }
  }

  // ── Log ──
  console.log('');
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║  [LYNK] 🔔 WEBHOOK RECEIVED                            ║');
  console.log('╠═══════════════════════════════════════════════════════════╣');
  console.log(`[LYNK] event      : ${event}`);
  console.log(`[LYNK] signature  : ${signature ?? 'NONE'}`);
  console.log(`[LYNK] amount     : ${formatRupiah(grandTotal)}`);
  console.log(`[LYNK] refId      : ${refId || '(empty)'}`);
  console.log(`[LYNK] message_id : ${messageId}`);
  console.log(`[LYNK] customer   : ${customer.name} / ${customer.email}`);
  console.log(`[LYNK] item       : ${itemName}`);
  console.log('╚═══════════════════════════════════════════════════════════╝');

  // ── Test URL detection ──
  if (!signature && userAgent.includes('python-requests')) {
    console.log('[LYNK] ℹ️ Test URL → 200 OK');
    return NextResponse.json({ status: 'test_ok' });
  }

  // ── Signature verification ──
  const skipSig = process.env.LYNK_SKIP_SIGNATURE_CHECK === 'true';
  if (!skipSig && signature) {
    const { valid, debug } = verifyLynkSignature(rawBody, signature);
    if (valid) {
      console.log('[LYNK] ✅ Signature VERIFIED');
    } else {
      console.error('[LYNK] ❌ Signature FAILED');
      if (debug) for (const [k, v] of Object.entries(debug)) console.log(`[LYNK]   ${k}: ${v}`);
      return NextResponse.json({ error: 'Invalid signature', debug }, { status: 401 });
    }
  } else if (skipSig) {
    console.log('[LYNK] ⚠️ Signature SKIPPED (LYNK_SKIP_SIGNATURE_CHECK=true)');
  }

  // ── Validate event ──
  if (event !== 'payment.received') {
    console.log('[LYNK] ℹ️ Ignoring event:', event);
    return NextResponse.json({ received: true, event });
  }

  // ── Deduplication ──
  if (messageId) {
    const dup = await db.registration.findFirst({ where: { lynkMessageId: { equals: messageId } } });
    if (dup) {
      console.log('[LYNK] ⏭️ Duplicate message_id');
      return NextResponse.json({ received: true, duplicate: true });
    }
  }
  if (refId) {
    const dup = await db.registration.findFirst({ where: { lynkRefId: { equals: refId } } });
    if (dup) {
      console.log('[LYNK] ⏭️ Duplicate refId');
      return NextResponse.json({ received: true, duplicate: true });
    }
  }

  // ── Package ──
  const { paket, config } = identifyPackage(itemName);
  const totalSaldo = config.saldo + config.bonus;
  console.log(`[LYNK] Package: ${paket} → Saldo: Rp${formatRupiah(config.saldo)} + Bonus: Rp${formatRupiah(config.bonus)} = Total: Rp${formatRupiah(totalSaldo)}`);

  // ── Build registration data ──
  const nama = questions['Nama'] || questions['nama'] || questions['name'] || customer.name || 'Unknown';
  const email = questions['Email'] || questions['email'] || customer.email || '';
  const whatsapp = questions['No. HP/WA'] || questions['phone'] || questions['WhatsApp'] || customer.phone || '';
  const tipeAkunRaw = questions['Tipe Akun'] || questions['tipeAkun'] || 'individu';
  const tipeAkun = normalizeTipeAkun(tipeAkunRaw);
  const namaPerusahaan = questions['Nama Perusahaan'] || questions['Perusahaan'] || questions['company'] || null;
  const bidangUsaha = questions['Bidang Usaha'] || questions['BidangUsaha'] || questions['bidang_usaha'] || null;

  if (!email) {
    console.error('[LYNK] ❌ No email found');
    return NextResponse.json({ error: 'No email' }, { status: 400 });
  }

  // ── Generate token ──
  const tokenCode = await generateUniqueToken();

  // ── Create Registration + Token + WalletTransactions ──
  try {
    const registration = await db.registration.create({
      data: {
        nama,
        whatsapp,
        email,
        tipeAkun,
        namaPerusahaan: namaPerusahaan || null,
        bidangUsaha: bidangUsaha || null,
        source: 'lynk',
        isVerified: true,
        verifiedAt: new Date(),
        paket,
        lynkRefId: refId,
        lynkMessageId: messageId,
        token: {
          create: {
            token: tokenCode,
            saldoRupiah: totalSaldo,
            tipeAkun,
            isActive: true,
            // Wallet transactions untuk audit trail
            walletTransactions: {
              create: buildWalletTransactions(paket, config)
            }
          }
        }
      }
    });

    console.log('[LYNK] ✅ Registration:', registration.id);
    console.log(`[LYNK] ✅ Token: ${tokenCode} | Saldo: Rp${formatRupiah(totalSaldo)}`);
    console.log(`[LYNK] 👤 Tipe Akun: ${tipeAkun} | Source: lynk | Bidang Usaha: ${bidangUsaha || '-'}`);

    // ── Kirim email token ──
    try {
      const emailPayload = await buildTokenEmail(nama, tokenCode);
      emailPayload.to = email;
      await sendEmail(emailPayload);
      console.log(`[LYNK] 📧 Email terkirim ke ${email}`);
    } catch (emailError) {
      // Email gagal TIDAK gagalkan webhook — registration sudah sukses
      console.error('[LYNK] ⚠️ Email gagal (registration tetap berhasil):', emailError);
    }

    const elapsed = Date.now() - startTime;
    console.log(`[LYNK] ✅ Done in ${elapsed}ms`);

    return NextResponse.json({
      received: true,
      registrationId: registration.id,
      token: tokenCode,
      package: paket,
      saldo: totalSaldo,
      saldoBase: config.saldo,
      bonus: config.bonus,
      email
    });
  } catch (dbError: unknown) {
    console.error('[LYNK] ❌ DB error:', dbError);
    return NextResponse.json(
      {
        error: 'DB error',
        details: dbError instanceof Error ? dbError.message : String(dbError)
      },
      { status: 500 }
    );
  }
}

// ── Build Wallet Transactions ──────────────────────────────────────────────
function buildWalletTransactions(paket: string, config: PaketConfig) {
  const txns: { type: string; amount: number; description: string }[] = [];

  // Saldo dasar dari paket
  txns.push({
    type: 'bonus',
    amount: config.saldo,
    description: `Saldo paket ${paket} (akun baru)`
  });

  // Bonus tambahan (jika ada)
  if (config.bonus > 0) {
    txns.push({
      type: 'bonus_promo',
      amount: config.bonus,
      description: `Bonus saldo paket ${paket} (akun baru)`
    });
  }

  // Already wrapped in `create:` at caller — return plain objects only
  return txns;
}
