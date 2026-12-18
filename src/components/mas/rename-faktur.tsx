'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { apiPost, apiGet, ApiError } from '@/lib/api';
import { formatRupiah } from '@/lib/store';
import { ArrowLeft, Upload, FileText, X, CheckCircle2, AlertCircle, Download, Loader2, RefreshCw, FileEdit, Wallet } from 'lucide-react';

// ── Types ──────────────────────────────────────────
interface RenameStatus {
  status: 'processing' | 'done' | 'error' | 'expired';
  download_name?: string;
  message?: string;
  failed_files?: string[];
  total_renamed?: number;
}

interface InsufficientBalanceInfo {
  insufficientBalance: true;
  requiredAmount: number;
  currentBalance: number;
  fileCount: number;
  pricePerFile: number;
}

type Step = 'upload' | 'processing' | 'result';

const PRICE_PER_FILE = 100;

// ── Helpers ────────────────────────────────────────
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ── Component ──────────────────────────────────────
export default function RenameFaktur() {
  const navigate = useAppStore((s) => s.navigate);
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const [step, setStep] = useState<Step>('upload');
  const [jenisFaktur, setJenisFaktur] = useState('');
  const [perusahaan, setPerusahaan] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<RenameStatus | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);

  // Dialog states
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showInsufficientDialog, setShowInsufficientDialog] = useState(false);
  const [insufficientInfo, setInsufficientInfo] = useState<InsufficientBalanceInfo | null>(null);

  const isInternal = user?.role === 'staff' || user?.role === 'super_admin';
  const totalCost = selectedFiles.length * PRICE_PER_FILE;
  const hasEnoughBalance = isInternal || (user?.saldoRupiah ?? 0) >= totalCost;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // ── Refresh profile after job completes ──────────
  const refreshProfile = useCallback(async () => {
    try {
      const profile = await apiGet<{
        saldoRupiah: number;
        freePagesTotal: number;
        freePagesUsed: number;
      }>('/api/user/profile');
      updateProfile({
        saldoRupiah: profile.saldoRupiah,
        freePagesTotal: profile.freePagesTotal,
        freePagesUsed: profile.freePagesUsed
      });
    } catch {
      /* silent */
    }
  }, [updateProfile]);

  // ── File selection ──────────────────────────────
  const handleFilesSelected = useCallback((files: File[]) => {
    const pdfs = files.filter((f) => f.name.toLowerCase().endsWith('.pdf'));
    if (pdfs.length === 0) {
      setError('Hanya file PDF yang diperbolehkan.');
      return;
    }
    setError(null);
    setSelectedFiles((prev) => [...prev, ...pdfs]);
  }, []);

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) handleFilesSelected(files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) handleFilesSelected(files);
  };

  const removeFile = (idx: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  // ── Process button click — check balance first ──
  const handleProcessClick = () => {
    if (!jenisFaktur.trim() || !perusahaan.trim()) {
      setError('Jenis faktur dan singkatan perusahaan wajib diisi.');
      return;
    }
    if (selectedFiles.length === 0) {
      setError('Upload minimal 1 file PDF.');
      return;
    }

    if (!isInternal && (user?.saldoRupiah ?? 0) < totalCost) {
      // Will be set by server, but also check client-side
      setInsufficientInfo({
        insufficientBalance: true,
        requiredAmount: totalCost,
        currentBalance: user?.saldoRupiah ?? 0,
        fileCount: selectedFiles.length,
        pricePerFile: PRICE_PER_FILE
      });
      setShowInsufficientDialog(true);
      return;
    }

    setShowConfirmDialog(true);
  };

  // ── Upload & Process (after confirmation) ───────
  const handleUpload = async () => {
    setShowConfirmDialog(false);
    setError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('jenis_faktur', jenisFaktur.trim());
      formData.append('perusahaan', perusahaan.trim());
      selectedFiles.forEach((f) => formData.append('pdf_files', f));

      const data = await apiPost<{ job_id: string; cost: number }>('/api/rename/upload', formData);
      const jid = data.job_id;
      setJobId(jid);
      setStep('processing');
      setElapsed(0);

      // Refresh profile to update balance
      refreshProfile();

      // Start elapsed timer
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);

      // Start polling
      pollRef.current = setInterval(async () => {
        try {
          const bp = process.env.NEXT_PUBLIC_BASE_PATH || '';
          const token = useAuthStore.getState().token;
          const resp = await fetch(`${bp}/api/rename/${jid}/status`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (!resp.ok) return;
          const json = await resp.json();
          if (!json.success) return;
          const s: RenameStatus = json.data;

          if (s.status === 'done' || s.status === 'error' || s.status === 'expired') {
            if (pollRef.current) clearInterval(pollRef.current);
            if (timerRef.current) clearInterval(timerRef.current);
            setProcessing(false);
            setStatus(s);
            setStep('result');
            // Refresh profile again (refund might have happened)
            refreshProfile();
          } else {
            setStatus(s);
          }
        } catch {
          // Continue polling
        }
      }, 2000);
    } catch (err) {
      if (err instanceof ApiError) {
        // Check if it's insufficient balance from server
        if (err.status === 402) {
          refreshProfile(); // get latest balance
          setInsufficientInfo(err.message as unknown as InsufficientBalanceInfo);
          setShowInsufficientDialog(true);
          return;
        }
        setError(err.message);
      } else {
        setError('Gagal mengupload file. Silakan coba lagi.');
      }
    } finally {
      setUploading(false);
    }
  };

  // ── Download ──────────────────────────────────
  const handleDownload = async () => {
    if (!jobId) return;
    try {
      const bp = process.env.NEXT_PUBLIC_BASE_PATH || '';
      const token = useAuthStore.getState().token;
      const resp = await fetch(`${bp}/api/rename/${jobId}/download`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!resp.ok) {
        setError('Gagal mengunduh file.');
        return;
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = status?.download_name || 'hasil_rename_faktur.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError('Gagal mengunduh file. Silakan coba lagi.');
    }
  };

  // ── Reset ─────────────────────────────────────
  const handleReset = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    setStep('upload');
    setJobId(null);
    setStatus(null);
    setError(null);
    setSelectedFiles([]);
    setElapsed(0);
    setProcessing(false);
    setJenisFaktur('');
    setPerusahaan('');
  };

  // ── Step labels ───────────────────────────────
  const steps = ['Upload', 'Proses', 'Hasil'];
  const stepIdx: Record<Step, number> = { upload: 0, processing: 1, result: 2 };
  const isDone = (s: Step) => stepIdx[s] < stepIdx[step];

  // ── Render ────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      {/* Topbar */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="flex items-center h-14 gap-3">
            <button onClick={() => navigate('dashboard')} className="p-1.5 text-slate-500 hover:text-dark hover:bg-slate-100 rounded-lg transition-colors" aria-label="Kembali">
              <ArrowLeft className="h-4.5 w-4.5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
                <FileEdit className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-dark leading-tight">Rename Faktur Pajak</h1>
                <p className="text-[11px] text-slate-400">Rename otomatis sesuai nomor & tanggal faktur</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 py-6 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          {/* Step indicators */}
          <div className="flex items-center justify-center mb-8 px-4">
            {steps.map((label, i) => (
              <div key={label} className="flex items-center gap-0">
                <div className="flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${isDone(step as Step) || i === stepIdx[step] ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-500'}`}>{isDone(step as Step) ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}</span>
                  <span className={`text-xs font-medium hidden sm:block ${i === stepIdx[step] ? 'text-dark' : 'text-slate-400'}`}>{label}</span>
                </div>
                {i < 2 && <div className={`w-8 sm:w-12 h-0.5 rounded-full transition-all mx-1 ${i < stepIdx[step] ? 'bg-green-500' : 'bg-slate-200'}`} />}
              </div>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-red-700 font-medium">Terjadi kesalahan</p>
                <p className="text-sm text-red-600 mt-0.5">{error}</p>
              </div>
              <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* ─── Step 1: Upload ──────────────────── */}
          {step === 'upload' && (
            <div className="animate-fade-up">
              <h2 className="text-lg font-bold text-dark mb-1">Upload File Faktur Pajak</h2>
              <p className="text-sm text-slate-500 mb-5">Upload faktur pajak PDF yang akan di-rename sesuai nomor faktur & tanggal.</p>

              {/* Form fields */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-dark mb-1.5">
                      Jenis Faktur <span className="text-red-500">*</span>
                    </label>
                    <input type="text" value={jenisFaktur} onChange={(e) => setJenisFaktur(e.target.value)} placeholder="PK atau PM" autoComplete="off" className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-dark placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-dark mb-1.5">
                      Singkatan Perusahaan <span className="text-red-500">*</span>
                    </label>
                    <input type="text" value={perusahaan} onChange={(e) => setPerusahaan(e.target.value)} placeholder="Contoh: PTMASSAAS" autoComplete="off" className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-dark placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand" />
                  </div>
                </div>
                <p className="text-xs text-slate-400">
                  Format nama hasil: <span className="font-mono text-slate-500">TANGGAL-JENISFAKTUR-NOFAKTUR_PERUSAHAAN.pdf</span>
                  {!isInternal && (
                    <span className="ml-2">
                      • <span className="font-medium text-slate-500">Rp{PRICE_PER_FILE}/file</span>
                    </span>
                  )}
                </p>
              </div>

              {/* File list (if files already selected) */}
              {selectedFiles.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-4 space-y-2 max-h-60 overflow-y-auto">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-slate-500">{selectedFiles.length} file dipilih</span>
                    <button onClick={() => setSelectedFiles([])} className="text-xs text-red-500 hover:text-red-700 font-medium">
                      Hapus semua
                    </button>
                  </div>
                  {selectedFiles.map((f, i) => (
                    <div key={`${f.name}-${i}`} className="flex items-center gap-3 px-3 py-2 bg-slate-50 rounded-xl group">
                      <FileText className="h-4 w-4 text-purple-500 shrink-0" />
                      <span className="text-sm text-dark flex-1 min-w-0 truncate">{f.name}</span>
                      <span className="text-xs text-slate-400 shrink-0">{formatFileSize(f.size)}</span>
                      <button onClick={() => removeFile(i)} className="p-1 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {/* Cost summary */}
                  {!isInternal && (
                    <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-200">
                      <span className="text-xs text-slate-500">
                        Biaya: {selectedFiles.length} file × Rp{PRICE_PER_FILE}
                      </span>
                      <span className={`text-sm font-semibold ${hasEnoughBalance ? 'text-dark' : 'text-red-600'}`}>{formatRupiah(totalCost)}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Info box */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-5">
                <p className="text-xs text-blue-900 font-medium mb-2 flex items-center gap-2">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Ketentuan Rename
                </p>
                <ul className="text-xs text-blue-800 space-y-1 leading-relaxed">
                  <li>• Hanya menerima file PDF</li>
                  <li>• Jenis faktur wajib diisi, misalnya PK (Faktur Keluaran) atau PM (Faktur Masukan)</li>
                  <li>• Nama perusahaan wajib diisi tanpa spasi (singkatan perusahaan)</li>
                  <li>• Pastikan file tidak rusak atau terenkripsi</li>
                  {!isInternal && (
                    <li>
                      • Biaya: <span className="font-semibold">Rp100 file Faktur PDF</span>
                    </li>
                  )}
                </ul>
              </div>

              {/* Dropzone */}
              <div className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-colors bg-white ${isDragOver ? 'border-brand bg-brand-50' : 'border-slate-300 hover:border-brand'} ${uploading ? 'pointer-events-none opacity-60' : ''}`} onClick={() => fileInputRef.current?.click()} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
                {uploading ? (
                  <>
                    <Loader2 className="h-12 w-12 text-brand mx-auto mb-4 animate-spin" />
                    <p className="text-sm font-medium text-slate-600 mb-1">Mengupload file...</p>
                    <p className="text-xs text-slate-400">Mohon tunggu sebentar</p>
                  </>
                ) : (
                  <>
                    <Upload className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-sm font-medium text-slate-600 mb-1">{selectedFiles.length > 0 ? 'Tambah file lagi atau klik Proses di bawah' : 'Klik untuk upload atau drag & drop'}</p>
                    <p className="text-xs text-slate-400">Format: PDF • File Faktur PDF</p>
                  </>
                )}
              </div>
              <input ref={fileInputRef} type="file" accept=".pdf" multiple className="hidden" onChange={onFileInputChange} />

              {/* Process button */}
              {selectedFiles.length > 0 && (
                <div className="mt-5 flex justify-end">
                  <Button onClick={handleProcessClick} disabled={uploading || !jenisFaktur.trim() || !perusahaan.trim()} className="bg-brand hover:bg-brand/90 text-white rounded-xl px-6 h-10 text-sm font-medium disabled:opacity-50">
                    {uploading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Mengupload...
                      </>
                    ) : (
                      <>
                        <FileEdit className="h-4 w-4 mr-2" />
                        Proses {selectedFiles.length} file
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* ─── Step 2: Processing ─────────────── */}
          {step === 'processing' && (
            <div className="animate-fade-up flex flex-col items-center justify-center py-16">
              <div className="relative mb-6">
                <div className="w-20 h-20 bg-purple-50 rounded-full flex items-center justify-center">
                  <Loader2 className="h-10 w-10 text-purple-500 animate-spin" />
                </div>
              </div>
              <h2 className="text-lg font-bold text-dark mb-1">Memproses Rename Faktur</h2>
              <p className="text-sm text-slate-500 mb-2">File sedang di-rename secara otomatis...</p>
              <p className="text-xs text-slate-400 font-mono">
                {Math.floor(elapsed / 60)}:{(elapsed % 60).toString().padStart(2, '0')}
              </p>
              {status?.message && <p className="text-xs text-slate-400 mt-3 max-w-xs text-center">{status.message}</p>}
            </div>
          )}

          {/* ─── Step 3: Result ──────────────────── */}
          {step === 'result' && status && (
            <div className="animate-fade-up">
              {status.status === 'done' ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mb-6">
                    <CheckCircle2 className="h-10 w-10 text-green-500" />
                  </div>
                  <h2 className="text-lg font-bold text-dark mb-1">Rename Berhasil!</h2>
                  <p className="text-sm text-slate-500 mb-1">{status.total_renamed ?? 0} file berhasil di-rename</p>
                  {status.failed_files && status.failed_files.length > 0 && (
                    <div className="mt-4 mb-4 max-w-md">
                      <p className="text-xs font-medium text-amber-600 mb-2">⚠ {status.failed_files.length} file gagal (sudah di-refund):</p>
                      <div className="text-left bg-amber-50 border border-amber-200 rounded-xl p-3 max-h-40 overflow-y-auto">
                        {status.failed_files.map((f, i) => (
                          <p key={i} className="text-xs text-amber-700 truncate">
                            {f}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3 mt-4">
                    <Button onClick={handleDownload} className="bg-green-600 hover:bg-green-700 text-white rounded-xl px-6 h-10 text-sm font-medium">
                      <Download className="h-4 w-4 mr-2" />
                      Download ZIP
                    </Button>
                    <Button variant="outline" onClick={handleReset} className="border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl px-6 h-10 text-sm font-medium">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Proses Lagi
                    </Button>
                  </div>
                </div>
              ) : status.status === 'expired' ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mb-6">
                    <AlertCircle className="h-10 w-10 text-amber-500" />
                  </div>
                  <h2 className="text-lg font-bold text-dark mb-1">File Kedaluwarsa</h2>
                  <p className="text-sm text-slate-500 mb-6">{status.message || 'File hasil sudah kedaluwarsa. Silakan proses ulang.'}</p>
                  <Button onClick={handleReset} className="bg-brand hover:bg-brand/90 text-white rounded-xl px-6 h-10 text-sm font-medium">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Proses Ulang
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6">
                    <AlertCircle className="h-10 w-10 text-red-500" />
                  </div>
                  <h2 className="text-lg font-bold text-dark mb-1">Proses Gagal</h2>
                  <p className="text-sm text-slate-500 mb-6">{status.message || 'Terjadi kesalahan saat memproses file. Saldo sudah di-refund.'}</p>
                  <div className="flex gap-3">
                    <Button onClick={handleReset} className="bg-brand hover:bg-brand/90 text-white rounded-xl px-6 h-10 text-sm font-medium">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Coba Lagi
                    </Button>
                    <Button variant="outline" onClick={() => navigate('dashboard')} className="border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl px-6 h-10 text-sm font-medium">
                      Kembali ke Dashboard
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* ─── Confirm Dialog ────────────────────── */}
      {showConfirmDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 animate-fade-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-brand-50 text-brand rounded-xl flex items-center justify-center">
                <FileEdit className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-dark">Konfirmasi Proses</h3>
            </div>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Jenis Faktur</span>
                <span className="font-medium text-dark">{jenisFaktur}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Perusahaan</span>
                <span className="font-medium text-dark">{perusahaan}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Jumlah File</span>
                <span className="font-medium text-dark">{selectedFiles.length} file</span>
              </div>
              {!isInternal && (
                <>
                  <div className="border-t border-slate-100 pt-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Biaya</span>
                      <span className="font-bold text-dark">{formatRupiah(totalCost)}</span>
                    </div>
                    <div className="flex justify-between text-sm mt-1">
                      <span className="text-slate-500">Saldo saat ini</span>
                      <span className="font-medium text-dark">{formatRupiah(user?.saldoRupiah ?? 0)}</span>
                    </div>
                  </div>
                  <div className="flex justify-between text-sm bg-green-50 rounded-xl px-3 py-2">
                    <span className="text-green-700">Sisa saldo setelah proses</span>
                    <span className="font-bold text-green-700">{formatRupiah((user?.saldoRupiah ?? 0) - totalCost)}</span>
                  </div>
                </>
              )}
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowConfirmDialog(false)} className="flex-1 border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl h-10 text-sm font-medium">
                Batal
              </Button>
              <Button onClick={handleUpload} className="flex-1 bg-brand hover:bg-brand/90 text-white rounded-xl h-10 text-sm font-medium">
                Ya, Proses
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Insufficient Balance Dialog ────────── */}
      {showInsufficientDialog && insufficientInfo && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 animate-fade-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-50 text-red-500 rounded-xl flex items-center justify-center">
                <Wallet className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-dark">Saldo Tidak Cukup</h3>
            </div>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Biaya yang dibutuhkan</span>
                <span className="font-bold text-red-600">{formatRupiah(insufficientInfo.requiredAmount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Saldo saat ini</span>
                <span className="font-medium text-dark">{formatRupiah(insufficientInfo.currentBalance)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Kekurangan</span>
                <span className="font-bold text-red-600">{formatRupiah(insufficientInfo.requiredAmount - insufficientInfo.currentBalance)}</span>
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowInsufficientDialog(false)} className="flex-1 border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl h-10 text-sm font-medium">
                Batal
              </Button>
              <Button
                onClick={() => {
                  setShowInsufficientDialog(false);
                  navigate('topup');
                }}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded-xl h-10 text-sm font-medium">
                <Wallet className="h-4 w-4 mr-2" />
                Top Up Saldo
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
