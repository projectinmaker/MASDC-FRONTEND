'use client'

import { useState, useEffect, useRef, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { formatRupiah } from '@/lib/store'
import { apiPost, ApiError } from '@/lib/api'
import {
  Loader2,
  Wallet,
  X,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

// ── Types ──────────────────────────────────────────
export interface PreCheckResult {
  fileCount: number
  totalPages: number
  pricePerUnit: number
  pricingUnit: string
  totalCost: number
  currentBalance: number
  sufficient: boolean
  shortfall: number
  isInternal: boolean
  fileDetails: { name: string; pages: number }[]
}

interface PreCheckDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void          // dipanggil saat saldo cukup & user klik "Ya, Proses"
  onTopUp: () => void            // dipanggil saat saldo kurang & user klik "Top Up"
  files: File[]
  toolName: string
  toolIcon: ReactNode
  /** Tailwind classes: [icon-bg, icon-text, confirm-btn-bg, confirm-btn-hover-bg] */
  colorClasses: [string, string, string, string]
  pricingUnit: 'page' | 'file'
  pricePerUnit: number
  /** Label tambahan (misalnya: "Mode: Buku Bank") */
  extraInfo?: { label: string; value: string }[]
}

// ── Component ──────────────────────────────────────
export default function PreCheckDialog({
  open,
  onClose,
  onConfirm,
  onTopUp,
  files,
  toolName,
  toolIcon,
  colorClasses,
  pricingUnit,
  pricePerUnit,
  extraInfo,
}: PreCheckDialogProps) {
  const [phase, setPhase] = useState<'loading' | 'result' | 'error'>('loading')
  const [result, setResult] = useState<PreCheckResult | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Reset & fetch setiap kali dialog dibuka
  useEffect(() => {
    if (!open) return

    const controller = new AbortController()
    abortRef.current = controller

    async function runPreCheck() {
      // Reset state inside async callback (not synchronously in effect body)
      setPhase('loading')
      setResult(null)
      setErrorMsg(null)

      try {
        const formData = new FormData()
        for (const f of files) {
          formData.append('files', f)
        }
        formData.append('pricingUnit', pricingUnit)
        formData.append('pricePerUnit', String(pricePerUnit))

        const data = await apiPost<PreCheckResult>('/api/tools/pre-check', formData)
        setResult(data)
        setPhase('result')
      } catch (err) {
        if (controller.signal.aborted) return
        if (err instanceof ApiError) {
          setErrorMsg(err.message)
        } else {
          setErrorMsg('Gagal menghitung estimasi. Silakan coba lagi.')
        }
        setPhase('error')
      }
    }

    runPreCheck()

    return () => {
      controller.abort()
    }
  }, [open, files, pricingUnit, pricePerUnit])

  // Cleanup
  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  if (!open) return null

  const [bgLight, textMain, , ] = colorClasses
  const confirmBtnClass = colorClasses[2]
  const confirmBtnHoverClass = colorClasses[3]
  const isLoading = phase === 'loading'
  const isError = phase === 'error'
  const isSufficient = result?.sufficient === true

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 animate-fade-up">
        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className={`w-10 h-10 ${bgLight} ${textMain} rounded-xl flex items-center justify-center`}>
            {toolIcon}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-dark">Konfirmasi Proses</h3>
            <p className="text-xs text-slate-400 truncate">{toolName}</p>
          </div>
          {!isLoading && (
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* ── Phase: Loading ──────────────────────── */}
        {isLoading && (
          <div className="py-8 flex flex-col items-center">
            <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <Loader2 className="h-7 w-7 text-slate-400 animate-spin" />
            </div>
            <p className="text-sm font-medium text-dark mb-1">
              {pricingUnit === 'page' ? 'Menghitung halaman PDF...' : 'Menghitung file...'}
            </p>
            <p className="text-xs text-slate-400">
              {files.length} file sedang dianalisis
            </p>
          </div>
        )}

        {/* ── Phase: Error ───────────────────────── */}
        {isError && (
          <div className="py-4">
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-5 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-red-700 font-medium">Gagal Menghitung</p>
                <p className="text-sm text-red-600 mt-0.5">{errorMsg}</p>
              </div>
            </div>
            <Button
              onClick={onClose}
              variant="outline"
              className="w-full border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl h-10 text-sm font-medium"
            >
              Tutup
            </Button>
          </div>
        )}

        {/* ── Phase: Result ──────────────────────── */}
        {phase === 'result' && result && (
          <>
            <div className="space-y-2.5 mb-6">
              {/* Jumlah File */}
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Jumlah File</span>
                <span className="font-medium text-dark">{result.fileCount} file PDF</span>
              </div>

              {/* Total halaman / total file (untuk per-page) */}
              {pricingUnit === 'page' && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Total Halaman</span>
                  <span className="font-medium text-dark">{result.totalPages} halaman</span>
                </div>
              )}

              {/* Extra info (mode, dll) */}
              {extraInfo?.map((info) => (
                <div key={info.label} className="flex justify-between text-sm">
                  <span className="text-slate-500">{info.label}</span>
                  <span className="font-medium text-dark">{info.value}</span>
                </div>
              ))}

              {/* Biaya & Saldo — hanya untuk non-internal */}
              {!result.isInternal && (
                <div className="border-t border-slate-100 pt-3 mt-1 space-y-2.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">
                      {pricingUnit === 'page' ? 'Biaya' : 'Biaya'}
                    </span>
                    <span className="font-semibold text-dark">
                      {formatRupiah(result.totalCost)}
                      <span className="text-xs font-normal text-slate-400 ml-1.5">
                        ({result.totalPages} {pricingUnit === 'page' ? 'hlm' : 'file'} × Rp{pricePerUnit.toLocaleString('id-ID')})
                      </span>
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Saldo saat ini</span>
                    <span className={`font-medium ${isSufficient ? 'text-dark' : 'text-red-600'}`}>
                      {formatRupiah(result.currentBalance)}
                    </span>
                  </div>

                  {/* Saldo cukup: indikator hijau */}
                  {isSufficient && (
                    <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-3 py-2.5 mt-1">
                      <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                      <span className="text-xs text-green-700 font-medium">
                        Saldo mencukupi — sisa saldo {formatRupiah(result.currentBalance - result.totalCost)} setelah proses
                      </span>
                    </div>
                  )}

                  {/* Saldo kurang: indikator merah */}
                  {!isSufficient && (
                    <div className="space-y-2 mt-1">
                      <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5">
                        <Wallet className="h-4 w-4 text-red-500 shrink-0" />
                        <span className="text-xs text-red-700 font-medium">
                          Saldo tidak cukup — kekurangan {formatRupiah(result.shortfall)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Buttons */}
            <div className="flex gap-3">
              {!isSufficient ? (
                /* ── Saldo Tidak Cukup ── */
                <>
                  <Button
                    variant="outline"
                    onClick={onClose}
                    className="flex-1 border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl h-10 text-sm font-medium"
                  >
                    Batal
                  </Button>
                  <Button
                    onClick={onTopUp}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded-xl h-10 text-sm font-medium"
                  >
                    <Wallet className="h-4 w-4 mr-2" />
                    Top Up Saldo
                  </Button>
                </>
              ) : (
                /* ── Saldo Cukup ── */
                <>
                  <Button
                    variant="outline"
                    onClick={onClose}
                    className="flex-1 border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl h-10 text-sm font-medium"
                  >
                    Batal
                  </Button>
                  <Button
                    onClick={onConfirm}
                    className={`flex-1 ${confirmBtnClass} ${confirmBtnHoverClass} text-white rounded-xl h-10 text-sm font-medium`}
                  >
                    Ya, Proses
                  </Button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}