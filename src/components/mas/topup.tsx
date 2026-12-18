'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppStore, formatRupiah } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { apiPost, apiGet, ApiError } from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, QrCode, Clock, CheckCircle2, Wallet, Loader2, AlertCircle, XCircle, RefreshCw, CreditCard, History, ChevronLeft, Gift, ExternalLink } from 'lucide-react';

// ── Constants ─────────────────────────────────────────
const PRESET_TEMPLATES = [1, 2, 5, 10, 20]; // multiplier dari minTopup
const POLL_INTERVAL_MS = 3000; // auto-poll setiap 3 detik
const DEFAULT_MIN_TOPUP = 10000;

// ── Types ─────────────────────────────────────────────
interface VoucherInfo {
  code: string;
  bonusPages: number;
  voucherId: string;
}

interface TopupCreateResult {
  id: string;
  amount: number;
  status: string;
  qrCodeUrl?: string;
  snapToken?: string;
  redirectUrl?: string;
  expiresAt: string;
  expiresInSeconds: number;
  voucherInfo: VoucherInfo | null;
}

interface TopupStatusResult {
  id: string;
  amount: number;
  status: 'pending' | 'success' | 'failed' | 'expired';
  paymentMethod: string;
  gatewayOrderId: string;
  qrCodeUrl: string;
  expiresAt: string | null;
  paidAt: string | null;
  paidAmount: number | null;
  createdAt: string;
}

interface AppSettings {
  minTopupAmount: number;
  hargaPerHalaman: number;
  hargaRenamePerFile: number;
}

interface TopupHistoryItem {
  id: string;
  amount: number;
  status: string;
  paymentMethod: string;
  gatewayOrderId: string;
  snapToken: string | null; // ← reopen payment dari riwayat
  expiresAt: string | null;
  paidAt: string | null;
  paidAmount: number | null;
  createdAt: string;
}

// ── Status Config ─────────────────────────────────────
const statusConfig: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  pending: { label: 'Menunggu', className: 'bg-amber-100 text-amber-700', icon: Clock },
  success: { label: 'Berhasil', className: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  failed: { label: 'Gagal', className: 'bg-red-100 text-red-700', icon: XCircle },
  expired: { label: 'Kedaluwarsa', className: 'bg-slate-100 text-slate-600', icon: XCircle }
};

// ── Midtrans snap.js type declaration ─────────────────
declare global {
  interface Window {
    snap: {
      pay: (
        token: string,
        options: {
          onSuccess: (result: Record<string, unknown>) => void;
          onPending: (result: Record<string, unknown>) => void;
          onError: (result: Record<string, unknown>) => void;
          onClose: () => void;
        }
      ) => void;
    };
  }
}

/* ═══════════════════════════════════════════════════════
   TOP-UP FORM (Pilih Nominal)
   ═══════════════════════════════════════════════════════ */
function TopupForm({ onPay, loading, minTopup, voucherCode, voucherError, onVoucherCodeChange }: { onPay: (amount: number) => void; loading: boolean; minTopup: number; voucherCode: string; voucherError: string | null; onVoucherCodeChange: (code: string) => void }) {
  const user = useAuthStore((s) => s.user);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Generate preset amounts dari minTopup (1x, 2x, 5x, 10x, 20x)
  const presetAmounts = PRESET_TEMPLATES.map((m) => m * minTopup);

  const finalAmount = selectedAmount || (parseInt(customAmount) > 0 ? parseInt(customAmount) : 0);

  return (
    <>
      <h1 className="text-xl font-extrabold text-dark mb-1">Top-up Saldo</h1>
      <p className="text-sm text-slate-500 mb-6">Pilih nominal atau masukkan jumlah custom (minimum {formatRupiah(minTopup)}).</p>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-red-700">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
            ×
          </button>
        </div>
      )}

      {/* Current balance */}
      <div className="flex items-center gap-3 mb-6 p-4 bg-brand-50 rounded-xl">
        <Wallet className="h-5 w-5 text-brand" />
        <div>
          <p className="text-xs text-slate-500">Saldo saat ini</p>
          <p className="text-lg font-bold text-dark">{formatRupiah(user?.saldoRupiah ?? 0)}</p>
        </div>
      </div>

      {/* Preset amounts — dinamis dari minTopup */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {presetAmounts.map((amt) => (
          <button
            key={amt}
            onClick={() => {
              setSelectedAmount(amt);
              setCustomAmount('');
              setError(null);
            }}
            className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${selectedAmount === amt ? 'border-brand bg-brand-50 text-brand' : 'border-slate-200 text-slate-600 hover:border-brand-200 hover:bg-brand-50/50'}`}>
            {formatRupiah(amt)}
          </button>
        ))}
      </div>

      {/* Custom amount */}
      <div className="mb-6">
        <label className="text-sm font-medium text-slate-600 mb-1.5 block">Atau masukkan nominal lain</label>
        <input
          type="number"
          placeholder={`Contoh: ${minTopup * 5}`}
          value={customAmount}
          onChange={(e) => {
            setCustomAmount(e.target.value);
            setSelectedAmount(null);
            setError(null);
          }}
          className="w-full h-11 rounded-xl border border-slate-200 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all"
        />
      </div>

      {/* Voucher */}
      <div className="pt-2 p-3 bg-amber-50/60 border border-amber-200/60 rounded-xl">
        <Label className="text-sm font-medium mb-1.5 flex items-center gap-1.5 text-slate-600">
          <Gift className="h-4 w-4 text-amber-500" />
          Kode Voucher <span className="text-slate-400 font-normal">(opsional)</span>
        </Label>
        <Input value={voucherCode} onChange={(e) => onVoucherCodeChange(e.target.value.toUpperCase())} className="rounded-xl h-11 font-mono tracking-wider" placeholder="MAS-PROMO2026" disabled={loading} />
        {voucherError && <p className="text-xs text-red-500 mt-1">{voucherError}</p>}
        {voucherCode.trim() && !voucherError && <p className="text-xs text-emerald-600 mt-1">Voucher akan divalidasi saat pembayaran</p>}
      </div>

      <Button
        onClick={() => {
          if (finalAmount < minTopup) {
            setError(`Nominal minimum top-up adalah ${formatRupiah(minTopup)}.`);
            return;
          }
          setError(null);
          onPay(finalAmount);
        }}
        disabled={finalAmount < minTopup || loading}
        className="w-full bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold h-11 disabled:opacity-50 mt-5">
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Memproses...
          </>
        ) : (
          'Lanjut ke Pembayaran'
        )}
      </Button>
    </>
  );
}

/* ═══════════════════════════════════════════════════════
   QR PAYMENT SCREEN (Fallback — tanpa Midtrans / mock)
   ═══════════════════════════════════════════════════════ */
function QrPaymentScreen({ topupId, amount, qrCodeUrl, initialTimer, onSuccess, onExpired, onCancel, voucherInfo }: { topupId: string; amount: number; qrCodeUrl: string; initialTimer: number; onSuccess: () => void; onExpired: () => void; onCancel: () => void; voucherInfo: VoucherInfo | null }) {
  const [timer, setTimer] = useState(initialTimer);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(true);
  const [qrLoaded, setQrLoaded] = useState(false);
  const [qrError, setQrError] = useState(false);
  const confirmedRef = useRef(false);

  // Timer countdown
  useEffect(() => {
    if (!polling || timer <= 0 || confirmedRef.current) return;
    const interval = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [polling, timer]);

  // Check expired
  useEffect(() => {
    if (timer <= 0 && !confirmedRef.current) {
      setPolling(false);
      onExpired();
    }
  }, [timer, onExpired]);

  // Auto-poll status every 3 seconds
  useEffect(() => {
    if (!polling || confirmedRef.current) return;

    const poll = async () => {
      try {
        const result = await apiGet<TopupStatusResult>(`/api/wallet/topup/${topupId}`);
        if (result.status === 'success' && !confirmedRef.current) {
          confirmedRef.current = true;
          setPolling(false);
          onSuccess();
        } else if (result.status === 'expired' && !confirmedRef.current) {
          confirmedRef.current = true;
          setPolling(false);
          setTimer(0);
          onExpired();
        }
      } catch {
        // Silently fail — timer still ticking
      }
    };

    // Poll immediately, then every 3 seconds
    poll();
    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [polling, topupId, onSuccess, onExpired]);

  // Handle manual "Saya Sudah Bayar" (dev confirm)
  const handleConfirm = async () => {
    if (confirmedRef.current) return;
    setConfirming(true);
    setError(null);

    try {
      await apiPost('/api/wallet/topup/confirm', { topupId });
      confirmedRef.current = true;
      setPolling(false);
      onSuccess();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setError('Transaksi sudah diproses sebelumnya.');
          confirmedRef.current = true;
          setPolling(false);
        } else if (err.status === 410) {
          setError('Pembayaran sudah kedaluwarsa. Silakan buat top-up baru.');
          confirmedRef.current = true;
          setPolling(false);
          setTimer(0);
          onExpired();
        } else {
          setError(err.message);
        }
      } else {
        setError('Gagal mengkonfirmasi pembayaran. Silakan coba lagi.');
      }
    } finally {
      setConfirming(false);
    }
  };

  const minutes = Math.floor(Math.max(0, timer) / 60);
  const seconds = Math.max(0, timer) % 60;
  const timerDisplay = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  const isUrgent = timer <= 120; // last 2 minutes
  const isExpired = timer <= 0;

  if (isExpired) return null; // parent handles expired state

  return (
    <>
      <h1 className="text-xl font-extrabold text-dark mb-6 text-center">Pembayaran</h1>

      {/* QR Code */}
      <div className="flex justify-center mb-6">
        <div className="w-52 h-52 bg-white rounded-2xl border-2 border-slate-200 flex flex-col items-center justify-center relative overflow-hidden">
          {!qrLoaded && !qrError && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-50">
              <Loader2 className="h-8 w-8 text-slate-300 animate-spin" />
            </div>
          )}
          {qrError ? (
            <div className="flex flex-col items-center justify-center p-4">
              <QrCode className="h-16 w-16 text-slate-300 mb-2" />
              <span className="text-xs text-slate-400 font-medium">QR Code</span>
            </div>
          ) : (
            <img src={qrCodeUrl} alt="QR Code Pembayaran" className={`w-full h-full object-contain p-3 transition-opacity duration-300 ${qrLoaded ? 'opacity-100' : 'opacity-0'}`} onLoad={() => setQrLoaded(true)} onError={() => setQrError(true)} />
          )}
        </div>
      </div>

      {/* Amount */}
      <div className="text-center mb-4">
        <p className="text-sm text-slate-500">Total Pembayaran</p>
        <p className="text-3xl font-extrabold text-dark">{formatRupiah(amount)}</p>
        {voucherInfo && (
          <div className="mt-2 flex items-center justify-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-2 rounded-xl text-sm">
            <Gift className="h-4 w-4" />
            <span>
              Voucher <span className="font-mono font-semibold">{voucherInfo.code}</span> aktif — bonus saldo <strong>+Rp{voucherInfo.bonusPages.toLocaleString('id-ID')}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Timer */}
      <div className={`flex items-center justify-center gap-2 text-sm mb-2 ${isUrgent ? 'text-red-600 font-semibold' : 'text-amber-600'}`}>
        <Clock className="h-4 w-4" />
        <span>
          {isUrgent ? 'Segera bayar! ' : 'Menunggu pembayaran... '}
          {timerDisplay}
        </span>
      </div>

      {/* Polling indicator */}
      <p className="text-center text-xs text-slate-400 mb-6">Status diperbarui otomatis setiap 3 detik</p>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
          <p className="text-xs text-red-700 flex-1">{error}</p>
        </div>
      )}

      {/* Dev: Confirm button */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
        <p className="text-xs text-amber-700 font-medium mb-2 text-center">⚙️ Mode Development — Simulasi Pembayaran</p>
        <Button onClick={handleConfirm} disabled={confirming} className="w-full bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold h-11 disabled:opacity-50">
          {confirming ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Memproses...
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Saya Sudah Bayar
            </>
          )}
        </Button>
      </div>

      <Button variant="outline" className="w-full rounded-xl font-medium" onClick={onCancel} disabled={confirming}>
        Batalkan
      </Button>
    </>
  );
}

/* ═══════════════════════════════════════════════════════
   MIDTRANS SNAP PAYMENT SCREEN
   ═══════════════════════════════════════════════════════ */
function SnapPaymentScreen({ topupId, amount, snapToken, redirectUrl, voucherInfo, onSuccess, onExpired, onCancel }: { topupId: string; amount: number; snapToken: string; redirectUrl: string; voucherInfo: VoucherInfo | null; onSuccess: () => void; onExpired: () => void; onCancel: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(true);
  const confirmedRef = useRef(false);

  // ── Open Snap popup on mount ────────────────────────
  useEffect(() => {
    if (confirmedRef.current) return;

    // Load snap.js if not already loaded
    const loadAndPay = async () => {
      try {
        // Check if snap is already available
        if (window.snap) {
          openSnap();
          return;
        }

        // Load snap.js script
        const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
        if (!clientKey) {
          setError('Midtrans client key tidak ditemukan.');
          return;
        }

        const isProduction = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === 'true';
        const snapJsUrl = isProduction ? 'https://app.midtrans.com/snap/snap.js' : 'https://app.sandbox.midtrans.com/snap/snap.js';
        const script = document.createElement('script');
        script.src = snapJsUrl;
        script.setAttribute('data-client-key', clientKey);
        script.async = true;

        script.onload = () => {
          // Small delay to ensure snap is fully initialized
          setTimeout(() => {
            if (window.snap) {
              openSnap();
            } else {
              setError('Gagal memuat payment gateway. Coba refresh halaman.');
            }
          }, 500);
        };

        script.onerror = () => {
          setError('Gagal memuat payment gateway. Coba refresh halaman.');
        };

        document.body.appendChild(script);
      } catch {
        setError('Gagal membuka halaman pembayaran.');
      }
    };

    const openSnap = () => {
      if (confirmedRef.current || !window.snap) return;

      window.snap.pay(snapToken, {
        onSuccess: (_result) => {
          confirmedRef.current = true;
          setPolling(false);
          // Give webhook time to process, then check
          setTimeout(() => onSuccess(), 1500);
        },
        onPending: (_result) => {
          // User closed before paying — start polling
          startPolling();
        },
        onError: (_result) => {
          setError('Terjadi kesalahan saat pembayaran. Silakan coba lagi.');
        },
        onClose: () => {
          // User closed popup without paying — start polling in case they paid
          if (!confirmedRef.current) {
            startPolling();
          }
        }
      });
    };

    const startPolling = () => {
      setPolling(true);
    };

    loadAndPay();
  }, [snapToken, topupId, onSuccess, onExpired]);

  // ── Poll status (after popup closed without clear success) ──
  useEffect(() => {
    if (!polling || confirmedRef.current) return;

    const poll = async () => {
      try {
        const result = await apiGet<TopupStatusResult>(`/api/wallet/topup/${topupId}`);
        if (result.status === 'success' && !confirmedRef.current) {
          confirmedRef.current = true;
          setPolling(false);
          onSuccess();
        } else if (result.status === 'expired' && !confirmedRef.current) {
          confirmedRef.current = true;
          setPolling(false);
          onExpired();
        }
      } catch {
        // silent
      }
    };

    poll();
    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [polling, topupId, onSuccess, onExpired]);

  return (
    <div className="text-center">
      <h1 className="text-xl font-extrabold text-dark mb-4">Pembayaran via Midtrans</h1>

      {/* Amount */}
      <div className="mb-4">
        <p className="text-sm text-slate-500">Total Pembayaran</p>
        <p className="text-3xl font-extrabold text-dark">{formatRupiah(amount)}</p>
        {voucherInfo && (
          <div className="mt-2 inline-flex items-center justify-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-2 rounded-xl text-sm">
            <Gift className="h-4 w-4" />
            <span>
              Voucher <span className="font-mono font-semibold">{voucherInfo.code}</span> aktif — bonus saldo <strong>+Rp{voucherInfo.bonusPages.toLocaleString('id-ID')}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-start gap-3 text-left">
          <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
      )}

      {!error && (
        <>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
              <p className="text-sm font-medium text-blue-700">Menunggu pembayaran...</p>
            </div>
            <p className="text-xs text-blue-600">
              Jendela pembayaran Midtrans seharusnya terbuka otomatis.
              <br />
              Jika tidak terbuka, klik tombol di bawah.
            </p>
          </div>

          {/* Re-open snap button */}
          <button
            onClick={() => {
              if (window.snap) {
                window.snap.pay(snapToken, {
                  onSuccess: () => {
                    confirmedRef.current = true;
                    setPolling(false);
                    setTimeout(() => onSuccess(), 1500);
                  },
                  onPending: () => {
                    /* keep polling */
                  },
                  onError: () => {
                    setError('Terjadi kesalahan saat pembayaran.');
                  },
                  onClose: () => {
                    /* keep polling */
                  }
                });
              }
            }}
            className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold h-11 transition-colors mb-3">
            <ExternalLink className="h-4 w-4" />
            Buka Halaman Pembayaran
          </button>

          {/* Redirect link fallback */}
          <a href={redirectUrl} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-2 border border-slate-200 rounded-xl font-medium h-11 transition-colors mb-4 text-sm text-slate-600 hover:bg-slate-50">
            <ExternalLink className="h-3.5 w-3.5" />
            Buka di Tab Baru (jika popup diblokir)
          </a>
        </>
      )}

      {/* Cancel */}
      <Button variant="outline" className="w-full rounded-xl font-medium" onClick={onCancel}>
        Batalkan
      </Button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   SUCCESS SCREEN
   ═══════════════════════════════════════════════════════ */
function SuccessScreen({ amount }: { amount: number }) {
  return (
    <div className="text-center py-8">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <CheckCircle2 className="h-8 w-8 text-green-600" />
      </div>
      <h1 className="text-xl font-extrabold text-dark mb-2">Pembayaran Berhasil!</h1>
      <p className="text-sm text-slate-500 mb-4">
        Saldo sebesar <strong className="text-dark">{formatRupiah(amount)}</strong> telah ditambahkan.
      </p>
      <p className="text-xs text-slate-400">Mengalihkan ke dashboard...</p>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   EXPIRED SCREEN
   ═══════════════════════════════════════════════════════ */
function ExpiredScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="text-center py-8">
      <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
        <XCircle className="h-8 w-8 text-red-500" />
      </div>
      <h1 className="text-xl font-extrabold text-dark mb-2">Pembayaran Kedaluwarsa</h1>
      <p className="text-sm text-slate-500 mb-6">Waktu pembayaran telah habis. Silakan buat top-up baru.</p>
      <Button onClick={onRetry} className="bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold">
        <RefreshCw className="h-4 w-4 mr-2" />
        Buat Top-up Baru
      </Button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   TOPUP HISTORY
   ═══════════════════════════════════════════════════════ */
function TopupHistory({ onReopenPayment }: { onReopenPayment: (item: TopupHistoryItem) => void }) {
  const [reopeningId, setReopeningId] = useState<string | null>(null);
  // ...
  // Untuk item pending + snapToken:
  //   - Border amber (bukan abu)
  //   - Badge brand "Bayar Sekarang" (bukan badge status biasa)
  //   - Teks kecil "klik untuk bayar"
  //   - onClick → setReopeningId → onReopenPayment(item)
  // ...
  const [items, setItems] = useState<TopupHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiGet<{ items: TopupHistoryItem[] }>('/api/wallet/topup?limit=50');
      setItems(res.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat riwayat.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleReopen = (item: TopupHistoryItem) => {
    setReopeningId(item.id);
    onReopenPayment(item);
  };

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
            <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-5 w-20" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm text-red-700">{error}</p>
        </div>
        <button onClick={fetchHistory} className="text-red-400 hover:text-red-600">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-slate-400">
        <CreditCard className="h-10 w-10 mb-3 opacity-40" />
        <p className="text-sm">Belum ada riwayat top-up</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 max-h-96 overflow-y-auto">
      {items.map((item) => {
        const cfg = statusConfig[item.status] || statusConfig.pending;
        const StatusIcon = cfg.icon;
        const canReopen = item.status === 'pending' && item.snapToken; // ← TAMBAH
        return (
          <div key={item.id} className={`bg-white rounded-xl border p-4 flex items-center gap-4 transition-colors ${canReopen ? 'border-amber-200 hover:border-amber-300 cursor-pointer' : 'border-slate-200 hover:border-slate-300'}`} onClick={canReopen ? () => handleReopen(item) : undefined}>
            <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center shrink-0">
              <StatusIcon className={`h-5 w-5 ${item.status === 'success' ? 'text-green-500' : item.status === 'expired' ? 'text-slate-400' : item.status === 'failed' ? 'text-red-500' : 'text-amber-500'}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-dark">{formatRupiah(item.amount)}</p>
              <p className="text-xs text-slate-400 mt-0.5">{item.paidAt ? `Dibayar ${item.paidAt}` : item.expiresAt ? `Kedaluwarsa ${item.expiresAt}` : item.createdAt}</p>
              <p className="text-[10px] text-slate-300 font-mono mt-0.5">{item.gatewayOrderId}</p>
            </div>
            {canReopen ? (
              <div className="flex flex-col items-end gap-1 shrink-0">
                <Badge className="bg-brand text-white text-[10px] px-2.5 py-0.5 rounded-full font-medium">
                  {reopeningId === item.id ? (
                    <span className="flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Membuka...
                    </span>
                  ) : (
                    'Bayar Sekarang'
                  )}
                </Badge>
                <span className="text-[10px] text-slate-400">klik untuk bayar</span>
              </div>
            ) : (
              <Badge variant="secondary" className={`text-[10px] px-2 py-0.5 rounded-full font-medium shrink-0 ${cfg.className}`}>
                {cfg.label}
              </Badge>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN TOPUP COMPONENT
   ═══════════════════════════════════════════════════════ */
export default function Topup() {
  const navigate = useAppStore((s) => s.navigate);
  const goBack = useAppStore((s) => s.goBack);
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  // View state: 'form' | 'snap' | 'qr' | 'success' | 'expired' | 'history'
  const [view, setView] = useState<'form' | 'snap' | 'qr' | 'success' | 'expired' | 'history'>('form');
  const [topupId, setTopupId] = useState<string | null>(null);
  const [topupAmount, setTopupAmount] = useState(0);
  const [qrUrl, setQrUrl] = useState('');
  const [snapToken, setSnapToken] = useState('');
  const [redirectUrl, setRedirectUrl] = useState('');
  const [expiryTimer, setExpiryTimer] = useState(899); // 14:59
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [minTopup, setMinTopup] = useState(DEFAULT_MIN_TOPUP);
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherInfo, setVoucherInfo] = useState<VoucherInfo | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const activeTabRef = useRef('topup');

  // ── Fetch settings (min topup, harga, dll) ──────────────
  useEffect(() => {
    apiGet<AppSettings>('/api/settings')
      .then((s) => setMinTopup(s.minTopupAmount))
      .catch(() => {
        /* use default */
      });
  }, []);

  // ── Refresh profile helper ───────────────────────────
  const refreshProfile = useCallback(async () => {
    try {
      const profile = await apiGet<{
        nama: string;
        email: string;
        phone: string;
        token: string;
        tipeAkun: 'individu' | 'perusahaan';
        saldoRupiah: number;
        freePagesTotal: number;
        freePagesUsed: number;
        freePagesRemaining: number;
        createdAt: string;
      }>('/api/user/profile');
      updateProfile({
        nama: profile.nama,
        email: profile.email,
        phone: profile.phone,
        tipeAkun: profile.tipeAkun,
        saldoRupiah: profile.saldoRupiah,
        freePagesTotal: profile.freePagesTotal,
        freePagesUsed: profile.freePagesUsed
      });
    } catch {
      // Silent fail
    }
  }, [updateProfile]);

  // ── Handle "Lanjut ke Pembayaran" ────────────────────
  const handlePay = useCallback(
    async (amount: number) => {
      setCreatingOrder(true);
      setCreateError(null);

      try {
        const result = await apiPost<TopupCreateResult>('/api/wallet/topup', {
          amount,
          voucherCode: voucherCode.trim() || undefined
        });
        setTopupId(result.id);
        setTopupAmount(result.amount);
        setVoucherInfo(result.voucherInfo);
        setVoucherError(null);

        // Use server-calculated remaining seconds for accurate timer
        setExpiryTimer(result.expiresInSeconds > 0 ? result.expiresInSeconds : 899);

        if (result.snapToken) {
          // Midtrans SNAP mode — open snap popup
          setSnapToken(result.snapToken);
          setRedirectUrl(result.redirectUrl || '');
          setView('snap');
        } else {
          // Fallback/mock mode — show QR code
          setQrUrl(result.qrCodeUrl || '');
          setView('qr');
        }
      } catch (err) {
        if (err instanceof ApiError) {
          setCreateError(err.message);
        } else {
          setCreateError('Gagal membuat transaksi top-up. Silakan coba lagi.');
        }
      } finally {
        setCreatingOrder(false);
      }
    },
    [voucherCode]
  );

  // ── Handle success ───────────────────────────────────
  const handleSuccess = useCallback(async () => {
    setView('success');
    await refreshProfile();
    // Navigate to dashboard after 2 seconds
    setTimeout(() => {
      navigate('dashboard');
    }, 2000);
  }, [refreshProfile, navigate]);

  // ── Handle expired ───────────────────────────────────
  const handleExpired = useCallback(() => {
    setView('expired');
  }, []);

  // ── Reset to form ────────────────────────────────────
  const [formKey, setFormKey] = useState(0);
  const resetToForm = useCallback(() => {
    setView('form');
    setTopupId(null);
    setQrUrl('');
    setSnapToken('');
    setRedirectUrl('');
    setCreateError(null);
    setVoucherInfo(null);
    setVoucherError(null);
    setFormKey((k) => k + 1);
  }, []);

  // ── Reopen pending payment from riwayat ─────────────
  const handleReopenPayment = useCallback((item: TopupHistoryItem) => {
    if (!item.snapToken || !item.id) return;
    setTopupId(item.id);
    setTopupAmount(item.amount);
    setSnapToken(item.snapToken);
    setRedirectUrl('');
    setVoucherInfo(null);
    setView('snap');
  }, []);

  // ── Tab change handler ───────────────────────────────
  const handleTabChange = useCallback(
    (value: string) => {
      activeTabRef.current = value;
      if (value === 'history') {
        setView('history');
      } else {
        // If we have an active session, don't reset it
        if (view !== 'qr' && view !== 'snap' && view !== 'success') {
          setView('form');
        }
      }
    },
    [view]
  );

  // Don't render if not authenticated
  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dot-pattern flex items-start justify-center px-4 py-12">
      <div className="w-full max-w-[520px]">
        {/* Back button — only on form/history view */}
        {(view === 'form' || view === 'history') && (
          <button onClick={goBack} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand transition-colors mb-6">
            <ChevronLeft className="h-4 w-4" />
            Kembali
          </button>
        )}

        {/* Back button — on QR/Snap/Success/Expired view */}
        {(view === 'qr' || view === 'snap' || view === 'success' || view === 'expired') && (
          <button onClick={resetToForm} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand transition-colors mb-6">
            <ChevronLeft className="h-4 w-4" />
            Buat Top-up Baru
          </button>
        )}

        <div className="bg-white rounded-3xl shadow-lg border border-slate-200 p-6 sm:p-8">
          {/* Tabs: Top-up | Riwayat */}
          {view !== 'success' && (
            <Tabs defaultValue="topup" className="mb-6" onValueChange={handleTabChange}>
              <TabsList className="bg-gray-100 rounded-xl p-1 w-full">
                <TabsTrigger value="topup" className="rounded-lg text-sm font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm flex-1 gap-1.5">
                  <CreditCard className="h-3.5 w-3.5" />
                  Top-up
                </TabsTrigger>
                <TabsTrigger value="history" className="rounded-lg text-sm font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm flex-1 gap-1.5">
                  <History className="h-3.5 w-3.5" />
                  Riwayat
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          {/* View: Form */}
          {view === 'form' && (
            <>
              {createError && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700 flex-1">{createError}</p>
                  <button onClick={() => setCreateError(null)} className="text-red-400 hover:text-red-600">
                    ×
                  </button>
                </div>
              )}
              <TopupForm key={formKey} onPay={(amount) => handlePay(amount)} loading={creatingOrder} minTopup={minTopup} voucherCode={voucherCode} voucherError={voucherError} onVoucherCodeChange={setVoucherCode} />
            </>
          )}

          {/* View: Snap Payment (Midtrans) */}
          {view === 'snap' && topupId && snapToken && <SnapPaymentScreen topupId={topupId} amount={topupAmount} snapToken={snapToken} redirectUrl={redirectUrl} voucherInfo={voucherInfo} onSuccess={handleSuccess} onExpired={handleExpired} onCancel={resetToForm} />}

          {/* View: QR Payment (fallback/mock) */}
          {view === 'qr' && topupId && qrUrl && <QrPaymentScreen topupId={topupId} amount={topupAmount} qrCodeUrl={qrUrl} initialTimer={expiryTimer} onSuccess={handleSuccess} onExpired={handleExpired} onCancel={resetToForm} voucherInfo={voucherInfo} />}

          {/* View: Success */}
          {view === 'success' && <SuccessScreen amount={topupAmount} />}

          {/* View: Expired */}
          {view === 'expired' && <ExpiredScreen onRetry={resetToForm} />}

          {/* View: History */}
          {view === 'history' && <TopupHistory onReopenPayment={handleReopenPayment} />}
        </div>

        {/* Info box */}
        {(view === 'form' || view === 'history') && (
          <div className="mt-4 bg-white/60 border border-slate-200 rounded-2xl p-4">
            <h3 className="text-xs font-semibold text-slate-500 mb-2">Informasi Top-up</h3>
            <ul className="text-xs text-slate-400 space-y-1">
              <li>• Pembayaran via Midtrans (QRIS, GoPay, bank transfer, dll)</li>
              <li>• Minimum top-up: {formatRupiah(minTopup)}</li>
              <li>• Batas waktu pembayaran: 15 menit</li>
              <li>• Saldo bertambah secara otomatis setelah pembayaran berhasil</li>
              <li>• 1 halaman convert = Rp1.000 (kecuali Rename Faktur: Rp100/file)</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
