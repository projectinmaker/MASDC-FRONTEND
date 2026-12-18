'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useAppStore, getTool, formatRupiah, type ToolInfo } from '@/lib/store';
import { useAuthStore } from '@/lib/auth-store';
import { apiPost, apiGet, ApiError } from '@/lib/api';
import { ArrowLeft, Upload, FileText, X, CheckCircle2, AlertCircle, Download, Loader2, AlertTriangle, Wallet, ArrowRight } from 'lucide-react';

// ── Types ────────────────────────────────────────────
interface UploadedFileInfo {
  name: string;
  pages: number;
  isScanned: boolean;
  size: number;
}

interface UploadResult {
  jobId: string;
  toolSlug: string;
  files: UploadedFileInfo[];
  totalPages: number;
  hasScannedFiles: boolean;
  message: string;
}

interface FileBreakdownItem {
  index: number;
  name: string;
  units: number;
  affordable: boolean;
  skipReason?: string;
  cumulativeUnitsAfter: number;
}

interface EstimateResult {
  toolSlug: string;
  toolName: string;
  pricingUnit: string;
  pricePerUnit: number;
  units: number;
  freePagesRemaining: number;
  freeUnitsUsed: number;
  paidUnits: number;
  totalCost: number;
  sufficientBalance: boolean;
  // Partial conversion fields
  fileBreakdown: FileBreakdownItem[];
  affordableFiles: UploadedFileInfo[];
  skippedFiles: UploadedFileInfo[];
  affordableUnits: number;
  skippedUnits: number;
  shortfallCost: number;
  hasSkippedFiles: boolean;
}

interface SubmitResult {
  jobId: string;
  toolSlug: string;
  totalUnits: number;
  totalCost: number;
  costType: string;
  files: Array<{ name: string; pages: number; status: string; errorMessage?: string }>;
  scannedWarnings?: string[];
  message: string;
  isInternal?: boolean;
  hasFailures?: boolean;
  allFailed?: boolean;
  failedFiles?: string[];
  failedCount?: number;
  successCount?: number;
  refundAmount?: number;
}

interface FileStatusEntry {
  name: string;
  status: string;
  resultFile?: string;
  errorMessage?: string;
}

interface JobStatusResult {
  jobId: string;
  toolSlug: string;
  files: FileStatusEntry[];
  completedCount: number;
  failedCount: number;
  processingCount: number;
  allDone: boolean;
}

type ConverterStep = 'upload' | 'review' | 'processing' | 'result';

// ── Helpers ──────────────────────────────────────────
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ── Upload limits from server settings ────────────────
interface UploadLimits {
  maxFileSizeMb: number;
  maxFilesPerBatch: number;
}
const DEFAULT_LIMITS: UploadLimits = { maxFileSizeMb: 50, maxFilesPerBatch: 500 };

// ── Component ────────────────────────────────────────
export default function Converter() {
  const navigate = useAppStore((s) => s.navigate);
  const goBack = useAppStore((s) => s.goBack);
  const toolSlug = useAppStore((s) => s.toolSlug);
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const staticTool = getTool(toolSlug ?? '');
  const toolName = staticTool?.name ?? 'Converter';

  // ── Fetch upload limits from settings ─────────────
  const [uploadLimits, setUploadLimits] = useState<UploadLimits>(DEFAULT_LIMITS);
  useEffect(() => {
    apiGet<UploadLimits>('/api/settings')
      .then((s) => {
        setUploadLimits({
          maxFileSizeMb: s.maxFileSizeMb || DEFAULT_LIMITS.maxFileSizeMb,
          maxFilesPerBatch: s.maxFilesPerBatch || DEFAULT_LIMITS.maxFilesPerBatch
        });
      })
      .catch(() => {
        /* use defaults */
      });
  }, []);

  // ── Verify tool status from API ──────────────────
  const [toolVerified, setToolVerified] = useState<boolean | null>(null);
  const [toolDisabled, setToolDisabled] = useState<string | null>(null);

  useEffect(() => {
    if (!toolSlug) return;
    apiGet<ToolInfo[]>('/api/tools')
      .then((tools) => {
        const t = tools.find((x) => x.slug === toolSlug);
        if (!t || !t.isActive) {
          setToolDisabled(t ? 'Tool sedang dinonaktifkan.' : 'Tool tidak ditemukan.');
        } else if (t.isMaintenance && user?.role !== 'super_admin') {
          setToolDisabled(t.maintenanceMessage || 'Tool sedang dalam pemeliharaan. Silakan coba lagi nanti.');
        } else {
          setToolVerified(true);
        }
      })
      .catch(() => {
        // If API fails, allow using static tool data as fallback
        setToolVerified(true);
      });
  }, [toolSlug]);

  // ── State ───────────────────────────────────────────
  const [step, setStep] = useState<ConverterStep>('upload');
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [estimate, setEstimate] = useState<EstimateResult | null>(null);
  const [submitResult, setSubmitResult] = useState<SubmitResult | null>(null);
  const [jobStatus, setJobStatus] = useState<JobStatusResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [showPartialPopup, setShowPartialPopup] = useState(false);

  // Rename-faktur specific fields
  const [jenisFaktur, setJenisFaktur] = useState('');
  const [perusahaan, setPerusahaan] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isRename = toolSlug === 'rename-faktur';
  const totalFiles = uploadResult?.files.length ?? 0;

  // ── Cleanup polling on unmount ──────────────────────
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // ── Refresh user profile ────────────────────────────
  const refreshProfile = useCallback(async () => {
    try {
      const profile = await apiGet<{
        nama: string;
        email: string;
        phone: string;
        token: string;
        tipeAkun: 'individu' | 'perusahaan';
        saldoRupiah: number;
        createdAt: string;
      }>('/api/user/profile');
      updateProfile({
        nama: profile.nama,
        email: profile.email,
        phone: profile.phone,
        tipeAkun: profile.tipeAkun,
        saldoRupiah: profile.saldoRupiah,
      });
    } catch {
      // Silent fail — profile refresh is best-effort
    }
  }, [updateProfile]);

  // ── File selection handler ──────────────────────────
  const handleFilesSelected = useCallback(
    async (pdfFiles: File[]) => {
      if (!toolSlug || pdfFiles.length === 0) return;

      // Validate rename-faktur fields before upload
      if (isRename && (!jenisFaktur || !perusahaan)) {
        setError('Jenis faktur dan nama perusahaan wajib diisi.');
        return;
      }

      // ── Client-side validation against admin limits ──
      const maxBytes = uploadLimits.maxFileSizeMb * 1024 * 1024;
      const oversized: string[] = [];
      const nonPdf: string[] = [];

      for (const f of pdfFiles) {
        if (!f.name.toLowerCase().endsWith('.pdf')) {
          nonPdf.push(f.name);
        }
        if (f.size > maxBytes) {
          oversized.push(`${f.name} (${(f.size / (1024 * 1024)).toFixed(1)}MB)`);
        }
      }

      if (nonPdf.length > 0) {
        setError(`Hanya file PDF yang diperbolehkan. File tidak valid: ${nonPdf.slice(0, 3).join(', ')}${nonPdf.length > 3 ? ` dan ${nonPdf.length - 3} lainnya` : ''}`);
        return;
      }

      if (oversized.length > 0) {
        setError(`${oversized.length > 1 ? 'Beberapa file melebihi' : 'File melebihi'} batas ukuran ${uploadLimits.maxFileSizeMb}MB: ${oversized.slice(0, 3).join(', ')}${oversized.length > 3 ? ` dan ${oversized.length - 3} lainnya` : ''}`);
        return;
      }

      if (pdfFiles.length > uploadLimits.maxFilesPerBatch) {
        setError(`Jumlah file melebihi batas. Maksimal ${uploadLimits.maxFilesPerBatch} file per batch, Anda memilih ${pdfFiles.length} file.`);
        return;
      }

      setError(null);
      setUploading(true);

      try {
        const formData = new FormData();
        formData.append('toolSlug', toolSlug);
        pdfFiles.forEach((f) => formData.append('files', f));

        const result = await apiPost<UploadResult>('/api/convert/upload', formData);
        setUploadResult(result);

        // Now fetch estimate with per-file breakdown
        try {
          const est = await apiPost<EstimateResult>('/api/convert/estimate', {
            toolSlug,
            files: result.files.map((f) => ({ name: f.name, pages: f.pages }))
          });
          setEstimate(est);
        } catch (estErr) {
          // Non-blocking — still show review
          console.error('Estimate error:', estErr);
        }

        setStep('review');
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Gagal mengupload file. Silakan coba lagi.');
        }
      } finally {
        setUploading(false);
      }
    },
    [toolSlug, isRename, jenisFaktur, perusahaan, uploadLimits]
  );

  // ── File input change ───────────────────────────────
  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []).filter((f) => f.name.toLowerCase().endsWith('.pdf'));
    if (selected.length > 0) handleFilesSelected(selected);
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ── Drag & drop ────────────────────────────────────
  const [isDragOver, setIsDragOver] = useState(false);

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
    const dropped = Array.from(e.dataTransfer.files).filter((f) => f.name.toLowerCase().endsWith('.pdf'));
    if (dropped.length > 0) handleFilesSelected(dropped);
  };

  // ── Remove file from list ───────────────────────────
  const removeFile = (idx: number) => {
    if (!uploadResult) return;
    if (uploadResult.files.length <= 1) {
      setUploadResult(null);
      setEstimate(null);
      setError(null);
      setStep('upload');
      return;
    }
    const newFiles = uploadResult.files.filter((_, i) => i !== idx);
    setUploadResult({
      ...uploadResult,
      files: newFiles,
      totalPages: newFiles.reduce((s, f) => s + f.pages, 0),
      hasScannedFiles: newFiles.some((f) => f.isScanned)
    });
  };

  // ── Process (submit + poll) ─────────────────────────
  const handleProcess = async (partialMode = false) => {
    if (!uploadResult || !toolSlug || !estimate) return;

    // Validate rename-faktur fields
    if (isRename && (!jenisFaktur || !perusahaan)) {
      setError('Jenis faktur dan nama perusahaan wajib diisi.');
      return;
    }

    setLoading(true);
    setError(null);
    setStep('processing');

    // In partial mode, only send affordable files
    const filesToProcess = partialMode && estimate.hasSkippedFiles ? uploadResult.files.filter((f) => estimate.affordableFiles.some((af) => af.name === f.name)) : uploadResult.files;

    if (filesToProcess.length === 0) {
      setError('Tidak ada file yang dapat diproses.');
      setStep('review');
      setLoading(false);
      return;
    }

    try {
      const result = await apiPost<SubmitResult>('/api/convert/submit', {
        toolSlug,
        jobId: uploadResult.jobId,
        useUploadedFiles: true,
        files: filesToProcess.map((f) => ({ name: f.name, pages: f.pages, isScanned: f.isScanned })),
        ...(isRename ? { converterOptions: { jenis_faktur: jenisFaktur, perusahaan } } : {})
      });
      setSubmitResult(result);

      // Store whether this was a partial convert
      if (partialMode && estimate.hasSkippedFiles) {
        setShowPartialPopup(true);
      }

      // ── Handle immediate failure response (allDone from mock) ──
      // When backend processes synchronously, check if there are failures
      const status = await apiGet<JobStatusResult>(`/api/convert/${uploadResult.jobId}/status`);

      // Map submit result failures into jobStatus for consistent display
      const mergedFiles = status.files.map((sf) => {
        const submitFile = result.files.find((rf) => rf.name === sf.name);
        if (submitFile && submitFile.status === 'failed') {
          return { ...sf, status: 'failed' as const, errorMessage: submitFile.errorMessage || 'Gagal mengkonversi' };
        }
        return sf;
      });

      const mergedStatus: JobStatusResult = {
        ...status,
        files: mergedFiles,
        failedCount: Math.max(status.failedCount, result.failedCount || 0),
        completedCount: Math.max(status.completedCount, result.successCount || 0),
      };

      setJobStatus(mergedStatus);

      if (mergedStatus.allDone) {
        setStep('result');
        refreshProfile();
      } else {
        // Poll every 2 seconds
        pollRef.current = setInterval(async () => {
          try {
            const s = await apiGet<JobStatusResult>(`/api/convert/${uploadResult.jobId}/status`);
            setJobStatus(s);
            if (s.allDone) {
              if (pollRef.current) clearInterval(pollRef.current);
              pollRef.current = null;
              setStep('result');
              refreshProfile();
            }
          } catch {
            // Keep polling
          }
        }, 2000);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Gagal memproses konversi. Silakan coba lagi.');
      }
      setStep('review');
    } finally {
      setLoading(false);
    }
  };

  // ── Download file ───────────────────────────────────
  const handleDownload = async (resultFileName: string) => {
    if (!submitResult) return;
    const token = useAuthStore.getState().token;
    if (!token) return;

    setDownloadingFile(resultFileName);
    try {
      const bp = process.env.NEXT_PUBLIC_BASE_PATH || '';
      const downloadUrl = `${bp}/api/convert/${submitResult.jobId}/download?file=${encodeURIComponent(resultFileName)}`;
      const res = await fetch(downloadUrl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Download gagal');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = resultFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError('Gagal mengunduh file.');
    } finally {
      setDownloadingFile(null);
    }
  };

  // ── Reset ───────────────────────────────────────────
  const handleReset = () => {
    setStep('upload');
    setUploadResult(null);
    setEstimate(null);
    setSubmitResult(null);
    setJobStatus(null);
    setError(null);
    setLoading(false);
    setUploading(false);
    setDownloadingFile(null);
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  // ── Progress calculation for processing step ────────
  const processingProgress = jobStatus && totalFiles > 0 ? ((jobStatus.completedCount + jobStatus.failedCount) / totalFiles) * 100 : 0;

  // ── Guard: tool not found or disabled ─────────────
  if (toolDisabled) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-amber-300 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-dark mb-2">{toolName}</h2>
          <p className="text-sm text-slate-500 mb-4 max-w-sm mx-auto">{toolDisabled}</p>
          <Button variant="outline" onClick={goBack} className="rounded-xl">
            <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
          </Button>
        </div>
      </div>
    );
  }

  if (!staticTool || toolVerified === null) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 text-slate-400 animate-spin" />
          <p className="text-sm text-slate-500">Memuat tool...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hidden file input */}
      <input ref={fileInputRef} type="file" accept=".pdf" multiple className="hidden" onChange={onFileInputChange} />

      {/* Topbar */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <button onClick={goBack} className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
                <ArrowLeft className="h-5 w-5 text-slate-600" />
              </button>
              <div>
                <h1 className="text-sm font-bold text-dark">{toolName}</h1>
                <p className="text-xs text-slate-400">Converter Tool</p>
              </div>
            </div>
            {!user?.isInternal && (
              <Badge variant="secondary" className="text-xs">
                Saldo: {formatRupiah(user?.saldoRupiah ?? 0)}
              </Badge>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-8">
          {['Upload', 'Review', 'Proses', 'Hasil'].map((label, i) => {
            const stepKeys: ConverterStep[] = ['upload', 'review', 'processing', 'result'];
            const currentIdx = stepKeys.indexOf(step);
            const isActive = i === currentIdx;
            const isDone = i < currentIdx;
            return (
              <div key={label} className="flex items-center gap-2 flex-1">
                <div className="flex items-center gap-2">
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${isDone ? 'bg-green-500 text-white' : isActive ? 'bg-brand text-white' : 'bg-slate-200 text-slate-400'}`}>{isDone ? <CheckCircle2 className="h-4 w-4" /> : i + 1}</span>
                  <span className={`text-xs font-medium hidden sm:block ${isActive ? 'text-dark' : 'text-slate-400'}`}>{label}</span>
                </div>
                {i < 3 && <div className={`flex-1 h-0.5 rounded-full transition-all ${i < currentIdx ? 'bg-green-500' : 'bg-slate-200'}`} />}
              </div>
            );
          })}
        </div>

        {/* Error banner */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-red-700 font-medium">Terjadi kesalahan</p>
              <p className="text-sm text-red-600 mt-0.5">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* ─── Step 1: Upload ──────────────────────── */}
        {step === 'upload' && (
          <div className="animate-fade-up">
            <h2 className="text-lg font-bold text-dark mb-1">Upload file PDF {toolName}</h2>
            <p className="text-sm text-slate-500 mb-4">{isRename ? 'Upload faktur pajak PDF yang akan di-rename sesuai nomor faktur & tanggal.' : 'Mendukung PDF native/digital (bukan hasil scan).'}</p>

            {/* Rename-faktur: extra form fields */}
            {isRename && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-dark mb-1.5">
                      Jenis Faktur <span className="text-red-500">*</span>
                    </label>
                    <select value={jenisFaktur} onChange={(e) => setJenisFaktur(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-dark focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand">
                      <option value="">Pilih jenis faktur</option>
                      <option value="011">011 - Faktur Pajak (PKP)</option>
                      <option value="030">030 - Faktur Pajak (PPN)</option>
                      <option value="040">040 - Faktur Pajak (PPnBM)</option>
                      <option value="031">031 - Faktur Pajak (PPN Media)</option>
                      <option value="070">070 - Faktur Pajak (ekspor)</option>
                      <option value="081">081 - Faktur Pajak (PPN PMSE)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-dark mb-1.5">
                      Nama Perusahaan <span className="text-red-500">*</span>
                    </label>
                    <input type="text" value={perusahaan} onChange={(e) => setPerusahaan(e.target.value)} placeholder="Contoh: PTMASSAAS" className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-dark placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand" />
                  </div>
                </div>
                <p className="text-xs text-slate-400">File akan di-rename menjadi format: TANGGAL-JENISFAKTUR-NOFAKTUR_PERUSAHAAN.pdf</p>
              </div>
            )}

            <div className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-colors bg-white ${isDragOver ? 'border-brand bg-brand-50' : 'border-slate-300 hover:border-brand'} ${uploading ? 'pointer-events-none opacity-60' : ''}`} onClick={() => fileInputRef.current?.click()} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
              {uploading ? (
                <>
                  <Loader2 className="h-12 w-12 text-brand mx-auto mb-4 animate-spin" />
                  <p className="text-sm font-medium text-slate-600 mb-1">Mengupload & menganalisis PDF...</p>
                  <p className="text-xs text-slate-400">Mohon tunggu sebentar</p>
                </>
              ) : (
                <>
                  <Upload className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-sm font-medium text-slate-600 mb-1">Klik untuk upload atau drag & drop</p>
                  {/*<p className="text-xs text-slate-400">Format: PDF &bull; Maks {uploadLimits.maxFileSizeMb}MB per file &bull; Maks {uploadLimits.maxFilesPerBatch} file per batch</p>*/}
                  <p className="text-xs text-slate-400">Format: PDF</p>
                </>
              )}
            </div>

            <p className="text-center text-xs text-slate-400 mt-4">Dengan mengupload, Anda menyetujui bahwa file adalah dokumen digital asli.</p>
          </div>
        )}

        {/* ─── Step 2: Review ──────────────────────── */}
        {step === 'review' && uploadResult && (
          <div className="animate-fade-up">
            <h2 className="text-lg font-bold text-dark mb-1">Review & Konfirmasi</h2>
            <p className="text-sm text-slate-500 mb-6">Periksa file yang akan diconvert dan estimasi biaya.</p>

            {/* Scan warning */}
            {uploadResult.hasScannedFiles && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-amber-700 font-medium">Peringatan: File Hasil Scan</p>
                  <p className="text-sm text-amber-600 mt-0.5">Beberapa file terdeteksi hasil scan. Hasil konversi mungkin tidak akurat. Disarankan menggunakan PDF digital/native.</p>
                </div>
              </div>
            )}

            {/* Rename-faktur: summary of options */}
            {isRename && (
              <div className="bg-brand-50 border border-brand-200 rounded-xl p-3 mb-4 flex items-center gap-3">
                <FileText className="h-5 w-5 text-brand shrink-0" />
                <div className="text-sm">
                  <span className="text-slate-500">Jenis:</span> <span className="font-medium text-dark">{jenisFaktur}</span>
                  <span className="text-slate-300 mx-2">•</span>
                  <span className="text-slate-500">Perusahaan:</span> <span className="font-medium text-dark">{perusahaan}</span>
                </div>
              </div>
            )}

            {/* Quota summary bar */}
            {estimate && !user?.isInternal && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <Wallet className="h-4.5 w-4.5 text-brand" />
                  <span className="text-sm font-semibold text-dark">Kuota Konversi</span>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <p className="text-lg font-bold text-dark">
                      {estimate.units} {estimate.pricingUnit === 'file' ? 'file' : 'hal'}
                    </p>
                    <p className="text-xs text-slate-400">Dibutuhkan</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-green-600">
                      {Math.floor((user?.saldoRupiah ?? 0) / (estimate.pricePerUnit || 1000))} {estimate.pricingUnit === 'file' ? 'file' : 'hal'}
                    </p>
                    <p className="text-xs text-slate-400">Tersedia</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-brand">{estimate.totalCost === 0 ? 'Gratis' : formatRupiah(estimate.totalCost)}</p>
                    <p className="text-xs text-slate-400">{estimate.hasSkippedFiles ? `Biaya ${estimate.affordableUnits} ${estimate.pricingUnit === 'file' ? 'file' : 'hal'}` : 'Total biaya'}</p>
                  </div>
                </div>
              </div>
            )}

            {/* File list with per-file status */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-6 space-y-2 max-h-96 overflow-y-auto">
              {uploadResult.files.map((f, i) => {
                const breakdown = estimate?.fileBreakdown?.[i];
                const isSkipped = breakdown && !breakdown.affordable;
                return (
                  <div key={i} className={`flex items-center justify-between py-2.5 px-3 rounded-xl ${isSkipped ? 'bg-red-50 border border-red-100' : 'bg-slate-50'}`}>
                    <div className="flex items-center gap-3 min-w-0">
                      {f.isScanned ? <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" /> : isSkipped ? <X className="h-5 w-5 text-red-300 shrink-0" /> : <FileText className="h-5 w-5 text-red-400 shrink-0" />}
                      <div className="min-w-0">
                        <p className={`text-sm font-medium truncate ${isSkipped ? 'text-slate-400 line-through' : 'text-dark'}`}>{f.name}</p>
                        <p className="text-xs text-slate-400">
                          {isRename ? '1 file' : `${f.pages} halaman`} • {formatFileSize(f.size)}
                          {f.isScanned && ' • Scan'}
                          {isSkipped && ` • ${breakdown?.skipReason || 'Kuota tidak cukup'}`}
                        </p>
                      </div>
                    </div>
                    {estimate?.hasSkippedFiles && (
                      <Badge variant="secondary" className={`text-[10px] px-2 py-0.5 rounded-full font-medium shrink-0 ${isSkipped ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'}`}>
                        {isSkipped ? 'Skip' : '✓'}
                      </Badge>
                    )}
                    <button onClick={() => removeFile(i)} className="p-1 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors shrink-0">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Cost breakdown */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-6">
              <h3 className="font-semibold text-dark text-sm mb-4">Estimasi Biaya</h3>

              {estimate ? (
                estimate.pricingUnit === 'file' ? (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>
                        {estimate.affordableUnits} file × {formatRupiah(estimate.pricePerUnit)}
                      </span>
                      <span>{formatRupiah(estimate.affordableUnits * estimate.pricePerUnit)}</span>
                    </div>
                    {estimate.totalCost > 0 && (
                      <div className="border-t border-slate-100 pt-2 flex justify-between font-bold text-dark">
                        <span>Total biaya</span>
                        <span className="text-brand">{formatRupiah(estimate.totalCost)}</span>
                      </div>
                    )}
                    {estimate.totalCost === 0 && (
                      <div className="border-t border-slate-100 pt-2 flex justify-between font-bold text-green-600">
                        <span>Total biaya</span>
                        <span>Gratis</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>{estimate.paidUnits} halaman dari saldo</span>
                      <span>{formatRupiah(estimate.totalCost)}</span>
                    </div>
                    <div className="border-t border-slate-100 pt-2 flex justify-between font-bold text-dark">
                      <span>Total biaya</span>
                      <span className={estimate.totalCost === 0 ? 'text-green-600' : 'text-brand'}>{estimate.totalCost === 0 ? 'Gratis' : formatRupiah(estimate.totalCost)}</span>
                    </div>
                  </div>
                )
              ) : (
                <p className="text-sm text-slate-400">Tidak dapat memuat estimasi biaya.</p>
              )}

              {estimate && !estimate.hasSkippedFiles && <p className="text-xs text-slate-400 mt-3">Saldo setelah convert: {formatRupiah(Math.max(0, (user?.saldoRupiah ?? 0) - estimate.totalCost))}</p>}
            </div>

            {/* Insufficient balance — 2 options */}
            {estimate && estimate.hasSkippedFiles && !user?.isInternal && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-amber-800 font-medium">Kuota Tidak Cukup untuk Semua File</p>
                    <p className="text-sm text-amber-700 mt-1">
                      {estimate.skippedFiles.length} file ({estimate.skippedUnits} {estimate.pricingUnit === 'file' ? 'file' : 'halaman'}) tidak dapat dikonversi.
                      {estimate.shortfallCost > 0 && (
                        <>
                          {' '}
                          Kekurangan: <strong>{formatRupiah(estimate.shortfallCost)}</strong>.
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="rounded-xl"
                onClick={() => {
                  setStep('upload');
                  setUploadResult(null);
                  setEstimate(null);
                  setError(null);
                }}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
              </Button>

              {/* All files affordable — single button */}
              {estimate && estimate.sufficientBalance && (
                <Button className="flex-1 bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold" onClick={() => handleProcess(false)} disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                  Proses Convert ({uploadResult.files.length} file)
                </Button>
              )}

              {/* Some files skipped — 2 buttons */}
              {estimate && estimate.hasSkippedFiles && !user?.isInternal && (
                <>
                  <Button className="flex-1 bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold" onClick={() => handleProcess(true)} disabled={loading || estimate.affordableFiles.length === 0}>
                    {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                    Konversi Sebagian ({estimate.affordableFiles.length} file)
                  </Button>
                  <Button variant="outline" className="bg-green-50 border-green-200 text-green-700 hover:bg-green-100 rounded-xl font-semibold whitespace-nowrap" onClick={() => navigate('topup')}>
                    <Wallet className="h-4 w-4 mr-1.5" />
                    Top Up Dulu
                  </Button>
                </>
              )}
            </div>
          </div>
        )}

        {/* ─── Step 3: Processing ──────────────────── */}
        {step === 'processing' && (
          <div className="animate-fade-up text-center py-12">
            <div className="mb-8">
              <Loader2 className="h-16 w-16 text-brand mx-auto animate-spin" />
            </div>
            <h2 className="text-lg font-bold text-dark mb-2">Sedang Memproses...</h2>
            <p className="text-sm text-slate-500 mb-6">{jobStatus ? `${jobStatus.completedCount + jobStatus.failedCount}/${totalFiles} file selesai diproses` : 'Mengirim file untuk diproses...'}</p>
            <div className="max-w-sm mx-auto">
              <Progress value={processingProgress} className="h-2.5 [&>div]:bg-brand" />
              <p className="text-xs text-slate-400 mt-2">{Math.round(processingProgress)}%</p>
            </div>
          </div>
        )}

        {/* ─── Step 4: Result ──────────────────────── */}
        {step === 'result' && jobStatus && (
          <div className="animate-fade-up">
            {jobStatus.failedCount === 0 ? (
              <>
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="h-8 w-8 text-green-600" />
                  </div>
                  <h2 className="text-lg font-bold text-dark mb-1">{isRename ? 'Rename Berhasil!' : 'Convert Berhasil!'}</h2>
                  <p className="text-sm text-slate-500">{isRename ? `${jobStatus.completedCount} file berhasil di-rename. Download ZIP hasil di bawah.` : `${jobStatus.completedCount} file berhasil dikonversi. Download hasil di bawah.`}</p>
                </div>

                {/* Scanned warnings */}
                {submitResult?.scannedWarnings && submitResult.scannedWarnings.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="text-sm text-amber-700 font-medium">Peringatan Scan</p>
                        {submitResult.scannedWarnings.map((w, i) => (
                          <p key={i} className="text-xs text-amber-600">
                            {w}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Rename-faktur: single ZIP download */}
                {isRename && jobStatus.files[0]?.resultFile ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 text-center">
                    <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                      <Download className="h-7 w-7 text-green-600" />
                    </div>
                    <p className="text-sm font-medium text-dark mb-1">{jobStatus.files[0].resultFile.split('/').pop()}</p>
                    <p className="text-xs text-slate-400 mb-4">{jobStatus.completedCount} file PDF yang sudah di-rename</p>
                    <Button className="bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold" size="lg" onClick={() => handleDownload(jobStatus.files[0].resultFile!.split('/').pop()!)} disabled={downloadingFile !== null}>
                      {downloadingFile ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                      Download ZIP
                    </Button>
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 mb-6 max-h-96 overflow-y-auto">
                    {jobStatus.files.map((f, i) => (
                      <div key={i} className={`flex items-center justify-between py-2 px-3 rounded-xl ${f.status === 'success' ? 'bg-green-50' : 'bg-red-50'}`}>
                        <div className="flex items-center gap-3 min-w-0">
                          {f.status === 'success' ? <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" /> : <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-dark truncate">{f.resultFile ? f.resultFile.split('/').pop() : f.name}</p>
                            <p className="text-xs text-slate-400">{f.status === 'success' ? 'Berhasil' : f.errorMessage || 'Gagal'}</p>
                          </div>
                        </div>
                        {f.status === 'success' && f.resultFile && (
                          <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs" onClick={() => handleDownload(f.resultFile!.split('/').pop()!)} disabled={downloadingFile === f.resultFile!.split('/').pop()}>
                            {downloadingFile === f.resultFile!.split('/').pop() ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Download className="h-3.5 w-3.5 mr-1" />}
                            Download
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="h-8 w-8 text-red-500" />
                  </div>
                  <h2 className="text-lg font-bold text-dark mb-1">Convert Gagal</h2>
                  <p className="text-sm text-slate-500 mb-2">{jobStatus.failedCount} file gagal dikonversi.</p>
                </div>

                {/* Show all files with status */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 mb-6 max-h-96 overflow-y-auto">
                  {jobStatus.files.map((f, i) => (
                    <div key={i} className={`flex items-center justify-between py-2 px-3 rounded-xl ${f.status === 'success' ? 'bg-green-50' : 'bg-red-50'}`}>
                      <div className="flex items-center gap-3 min-w-0">
                        {f.status === 'success' ? <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" /> : <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-dark truncate">{f.name}</p>
                          <p className="text-xs text-slate-400">{f.status === 'success' ? 'Berhasil' : f.errorMessage || 'Gagal'}</p>
                        </div>
                      </div>
                      {f.status === 'success' && f.resultFile && (
                        <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs" onClick={() => handleDownload(f.resultFile!.split('/').pop()!)} disabled={downloadingFile === f.resultFile!.split('/').pop()}>
                          {downloadingFile === f.resultFile!.split('/').pop() ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Download className="h-3.5 w-3.5 mr-1" />}
                          Download
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 text-center">
                  <p className="text-sm text-amber-700">
                    {submitResult?.isInternal
                      ? <><strong>Convert gagal.</strong> Silakan coba upload ulang dengan file PDF digital asli.</>
                      : <><strong>Saldo untuk file yang gagal dikembalikan otomatis ({submitResult?.refundAmount ? `Rp${submitResult.refundAmount.toLocaleString('id-ID')}` : ''}).</strong> Silakan coba upload ulang dengan file PDF digital asli.</>
                    }
                  </p>
                </div>
              </>
            )}

            <div className="flex gap-3">
              <Button variant="outline" className="rounded-xl" onClick={goBack}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Kembali ke Dashboard
              </Button>
              <Button className="flex-1 bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold" onClick={handleReset}>
                Convert Lagi
              </Button>
            </div>

            {/* Partial convert popup */}
            {showPartialPopup && estimate && estimate.hasSkippedFiles && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowPartialPopup(false)}>
                <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
                  <div className="text-center mb-5">
                    <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <AlertTriangle className="h-7 w-7 text-amber-600" />
                    </div>
                    <h3 className="text-lg font-bold text-dark">Konversi Sebagian</h3>
                  </div>

                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-3">
                    <p className="text-sm font-semibold text-green-800">✅ {jobStatus?.completedCount ?? 0} file berhasil dikonversi</p>
                  </div>

                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-5">
                    <p className="text-sm font-semibold text-red-800 mb-2">⚠️ {estimate.skippedFiles.length} file belum dikonversi</p>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {estimate.skippedFiles.map((f, i) => {
                        const bd = estimate.fileBreakdown.find((b) => b.name === f.name);
                        return (
                          <p key={i} className="text-xs text-red-700">
                            • {f.name} — {bd?.skipReason || 'Kuota tidak cukup'}
                          </p>
                        );
                      })}
                    </div>
                    {estimate.shortfallCost > 0 && (
                      <p className="text-sm text-red-800 font-medium mt-3">
                        Top up <strong>{formatRupiah(estimate.shortfallCost)}</strong> untuk konversi {estimate.skippedFiles.length} file tersisa.
                      </p>
                    )}
                  </div>

                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setShowPartialPopup(false)}>
                      Tutup
                    </Button>
                    <Button
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold"
                      onClick={() => {
                        setShowPartialPopup(false);
                        navigate('topup');
                      }}>
                      <Wallet className="h-4 w-4 mr-1.5" />
                      Top Up Sekarang
                      <ArrowRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
