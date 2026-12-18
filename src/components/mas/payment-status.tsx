'use client'

import { useEffect, useState, useCallback, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/lib/store'
import { useAuthStore } from '@/lib/auth-store'
import { apiGet, apiPost, ApiError } from '@/lib/api'
import {
  XCircle,
  Clock,
  CheckCircle2,
  ArrowLeft,
  RefreshCw,
  Home,
  Loader2,
  CreditCard,
  Zap,
} from 'lucide-react'

// ── Types ─────────────────────────────────────────────
type PaymentState = 'error' | 'pending' | 'finish' | 'checking'

interface TopupStatusResult {
  id: string
  amount: number
  status: 'pending' | 'success' | 'failed' | 'expired'
  paymentMethod: string
  gatewayOrderId: string
  qrCodeUrl: string
  expiresAt: string | null
}

// ── Inner component (needs useSearchParams inside Suspense) ──
function PaymentStatusInner() {
  const searchParams = useSearchParams()
  const navigate = useAppStore((s) => s.navigate)
  const user = useAuthStore((s) => s.user)
  const [paymentState, setPaymentState] = useState<PaymentState>('checking')
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState('')
  const [topupId, setTopupId] = useState<string | null>(null)

  const status = searchParams.get('status') // 'error' | 'pending' | null (finish)
  const orderId = searchParams.get('order_id') || searchParams.get('transaction_id')

  // ── Check actual transaction status from backend ────
  const checkTransactionStatus = useCallback(async () => {
    if (!orderId) {
      setPaymentState('finish')
      setLoading(false)
      return
    }

    try {
      // Try to find the transaction by gateway order ID
      const result = await apiGet<{ items: TopupStatusResult[]; total: number; page: number }>(
        `/api/wallet/topup?page=1&limit=5`
      )
      const match = result.items?.find(
        (t) => t.gatewayOrderId === orderId
      )
      if (match) {
        setTopupId(match.id)
        if (match.status === 'success') {
          setPaymentState('finish')
        } else if (match.status === 'pending') {
          setPaymentState('pending')
        } else if (match.status === 'failed') {
          setPaymentState('error')
          setErrorMessage('Pembayaran gagal. Silakan coba lagi dengan metode pembayaran lain.')
        } else if (match.status === 'expired') {
          setPaymentState('error')
          setErrorMessage('Waktu pembayaran telah habis. Saldo belum terpotong. Anda bisa mencoba sinkronisasi jika sudah membayar.')
        }
      } else {
        // Order not found in recent list — treat as finish (webhook might not have arrived yet)
        setPaymentState('finish')
      }
    } catch {
      setPaymentState('finish')
    }
    setLoading(false)
  }, [orderId])

  // ── Sync with Midtrans API ──────────────────────────
  const handleSync = async () => {
    if (!topupId) return
    setSyncing(true)
    setSyncMessage('')
    try {
      const result = await apiPost<{ status: string; message: string; midtransStatus?: string }>(
        `/api/wallet/topup/${topupId}/sync`
      )
      setSyncMessage(result.message)
      if (result.status === 'success') {
        // Berhasil — refresh status
        setTimeout(() => {
          setPaymentState('finish')
          setSyncing(false)
        }, 1500)
      } else {
        setSyncing(false)
        // Re-check local status after sync
        checkTransactionStatus()
      }
    } catch (e) {
      setSyncMessage(e instanceof ApiError ? e.message : 'Gagal sinkronisasi. Coba lagi.')
      setSyncing(false)
    }
  }

  // ── Determine initial state from URL params ─────────
  useEffect(() => {
    if (status === 'error') {
      // Sync state from URL param via microtask to avoid synchronous setState in effect
      queueMicrotask(() => {
        setPaymentState('error')
        setErrorMessage('Terjadi kesalahan saat proses pembayaran. Pembayaran tidak berhasil diproses.')
        setLoading(false)
      })
    } else if (status === 'pending') {
      queueMicrotask(() => {
        setPaymentState('pending')
        setLoading(false)
      })
    } else {
      // finish — no status param, try to verify
      queueMicrotask(() => {
        checkTransactionStatus()
      })
    }
  }, [status, checkTransactionStatus])

  // ── Retry checking status ───────────────────────────
  const handleRetry = () => {
    setLoading(true)
    setErrorMessage('')
    setSyncMessage('')
    checkTransactionStatus()
  }

  // ── Don't render if not authenticated ────────────────
  if (!user) {
    return null
  }

  // Show sync button only when there's a topupId and status is not success
  const showSyncButton = topupId && paymentState !== 'finish' && paymentState !== 'checking'

  return (
    <div className="min-h-screen bg-gray-50 dot-pattern flex items-start justify-center px-4 py-12">
      <div className="w-full max-w-[520px]">
        {/* Back button */}
        <button
          onClick={() => navigate('dashboard')}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Dashboard
        </button>

        {/* Loading state */}
        {loading && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
            <Loader2 className="h-10 w-10 text-brand animate-spin mx-auto mb-4" />
            <h2 className="text-lg font-bold text-dark mb-2">Memeriksa Status Pembayaran...</h2>
            <p className="text-sm text-slate-500">Mohon tunggu sebentar</p>
          </div>
        )}

        {/* ── ERROR STATE ──────────────────────────────── */}
        {!loading && paymentState === 'error' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="h-10 w-10 text-red-500" />
            </div>
            <h2 className="text-xl font-bold text-dark mb-2">Pembayaran Gagal</h2>
            <p className="text-sm text-slate-500 mb-2">{errorMessage}</p>
            {orderId && (
              <p className="text-xs text-slate-400 mb-4 font-mono">
                Order ID: {orderId}
              </p>
            )}
            {!orderId && <div className="mb-4" />}

            {/* Sync message */}
            {syncMessage && (
              <p className={`text-sm mb-4 ${syncMessage.toLowerCase().includes('berhasil') ? 'text-green-600' : 'text-amber-600'}`}>
                {syncMessage}
              </p>
            )}

            <div className="flex flex-col gap-3">
              {showSyncButton && (
                <Button
                  onClick={handleSync}
                  disabled={syncing}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white"
                >
                  {syncing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Zap className="h-4 w-4 mr-2" />}
                  {syncing ? 'Memeriksa Midtrans...' : 'Sinkronkan Pembayaran'}
                </Button>
              )}
              <Button
                onClick={() => navigate('topup')}
                className="w-full bg-brand hover:bg-brand/90 text-white"
              >
                <CreditCard className="h-4 w-4 mr-2" />
                Coba Bayar Lagi
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('dashboard')}
                className="w-full"
              >
                <Home className="h-4 w-4 mr-2" />
                Ke Dashboard
              </Button>
            </div>
          </div>
        )}

        {/* ── PENDING STATE ────────────────────────────── */}
        {!loading && paymentState === 'pending' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
            <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="h-10 w-10 text-amber-500" />
            </div>
            <h2 className="text-xl font-bold text-dark mb-2">Menunggu Pembayaran</h2>
            <p className="text-sm text-slate-500 mb-2">
              Pembayaran Anda sedang diproses. Saldo akan otomatis bertambah setelah pembayaran dikonfirmasi.
            </p>
            <p className="text-xs text-slate-400 mb-1">
              Proses konfirmasi biasanya memakan waktu 1-5 menit.
            </p>
            {orderId && (
              <p className="text-xs text-slate-400 mb-4 font-mono">
                Order ID: {orderId}
              </p>
            )}
            {!orderId && <div className="mb-4" />}

            {/* Sync message */}
            {syncMessage && (
              <p className={`text-sm mb-4 ${syncMessage.toLowerCase().includes('berhasil') ? 'text-green-600' : 'text-amber-600'}`}>
                {syncMessage}
              </p>
            )}

            <div className="flex flex-col gap-3">
              {showSyncButton && (
                <Button
                  onClick={handleSync}
                  disabled={syncing}
                  variant="outline"
                  className="w-full border-amber-300 text-amber-700 hover:bg-amber-50"
                >
                  {syncing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Zap className="h-4 w-4 mr-2" />}
                  {syncing ? 'Memeriksa Midtrans...' : 'Sinkronkan dengan Midtrans'}
                </Button>
              )}
              <Button
                onClick={handleRetry}
                variant="outline"
                className="w-full"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Cek Ulang Status
              </Button>
              <Button
                onClick={() => navigate('dashboard')}
                className="w-full bg-brand hover:bg-brand/90 text-white"
              >
                <Home className="h-4 w-4 mr-2" />
                Ke Dashboard
              </Button>
            </div>
          </div>
        )}

        {/* ── FINISH / SUCCESS STATE ───────────────────── */}
        {!loading && paymentState === 'finish' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="h-10 w-10 text-green-500" />
            </div>
            <h2 className="text-xl font-bold text-dark mb-2">Pembayaran Selesai</h2>
            <p className="text-sm text-slate-500 mb-2">
              Terima kasih! Pembayaran Anda telah berhasil diproses.
            </p>
            <p className="text-sm text-slate-500 mb-6">
              Saldo Anda akan otomatis bertambah dalam beberapa saat.
            </p>

            <div className="flex flex-col gap-3">
              <Button
                onClick={() => navigate('dashboard')}
                className="w-full bg-brand hover:bg-brand/90 text-white"
              >
                <Home className="h-4 w-4 mr-2" />
                Ke Dashboard
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('topup')}
                className="w-full"
              >
                <CreditCard className="h-4 w-4 mr-2" />
                Top Up Lagi
              </Button>
            </div>
          </div>
        )}

        {/* Help text at bottom */}
        {!loading && (
          <div className="mt-6 text-center">
            <p className="text-xs text-slate-400">
              Butuh bantuan? Hubungi admin melalui WhatsApp.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Main component with Suspense boundary ─────────────
export default function PaymentStatus() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 dot-pattern flex items-center justify-center px-4 py-12">
          <div className="text-center">
            <Loader2 className="h-8 w-8 text-brand animate-spin mx-auto mb-3" />
            <p className="text-sm text-slate-500">Memuat...</p>
          </div>
        </div>
      }
    >
      <PaymentStatusInner />
    </Suspense>
  )
}
