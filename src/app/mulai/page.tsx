'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Turnstile from '@/components/mas/turnstile';
import MetaPixel from '@/components/mas/meta-pixel';

/* ═══════════════════════════════════════════════════════════════
   FAQ DATA
   ═══════════════════════════════════════════════════════════════ */
const faqItems = [
  {
    q: 'Apa itu MAS Digital Converter?',
    a: 'MAS Digital Converter adalah layanan SaaS berbasis web yang mengubah file PDF (rekening koran bank, faktur pajak, bukti potong) menjadi file Excel yang rapi dan akurat secara otomatis dalam hitungan detik.'
  },
  {
    q: 'Bagaimana cara kerjanya?',
    a: 'Cukup upload file PDF Anda, klik tombol Convert, dan download hasilnya dalam format Excel. Tidak perlu instalasi software apapun — semuanya berjalan langsung di browser Anda.'
  },
  {
    q: 'Berapa biaya konversinya?',
    a: 'Biaya konversi adalah Rp1.000 per halaman PDF. Sistem kami menggunakan saldo deposit (top-up). Anda bisa top-up saldo sesuai kebutuhan tanpa biaya langganan bulanan.'
  },
  {
    q: 'Apakah ada bonus untuk pengguna baru?',
    a: 'Ya! Setiap pengguna baru mendapat bonus saldo Rp10.000 yang bisa langsung digunakan untuk konversi. Cukup untuk mengkonversi sekitar 10 halaman PDF secara gratis.'
  },
  {
    q: 'Apakah data saya aman?',
    a: 'Keamanan data adalah prioritas utama kami. File PDF Anda diproses secara otomatis dan langsung dihapus setelah proses konversi selesai. Kami tidak menyimpan atau mengakses konten dokumen Anda.'
  },
  {
    q: 'Jenis PDF apa saja yang didukung?',
    a: 'Saat ini kami mendukung Rekening Koran dari berbagai bank (BCA, BNI, BRI, Mandiri, dll), Faktur Pajak (e-Faktur), dan Bukti Potong Pajak. Dokumen lainnya akan segera tersedia.'
  },
  {
    q: 'Apakah perlu menginstall software?',
    a: 'Tidak perlu! MAS Digital Converter berbasis web sepenuhnya. Cukup buka di browser (Chrome, Firefox, Edge, Safari) dan langsung bisa digunakan di komputer maupun HP.'
  },
  {
    q: 'Berapa lama proses konversi?',
    a: 'Proses konversi sangat cepat, biasanya hanya membutuhkan waktu 5-15 detik per halaman. Untuk dokumen dengan banyak halaman, total waktu masih di bawah 1 menit.'
  },
  {
    q: 'Bagaimana jika hasil konversi tidak akurat?',
    a: 'Kami memiliki akurasi 98% berdasarkan data pengguna. Jika ada ketidaksesuaian, Anda bisa menghubungi tim support kami dan kami akan membantu menyelesaikannya.'
  },
  {
    q: 'Apakah ada batasan jumlah file yang bisa dikonversi?',
    a: 'Tidak ada batasan jumlah file. Anda bisa mengkonversi sebanyak yang Anda butuhkan selama saldo mencukupi. Sistem top-up memungkinkan Anda menambah saldo kapan saja.'
  }
];

/* ═══════════════════════════════════════════════════════════════
   TESTIMONIAL DATA
   ═══════════════════════════════════════════════════════════════ */
const testimonials = [
  {
    name: 'Caca',
    role: 'Staff Akuntansi',
    company: 'PT Maju Bersama',
    quote: 'Dulunya saya menghabiskan 3 jam untuk input data rekening koran. Sekarang cukup 2 menit! Hasilnya sangat akurat dan rapi.',
    color: 'from-red-400 to-rose-500',
    initials: 'CA'
  },
  {
    name: 'Dwiki Febrianto Panjaitan',
    role: 'Konsultan Pajak',
    company: 'Panjaitan & Rekan',
    quote: 'Tool ini sangat membantu saya menangani klien banyak. Konversi faktur pajak jadi instan. Klien puas, saya hemat waktu.',
    color: 'from-blue-400 to-indigo-500',
    initials: 'DF'
  },
  {
    name: 'Irin',
    role: 'Finance Manager',
    company: 'CV Sejahtera',
    quote: 'Akurasi konversinya mencapai 99%. Format tabel dan rumus Excel-nya terjaga sempurna. Sangat recommended!',
    color: 'from-emerald-400 to-green-500',
    initials: 'IN'
  },
  {
    name: 'Saepudin',
    role: 'Auditor',
    company: 'KAP Saepudin & Partner',
    quote: 'Sebagai auditor, saya sering handle ratusan halaman rekening koran. Tool ini menyelamatkan saya dari pekerjaan manual yang melelahkan.',
    color: 'from-amber-400 to-orange-500',
    initials: 'SN'
  },
  {
    name: 'Umi',
    role: 'Staff Pajak',
    company: 'PT Global Teknologi',
    quote: 'Bukti potong pajak yang dulunya harus saya ketik satu-satu, sekarang langsung jadi Excel. Kerja jadi lebih enak!',
    color: 'from-purple-400 to-violet-500',
    initials: 'UI'
  },
  {
    name: 'Beben',
    role: 'Owner UMKM',
    company: 'Toko Makmur Jaya',
    quote: 'Saya bukan orang IT tapi tool ini gampang banget dipakai. Upload PDF, klik convert, langsung download Excel. Semudah itu!',
    color: 'from-pink-400 to-rose-500',
    initials: 'BN'
  }
];

/* ═══════════════════════════════════════════════════════════════
   BIDANG USAHA OPTIONS
   ═══════════════════════════════════════════════════════════════ */
const bidangUsahaOptions = ['Jasa Akuntansi & Pajak', 'Manufaktur & Produksi', 'Perdagangan / Retail / Distributor', 'Lainnya'];

/* ═══════════════════════════════════════════════════════════════
   REGISTRATION FORM COMPONENT (reusable)
   ═══════════════════════════════════════════════════════════════ */
interface RegistrationFormProps {
  onSuccess?: () => void;
  variant?: 'inline' | 'modal';
}

function RegistrationForm({ onSuccess, variant = 'inline' }: RegistrationFormProps) {
  const [nama, setNama] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [tipeAkun, setTipeAkun] = useState<string>('');
  const [namaPerusahaan, setNamaPerusahaan] = useState('');
  const [bidangUsaha, setBidangUsaha] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [successData, setSuccessData] = useState<{
    message: string;
    email: string;
    token: string;
    tipeAkun: string;
    bonusSaldo: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
  const isPerusahaan = tipeAkun === 'perusahaan';

  const handleCaptchaVerify = useCallback((tkn: string) => setCaptchaToken(tkn), []);
  const handleCaptchaError = useCallback(() => setCaptchaToken(''), []);
  const handleCaptchaExpire = useCallback(() => setCaptchaToken(''), []);

  const handleCopy = async () => {
    if (!successData) return;
    try {
      await navigator.clipboard.writeText(successData.token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = successData.token;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleLogin = () => {
    if (!successData) return;
    sessionStorage.setItem('mas_prefill_token', successData.token);
    window.location.href = 'https://tools.masconsulting.co.id/login';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) return;
    setError('');
    setLoading(true);

    if (!captchaToken && turnstileSiteKey) {
      setError('Harap selesaikan verifikasi captcha terlebih dahulu.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/register-ad', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: nama.trim(),
          whatsapp: whatsapp.trim(),
          email: email.trim(),
          tipeAkun,
          namaPerusahaan: isPerusahaan ? namaPerusahaan.trim() : undefined,
          bidangUsaha: isPerusahaan ? bidangUsaha.trim() : undefined,
          captchaToken: captchaToken || undefined
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || data.message || 'Terjadi kesalahan. Silakan coba lagi.');
        return;
      }

      setSuccessData(data.data);
      onSuccess?.();
    } catch {
      setError('Terjadi kesalahan jaringan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  // ── Success Step ──
  if (successData) {
    return (
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-8">
        {/* Step bar - completed */}
        <div className="flex items-center gap-2 mb-6">
          <div className="flex items-center gap-1.5">
            <span className="w-6 h-6 bg-green-500 text-white text-xs font-bold rounded-full flex items-center justify-center">✓</span>
            <span className="text-sm font-semibold text-green-700">Data Diri</span>
          </div>
          <div className="flex-1 border-t border-dashed border-green-300" />
          <div className="flex items-center gap-1.5">
            <span className="w-6 h-6 bg-green-500 text-white text-xs font-bold rounded-full flex items-center justify-center">2</span>
            <span className="text-sm font-semibold text-green-700">Selesai</span>
          </div>
        </div>

        {/* Success icon */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="h-9 w-9 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-xl font-extrabold text-dark mb-1">Pendaftaran Berhasil!</h3>
          <p className="text-sm text-slate-500">
            Akun Anda sudah aktif. Token juga dikirim ke <strong className="text-slate-700">{successData.email}</strong>.
          </p>
        </div>

        {/* Token display */}
        <div className="border-2 border-dashed border-brand rounded-xl p-4 mb-4 bg-brand-50">
          <p className="text-xs font-medium text-slate-500 mb-2">Token Akses Anda</p>
          <div className="flex items-center gap-3">
            <code className="flex-1 text-lg font-mono font-bold text-dark tracking-wider bg-white border border-slate-200 rounded-lg px-4 py-2.5">{successData.token}</code>
            <Button type="button" variant="outline" size="icon" onClick={handleCopy} className="h-11 w-11 shrink-0 rounded-xl border-slate-200 hover:bg-slate-100">
              {copied ? (
                <svg className="h-4 w-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              )}
            </Button>
          </div>
          <p className="text-xs text-slate-400 mt-2">{copied ? 'Tersalin!' : 'Klik tombol salin atau catat token ini'}</p>
        </div>

        {/* Bonus info */}
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <svg className="h-5 w-5 text-green-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-green-800 mb-1">Bonus Saldo Rp{successData.bonusSaldo?.toLocaleString('id-ID') || '10.000'}</p>
              <p className="text-xs text-green-700 leading-relaxed">Anda mendapat bonus saldo untuk memulai konversi secara gratis.</p>
            </div>
          </div>
        </div>

        {/* Action button */}
        <Button type="button" onClick={handleLogin} className="w-full bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold h-11 text-base">
          Mulai Convert
          <svg className="ml-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </Button>
      </div>
    );
  }

  // ── Form Step ──
  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-8">
      {/* Step bar */}
      <div className="flex items-center gap-2 mb-6">
        <div className="flex items-center gap-1.5">
          <span className="w-6 h-6 bg-brand text-white text-xs font-bold rounded-full flex items-center justify-center">1</span>
          <span className="text-sm font-semibold text-dark">Data Diri</span>
        </div>
        <div className="flex-1 border-t border-dashed border-slate-300" />
        <div className="flex items-center gap-1.5">
          <span className="w-6 h-6 bg-slate-200 text-slate-400 text-xs font-bold rounded-full flex items-center justify-center">2</span>
          <span className="text-sm text-slate-400">Selesai</span>
        </div>
      </div>

      <h3 className="text-xl font-extrabold text-dark mb-1">Form Pendaftaran</h3>
      <p className="text-sm text-slate-500 mb-6">
        Isi data untuk memulai. Anda mendapat <strong className="text-brand">bonus saldo Rp10.000</strong>.
      </p>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl p-3.5 mb-4">
          <svg className="h-4 w-4 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Nama */}
        <div>
          <Label className="text-sm font-medium mb-1.5 block">
            Nama Lengkap <span className="text-brand">*</span>
          </Label>
          <Input required value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Masukkan nama lengkap" className="rounded-xl h-11" />
        </div>

        {/* WhatsApp */}
        <div>
          <Label className="text-sm font-medium mb-1.5 block">
            No. WhatsApp <span className="text-brand">*</span>
          </Label>
          <Input required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="08xx..." className="rounded-xl h-11" />
        </div>

        {/* Email */}
        <div>
          <Label className="text-sm font-medium mb-1.5 block">
            Alamat Email <span className="text-brand">*</span>
          </Label>
          <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@contoh.com" className="rounded-xl h-11" />
        </div>

        {/* Tipe Akun */}
        <div>
          <Label className="text-sm font-medium mb-1.5 block">
            Tipe Akun <span className="text-brand">*</span>
          </Label>
          <Select value={tipeAkun} onValueChange={setTipeAkun} required>
            <SelectTrigger className="rounded-xl h-11">
              <SelectValue placeholder="Pilih tipe akun" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="individu">Individu</SelectItem>
              <SelectItem value="perusahaan">Perusahaan</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Conditional Perusahaan fields */}
        {isPerusahaan && (
          <>
            <div>
              <Label className="text-sm font-medium mb-1.5 block">
                Nama Perusahaan <span className="text-brand">*</span>
              </Label>
              <Input required={isPerusahaan} value={namaPerusahaan} onChange={(e) => setNamaPerusahaan(e.target.value)} placeholder="Masukkan nama perusahaan" className="rounded-xl h-11" />
            </div>
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Bidang Usaha</Label>
              <Select value={bidangUsaha} onValueChange={setBidangUsaha} required={isPerusahaan}>
                <SelectTrigger className="rounded-xl h-11">
                  <SelectValue placeholder="Pilih bidang usaha" />
                </SelectTrigger>
                <SelectContent>
                  {bidangUsahaOptions.map((b) => (
                    <SelectItem key={b} value={b}>
                      {b}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Bonus notice for company */}
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <svg className="h-5 w-5 text-green-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                <div>
                  <p className="text-sm font-semibold text-green-800 mb-1">Bonus untuk Akun Perusahaan</p>
                  <p className="text-xs text-green-700 leading-relaxed">Gratis MAS Cloud 5GB + Akses Coretax Bulk Download Extension. Detail akan dikirim ke email Anda.</p>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Terms checkbox */}
        <div className="flex items-start gap-2.5 pt-1">
          <Checkbox id={variant === 'modal' ? 'agree-modal' : 'agree'} checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} className="mt-0.5" />
          <label htmlFor={variant === 'modal' ? 'agree-modal' : 'agree'} className="text-xs text-slate-500 leading-relaxed cursor-pointer">
            Saya menyetujui{' '}
            <a href="https://tools.masconsulting.co.id/ketentuan-layanan" target="_blank" rel="noopener noreferrer" className="text-brand font-medium hover:underline">
              Ketentuan Layanan
            </a>{' '}
            dan{' '}
            <a href="https://tools.masconsulting.co.id/kebijakan-privasi" target="_blank" rel="noopener noreferrer" className="text-brand font-medium hover:underline">
              Kebijakan Privasi
            </a>
          </label>
        </div>

        {/* Cloudflare Turnstile */}
        {turnstileSiteKey && <Turnstile siteKey={turnstileSiteKey} onVerify={handleCaptchaVerify} onError={handleCaptchaError} onExpire={handleCaptchaExpire} className="mt-2" />}

        {/* Submit button */}
        <Button type="submit" disabled={!agreed || loading || !tipeAkun || (isPerusahaan && (!namaPerusahaan.trim() || !bidangUsaha)) || (turnstileSiteKey ? !captchaToken : false)} className="w-full bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold h-11 text-base">
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Memproses...
            </span>
          ) : (
            'Daftar Sekarang'
          )}
        </Button>
      </form>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════════════════════ */
export default function MulaiPage() {
  /* ── State ─────────────────────────────────────────── */
  const [navbarScrolled, setNavbarScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [calcPages, setCalcPages] = useState(100);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSuccess, setModalSuccess] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  /* ── Scroll handler for navbar ─────────────────────── */
  useEffect(() => {
    const handleScroll = () => {
      setNavbarScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  /* ── Smooth scroll helper ──────────────────────────── */
  const scrollTo = useCallback((id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  /* ── Calculator logic ──────────────────────────────── */
  const costPer = 1000;
  const manualCostPer = 15000;
  const masCost = calcPages * costPer;
  const manualCost = calcPages * manualCostPer;
  const savings = manualCost - masCost;
  const savingsPercent = manualCost > 0 ? Math.round((savings / manualCost) * 100) : 0;
  const hoursSaved = Math.round(calcPages * 0.15 * 10) / 10;

  /* ── Format Rupiah ─────────────────────────────────── */
  const formatRp = (n: number) => 'Rp' + n.toLocaleString('id-ID');

  /* ── Video toggle ──────────────────────────────────── */
  const toggleVideo = useCallback(() => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  }, [isPlaying]);

  /* ── Nav links data ────────────────────────────────── */
  const navLinks = [
    { label: 'Fitur', target: 'fitur' },
    { label: 'Kalkulator', target: 'kalkulator' },
    { label: 'Harga', target: 'harga' },
    { label: 'Testimoni', target: 'testimoni' },
    { label: 'FAQ', target: 'faq' }
  ];

  /* ────────────────────────────────────────────────────
     RENDER
     ──────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-white">
      {/* Meta Pixel Tracking */}
      <MetaPixel />
      {/* ═══════════════════════════════════════════════════
          1. FIXED NAVBAR
          ═══════════════════════════════════════════════════ */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${navbarScrolled ? 'bg-white/90 backdrop-blur-md shadow-sm border-b border-slate-100' : 'bg-white/70 backdrop-blur-sm'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <a href="/">
              <img src="https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/mas-digital-converter.webp" alt="MAS Digital Converter" className="h-8 w-auto" />
            </a>

            {/* Desktop Nav Links */}
            <div className="hidden md:flex items-center gap-6">
              {navLinks.map((link) => (
                <button key={link.target} onClick={() => scrollTo(link.target)} className="text-sm font-medium text-slate-600 hover:text-brand transition-colors">
                  {link.label}
                </button>
              ))}
              <Button onClick={() => setModalOpen(true)} className="bg-brand hover:bg-brand-dark text-white rounded-full font-semibold text-sm px-5 h-9">
                🚀 Coba Gratis 10 Halaman
              </Button>
            </div>

            {/* Mobile menu button */}
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2 rounded-lg hover:bg-slate-100" aria-label="Toggle menu">
              <svg className="h-5 w-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {mobileMenuOpen ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /> : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />}
              </svg>
            </button>
          </div>

          {/* Mobile Nav Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden pb-4 border-t border-slate-100 mt-2 pt-3 space-y-2">
              {navLinks.map((link) => (
                <button key={link.target} onClick={() => scrollTo(link.target)} className="block w-full text-left px-3 py-2 text-sm font-medium text-slate-600 hover:text-brand hover:bg-brand-50 rounded-lg transition-colors">
                  {link.label}
                </button>
              ))}
              <Button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setModalOpen(true);
                }}
                className="w-full bg-brand hover:bg-brand-dark text-white rounded-full font-semibold text-sm px-5 h-10 mt-2">
                🚀 Coba Gratis 10 Halaman
              </Button>
            </div>
          )}
        </div>
      </nav>

      {/* ═══════════════════════════════════════════════════
          2. HERO SECTION
          ═══════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden pt-24 pb-20 lg:pt-32 lg:pb-28">
        {/* Red glow gradient */}
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-brand/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-brand/3 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left - Content */}
            <div className="animate-fade-up">
              {/* Badge pill */}
              <div className="inline-flex items-center gap-2 bg-brand-50 border border-brand-200 rounded-full px-4 py-1.5 mb-6">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand" />
                </span>
                <span className="text-sm font-medium text-brand">SaaS Converter PDF ke Excel No. 1</span>
              </div>

              {/* H1 */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-dark leading-tight mb-5">
                Ubah PDF Jadi Excel Dalam <span className="bg-gradient-to-r from-brand to-brand-600 bg-clip-text text-transparent">Hitungan Detik.</span>
              </h1>

              {/* Subtitle */}
              <p className="text-lg sm:text-xl font-semibold text-slate-700 mb-3">Stop copy-paste. Tidak perlu input data manual lagi.</p>

              {/* Description */}
              <p className="text-slate-600 text-base leading-relaxed mb-6 max-w-xl">MAS Digital Converter mengubah file PDF rekening koran bank, faktur pajak, dan bukti potong menjadi format Excel yang rapi dan akurat secara otomatis. Berbasis web, tanpa instalasi, langsung pakai di browser.</p>

              {/* Checklist */}
              <div className="flex items-center gap-3 bg-brand-50 border border-brand-200 rounded-xl px-4 py-3 mb-8">
                <svg className="h-5 w-5 text-brand shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-sm font-semibold text-dark">Upload PDF → Klik Convert → Download Excel. Selesai.</span>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-wrap gap-3 mb-8">
                <Button size="lg" onClick={() => scrollTo('form-daftar-section')} className="bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold text-base px-6 h-12">
                  Coba Gratis 10 Halaman
                  <svg className="ml-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Button>
                <Button size="lg" variant="outline" onClick={() => scrollTo('demo-video')} className="rounded-xl font-semibold text-base px-6 h-12 border-slate-300 text-slate-700 hover:bg-slate-50">
                  ▶ Lihat Demo
                </Button>
              </div>

              {/* Trust pills row */}
              <div className="flex flex-wrap gap-2">
                {['✓ Berbasis Web', '✓ Tanpa Install', '✓ Aman', '✓ Akurat', '✓ Bayar Rp1.000 per halaman'].map((pill) => (
                  <span key={pill} className="inline-flex items-center text-xs font-medium text-slate-600 bg-slate-100 rounded-full px-3 py-1.5">
                    {pill}
                  </span>
                ))}
              </div>
            </div>

            {/* Right - Dashboard Mockup */}
            <div className="animate-fade-up stagger-2 hidden lg:block">
              <div className="relative">
                <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
                  {/* macOS dots */}
                  <div className="flex items-center gap-2 px-5 py-3.5 bg-slate-50 border-b border-slate-100">
                    <span className="w-3 h-3 rounded-full bg-red-400" />
                    <span className="w-3 h-3 rounded-full bg-amber-400" />
                    <span className="w-3 h-3 rounded-full bg-green-400" />
                    <span className="ml-3 text-xs text-slate-400 font-medium">MAS Digital Converter — Dashboard</span>
                  </div>

                  {/* 3-step workflow */}
                  <div className="p-6">
                    <div className="flex items-center justify-between gap-3 mb-6">
                      {/* Step 1 - PDF */}
                      <div className="flex flex-col items-center gap-2 flex-1">
                        <div className="w-14 h-14 bg-red-50 rounded-xl flex items-center justify-center border border-red-100">
                          <svg className="h-7 w-7 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                          </svg>
                        </div>
                        <span className="text-xs font-semibold text-slate-600">PDF</span>
                      </div>

                      {/* Arrow 1 */}
                      <div className="flex-1 flex items-center">
                        <div className="w-full border-t-2 border-dashed border-brand/30 relative">
                          <svg className="h-4 w-4 text-brand absolute -top-2 right-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                          </svg>
                        </div>
                      </div>

                      {/* Step 2 - Convert */}
                      <div className="flex flex-col items-center gap-2 flex-1">
                        <div className="w-14 h-14 bg-brand/10 rounded-xl flex items-center justify-center border border-brand/20">
                          <svg className="h-7 w-7 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                          </svg>
                        </div>
                        <span className="text-xs font-semibold text-brand">Convert</span>
                      </div>

                      {/* Arrow 2 */}
                      <div className="flex-1 flex items-center">
                        <div className="w-full border-t-2 border-dashed border-green-300 relative">
                          <svg className="h-4 w-4 text-green-600 absolute -top-2 right-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                          </svg>
                        </div>
                      </div>

                      {/* Step 3 - Excel */}
                      <div className="flex flex-col items-center gap-2 flex-1">
                        <div className="w-14 h-14 bg-green-50 rounded-xl flex items-center justify-center border border-green-100">
                          <svg className="h-7 w-7 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125M3.375 19.5h1.5C5.496 19.5 6 18.996 6 18.375m-2.625 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-1.5A1.125 1.125 0 0118 18.375M20.625 4.5H3.375m17.25 0c.621 0 1.125.504 1.125 1.125M20.625 4.5h-1.5C18.504 4.5 18 5.004 18 5.625m3.75 0v1.5c0 .621-.504 1.125-1.125 1.125M3.375 4.5c-.621 0-1.125.504-1.125 1.125M3.375 4.5h1.5C5.496 4.5 6 5.004 6 5.625m-3.75 0v1.5c0 .621.504 1.125 1.125 1.125m0 0h1.5m-1.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m1.5-3.75C5.496 8.25 6 7.746 6 7.125v-1.5M4.875 8.25C5.496 8.25 6 8.754 6 9.375v1.5m0-5.25v5.25m0-5.25C6 5.004 6.504 4.5 7.125 4.5h9.75c.621 0 1.125.504 1.125 1.125m1.125 2.625h1.5m-1.5 0A1.125 1.125 0 0118 7.125v-1.5m1.125 2.625c-.621 0-1.125.504-1.125 1.125v1.5m2.625-2.625c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125M18 5.625v5.25M7.125 12h9.75m-9.75 0A1.125 1.125 0 016 10.875M7.125 12C6.504 12 6 12.504 6 13.125m0-2.25c0 .621.504 1.125 1.125 1.125M18 10.875c0 .621-.504 1.125-1.125 1.125M18 10.875c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125m-12 5.25v-5.25m0 5.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125m-12 0v-1.5c0-.621-.504-1.125-1.125-1.125M18 18.375v-5.25m0 5.25v-1.5c0-.621.504-1.125 1.125-1.125M18 13.125v1.5c0 .621.504 1.125 1.125 1.125M18 13.125c0-.621.504-1.125 1.125-1.125M6 13.125v1.5c0 .621-.504 1.125-1.125 1.125M6 13.125C6 12.504 5.496 12 4.875 12m-1.5 0h1.5m-1.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m1.5-3.75C5.496 12 6 12.504 6 13.125"
                            />
                          </svg>
                        </div>
                        <span className="text-xs font-semibold text-green-600">Excel</span>
                      </div>
                    </div>

                    {/* Mock data rows */}
                    <div className="space-y-2.5">
                      {['2026/06/01 | Transfer Masuk | 15.000.000,00', '2026/06/02 | Pembayaran | -3.500.000,00', '2026/06/03 | Transfer Keluar | -7.200.000,00'].map((row) => (
                        <div key={row} className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2.5">
                          <svg className="h-3.5 w-3.5 text-green-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                          <span className="text-xs font-mono text-slate-600 truncate">{row}</span>
                        </div>
                      ))}
                    </div>

                    {/* Badge */}
                    <div className="mt-4 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                      <span className="text-xs font-medium text-green-700">✓ Format Tabel &amp; Rumus =SUM() Terjaga Sempurna</span>
                    </div>
                  </div>
                </div>

                {/* Floating stat card */}
                <div className="absolute -bottom-6 -left-6 bg-white rounded-xl shadow-lg border border-slate-100 px-4 py-3 animate-float">
                  <span className="text-sm font-bold text-dark">🔥 12.500+ File berhasil diproses</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          3. TRUST SECTION
          ═══════════════════════════════════════════════════ */}
      <section className="py-12 lg:py-16 border-y border-slate-100 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-sm font-medium text-slate-500 mb-5">Solusi Terpercaya Dipakai Oleh Professional:</p>
          <div className="flex flex-wrap justify-center gap-2">
            {['Accounting', 'Finance', 'Pajak', 'Auditor', 'Konsultan Pajak', 'Perusahaan', 'UMKM'].map((chip) => (
              <span key={chip} className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-white border border-slate-200 text-slate-700 shadow-sm">
                {chip}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          4. PROBLEM SECTION
          ═══════════════════════════════════════════════════ */}
      <section className="py-20 lg:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-dark mb-4">Masih Copy Paste Data Secara Manual?</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">Jika Anda masih melakukan hal-hal ini, Anda membuang waktu dan energi yang berharga.</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                emoji: '📋',
                title: 'Copy Data Satu-Satu',
                desc: 'Menghabiskan berjam-jam hanya untuk copy-paste data dari PDF ke Excel.'
              },
              {
                emoji: '⏳',
                title: 'Habis Waktu Berjam-jam',
                desc: 'Waktu berharga Anda terbuang untuk pekerjaan yang seharusnya bisa otomatis.'
              },
              {
                emoji: '❌',
                title: 'Sering Salah Input',
                desc: 'Input manual rentan kesalahan ketik yang bisa berdampak serius pada laporan.'
              },
              {
                emoji: '🔥',
                title: 'Deadline Mepet',
                desc: 'Deadline menekan saat data belum selesai diinput dari dokumen PDF.'
              }
            ].map((item) => (
              <div key={item.title} className="bg-[#FEF2F2] border border-[#FCA5A5] rounded-2xl p-5 text-center hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-brand/10 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl">{item.emoji}</span>
                </div>
                <h3 className="text-base font-bold text-brand mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          5. HOW IT WORKS
          ═══════════════════════════════════════════════════ */}
      <section id="cara-kerja" className="py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-dark mb-4">Semua Bisa Selesai Dalam 3 Langkah</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            {[
              {
                step: '1',
                title: 'Upload PDF',
                desc: 'Upload file PDF rekening koran, faktur pajak, atau bukti potong Anda.',
                color: 'from-brand to-brand-dark',
                icon: (
                  <svg className="h-7 w-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                  </svg>
                )
              },
              {
                step: '2',
                title: 'Klik Convert',
                desc: 'Klik tombol Convert dan sistem kami akan memproses secara otomatis.',
                color: 'from-amber-500 to-orange-500',
                icon: (
                  <svg className="h-7 w-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                  </svg>
                )
              },
              {
                step: '3',
                title: 'Download Excel',
                desc: 'Download hasil konversi dalam format Excel yang rapi dan siap pakai.',
                color: 'from-green-500 to-emerald-500',
                icon: (
                  <svg className="h-7 w-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                )
              }
            ].map((item) => (
              <div key={item.step} className="relative bg-white border border-slate-200 rounded-2xl p-6 text-center hover:shadow-lg transition-shadow">
                {/* Step badge */}
                <div className={`w-12 h-12 bg-gradient-to-br ${item.color} rounded-xl flex items-center justify-center mx-auto mb-4 shadow-lg`}>{item.icon}</div>
                <h3 className="text-lg font-bold text-dark mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          6. VIDEO DEMO
          ═══════════════════════════════════════════════════ */}
      <section id="demo-video" className="py-20 lg:py-24 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-dark mb-4">Lihat Cara Kerjanya (30 Detik)</h2>
          <p className="text-slate-600 mb-10">Simulasi singkat proses konversi PDF ke Excel menggunakan MAS Digital Converter.</p>

          <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-black aspect-video cursor-pointer group" onClick={toggleVideo}>
            <video ref={videoRef} className="w-full h-full object-cover" poster="https://cdn.masconsulting.co.id/buraq/assets/video/Thumbnail-saas-v2.webp" playsInline onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onEnded={() => setIsPlaying(false)}>
              <source src="https://cdn.masconsulting.co.id/buraq/assets/video/Demo-Dashboard-MAS-Digital-Converter-v2.mp4" type="video/mp4" />
            </video>

            {/* Play button overlay */}
            {!isPlaying && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
                <div className="w-16 h-16 bg-white/90 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                  <svg className="h-7 w-7 text-brand ml-1" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
                <p className="mt-3 text-white text-sm font-medium">Simulasi Video Demo Converter 30 Detik</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          7. COST CALCULATOR
          ═══════════════════════════════════════════════════ */}
      <section id="kalkulator" className="py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-dark mb-4">Kalkulator Perhitungan Biaya &amp; Penghematan</h2>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-lg p-6 sm:p-8">
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Left - Slider */}
              <div>
                <h3 className="text-lg font-bold text-dark mb-2">
                  Estimasi Halaman PDF per Bulan: <span className="text-brand">{calcPages} Halaman</span>
                </h3>
                <input type="range" min={10} max={1000} step={10} value={calcPages} onChange={(e) => setCalcPages(Number(e.target.value))} className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-brand mt-4" />
                <div className="flex justify-between text-xs text-slate-400 mt-2">
                  <span>10 halaman</span>
                  <span>1.000 halaman</span>
                </div>

                {/* Info box */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mt-6">
                  <div className="flex items-start gap-3">
                    <svg className="h-5 w-5 text-slate-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                      <p className="text-sm font-semibold text-slate-700 mb-1">Sistem Saldo Deposit</p>
                      <p className="text-xs text-slate-500 leading-relaxed">Kami menggunakan sistem saldo deposit (top-up). Anda hanya perlu top-up sesuai kebutuhan tanpa biaya langganan bulanan. Saldo tidak hangus dan bisa digunakan kapan saja.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right - Results */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                <h3 className="text-sm font-semibold text-slate-500 mb-5 uppercase tracking-wider">Hasil Perhitungan</h3>

                {/* MAS Cost */}
                <div className="flex items-center justify-between py-3 border-b border-slate-200">
                  <span className="text-sm text-slate-600">Biaya MAS Digital Converter:</span>
                  <div className="text-right">
                    <span className="text-xs text-slate-400">@ Rp1.000/halaman → </span>
                    <span className="text-lg font-bold text-dark">{formatRp(masCost)}</span>
                  </div>
                </div>

                {/* Manual Cost */}
                <div className="flex items-center justify-between py-3 border-b border-slate-200">
                  <span className="text-sm text-slate-600">Estimasi Ketik Manual:</span>
                  <div className="text-right">
                    <span className="text-lg font-bold text-slate-400 line-through">{formatRp(manualCost)}</span>
                  </div>
                </div>

                {/* Savings */}
                <div className="flex items-center justify-between py-3 border-b border-slate-200">
                  <span className="text-sm font-semibold text-slate-700">Total Hemat Anda:</span>
                  <div className="text-right">
                    <span className="text-lg font-bold text-green-600">Hemat {savingsPercent}%</span>
                  </div>
                </div>

                {/* Time saved */}
                <div className="flex items-center justify-between py-3">
                  <span className="text-sm text-slate-600">Waktu Terhemat:</span>
                  <span className="text-sm font-semibold text-dark">± {hoursSaved} Jam Kerja</span>
                </div>

                {/* CTA inside calculator */}
                <Button onClick={() => scrollTo('form-daftar-section')} className="w-full bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold h-11 mt-4">
                  Coba Gratis 10 Halaman
                  <svg className="ml-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          8. PRODUCT CARDS
          ═══════════════════════════════════════════════════ */}
      <section className="py-20 lg:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-dark mb-4">Dukungan Jenis Dokumen PDF</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                title: 'Rekening Koran PDF',
                tag: 'BANK & REKENING',
                desc: 'Konversi rekening koran dari berbagai bank (BCA, BNI, BRI, Mandiri, dll) menjadi format Excel yang rapi dengan kolom tanggal, keterangan, dan saldo.',
                icon: (
                  <svg className="h-8 w-8 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
                  </svg>
                )
              },
              {
                title: 'Faktur Pajak PDF',
                tag: 'PERPAJAKAN',
                desc: 'Konversi faktur pajak elektronik (e-Faktur) menjadi Excel dengan data lengkap: NPWP, nama, alamat, PPN, PPh, dan detail barang/jasa.',
                icon: (
                  <svg className="h-8 w-8 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m5.231 13.481L15 17.25m-4.5-15H5.625c-.621 0-1.125.504-1.125 1.125v16.5c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9zm3.75 11.625a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                  </svg>
                )
              },
              {
                title: 'Bukti Potong PDF',
                tag: 'BUKTI POTONG',
                desc: 'Konversi bukti potong pajak (1721-A1, 1721-A2, 1721-V1, dll) menjadi Excel yang terstruktur dan siap digunakan untuk pelaporan SPT.',
                icon: (
                  <svg className="h-8 w-8 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15a2.25 2.25 0 012.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z" />
                  </svg>
                )
              }
            ].map((item) => (
              <div key={item.title} className="bg-white border border-slate-200 rounded-2xl p-6 hover:shadow-lg transition-shadow group">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 bg-brand-50 rounded-xl flex items-center justify-center group-hover:bg-brand/10 transition-colors">{item.icon}</div>
                  <span className="text-brand font-bold text-sm flex items-center gap-1">↓ Excel</span>
                </div>
                <span className="inline-block text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1 mb-3">{item.tag}</span>
                <h3 className="text-lg font-bold text-dark mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          9. BENEFITS
          ═══════════════════════════════════════════════════ */}
      <section id="fitur" className="py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-dark mb-4">Keunggulan MAS Digital Converter</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                emoji: '⚡',
                title: 'Hemat Waktu',
                desc: 'Konversi yang membutuhkan berjam-jam secara manual, sekarang selesai dalam hitungan detik.'
              },
              {
                emoji: '🎯',
                title: 'Akurat',
                desc: 'Tingkat akurasi 98% memastikan data yang dikonversi sesuai dengan dokumen asli.'
              },
              {
                emoji: '🌐',
                title: 'Tanpa Install',
                desc: 'Berbasis web, bisa diakses dari browser manapun tanpa perlu menginstall software apapun.'
              },
              {
                emoji: '📊',
                title: 'Excel Siap Digunakan',
                desc: 'Hasil konversi langsung dalam format Excel dengan struktur tabel dan rumus yang terjaga.'
              },
              {
                emoji: '🔒',
                title: 'Aman',
                desc: 'Data Anda diproses secara otomatis dan langsung dihapus setelah proses selesai.'
              },
              {
                emoji: '💡',
                title: 'Mudah Digunakan',
                desc: 'Antarmuka yang simpel dan intuitif. Upload, klik convert, download. Semudah itu.'
              }
            ].map((item) => (
              <div key={item.title} className="bg-white border border-slate-200 rounded-2xl p-5 hover:shadow-md hover:border-brand/20 transition-all">
                <span className="text-3xl mb-3 block">{item.emoji}</span>
                <h3 className="text-base font-bold text-dark mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          10. BEFORE / AFTER
          ═══════════════════════════════════════════════════ */}
      <section className="py-20 lg:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-dark mb-4">Perbandingan Sebelum &amp; Sesudah</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Before */}
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 sm:p-8">
              <h3 className="text-lg font-bold text-red-700 mb-5 flex items-center gap-2">❌ Sebelum (Manual)</h3>
              <ul className="space-y-3">
                {['Copy-paste data satu per satu dari PDF ke Excel', 'Menghabiskan 2-5 jam per dokumen', 'Rentan kesalahan ketik dan salah input', 'Format tabel tidak rapi dan tidak konsisten', 'Rumus Excel harus dibuat ulang manual', 'Stres saat deadline mepet'].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <svg className="h-5 w-5 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    <span className="text-sm text-red-800">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* After */}
            <div className="bg-green-50 border border-green-200 rounded-2xl p-6 sm:p-8">
              <h3 className="text-lg font-bold text-green-700 mb-5 flex items-center gap-2">✅ Sesudah (MAS Digital)</h3>
              <ul className="space-y-3">
                {['Upload PDF, klik Convert, download Excel — otomatis', 'Selesai dalam 5-30 detik per dokumen', 'Akurasi 98% — data sesuai dokumen asli', 'Format tabel rapi dan konsisten otomatis', 'Rumus =SUM() dan format angka terjaga sempurna', 'Hemat waktu hingga 95% — fokus ke pekerjaan penting'].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <svg className="h-5 w-5 text-green-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-sm text-green-800">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          11. STATS + TESTIMONIALS
          ═══════════════════════════════════════════════════ */}
      <section id="testimoni" className="py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Stats bar */}
          <div className="bg-gradient-to-r from-brand to-brand-dark rounded-2xl p-6 sm:p-8 mb-16">
            <div className="grid grid-cols-3 gap-4 text-center">
              {[
                { value: '12.500+', label: 'File Diproses' },
                { value: '98%', label: 'Akurasi' },
                { value: '95%', label: 'Hemat Waktu' }
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white">{stat.value}</p>
                  <p className="text-sm text-white/80 mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Testimonials title */}
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-dark mb-4">Apa Kata Mereka?</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">Ratusan profesional sudah merasakan manfaat MAS Digital Converter.</p>
          </div>

          {/* Testimonial cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {testimonials.map((t) => (
              <div key={t.name} className="bg-white border border-slate-200 rounded-2xl p-6 hover:shadow-md transition-shadow">
                {/* Stars */}
                <div className="flex gap-0.5 mb-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <svg key={i} className="h-4 w-4 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>

                {/* Quote */}
                <p className="text-sm text-slate-600 leading-relaxed mb-5 italic">&ldquo;{t.quote}&rdquo;</p>

                {/* Author */}
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${t.color} flex items-center justify-center shrink-0`}>
                    <span className="text-xs font-bold text-white">{t.initials}</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-dark">{t.name}</p>
                    <p className="text-xs text-slate-500">
                      {t.role} — {t.company}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          12. PRICING
          ═══════════════════════════════════════════════════ */}
      <section id="harga" className="py-20 lg:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-dark mb-4">Bayar Sesuai Pemakaian</h2>
            <p className="text-slate-600">Tidak ada biaya langganan. Bayar hanya untuk yang Anda pakai.</p>
          </div>

          {/* Featured pricing card */}
          <div className="max-w-lg mx-auto">
            <div className="bg-white rounded-2xl shadow-xl border-2 border-brand p-8 text-center relative overflow-hidden">
              {/* Decorative gradient at top */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand to-brand-dark" />

              <span className="inline-flex items-center bg-brand text-white text-xs font-bold rounded-full px-4 py-1.5 mb-6">Pay Per Page</span>

              <div className="mb-6">
                <span className="text-4xl sm:text-5xl font-extrabold text-dark">Rp1.000</span>
                <span className="text-slate-500 text-lg"> / halaman</span>
              </div>

              {/* Features list */}
              <ul className="text-left space-y-3 mb-8">
                {['Konversi PDF ke Excel otomatis', 'Akurasi hingga 98%', 'Format tabel & rumus Excel terjaga', 'Tanpa instalasi — berbasis web', 'Proses cepat 5-30 detik', 'Data aman & otomatis dihapus', 'Bonus saldo Rp10.000 untuk pengguna baru', 'Support via WhatsApp'].map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <svg className="h-5 w-5 text-green-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-sm text-slate-700">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <Button onClick={() => setModalOpen(true)} className="w-full bg-brand hover:bg-brand-dark text-white rounded-full font-semibold text-base h-12">
                Mulai Sekarang — Gratis
                <svg className="ml-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Button>

              {/* Company bonus note */}
              <p className="text-xs text-slate-500 mt-4">
                ★ Tipe akun <strong className="text-slate-700">Perusahaan</strong> mendapat bonus eksklusif: <span className="text-brand font-medium">MAS Cloud 5GB + Coretax Bulk Download Extension</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          13. INLINE REGISTRATION FORM
          ═══════════════════════════════════════════════════ */}
      <section id="form-daftar-section" className="py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-dark mb-4">Form Pendaftaran</h2>
            <p className="text-slate-600 max-w-xl mx-auto">Daftar sekarang dan dapatkan bonus saldo Rp10.000 untuk mulai konversi secara gratis.</p>
          </div>

          <div className="max-w-md mx-auto">
            <RegistrationForm />
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          14. FAQ
          ═══════════════════════════════════════════════════ */}
      <section id="faq" className="py-20 lg:py-24 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-dark mb-4">Pertanyaan Umum (FAQ)</h2>
          </div>

          <div className="space-y-3">
            {faqItems.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={index} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <button onClick={() => setOpenFaq(isOpen ? -1 : index)} className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition-colors">
                    <span className="text-sm font-semibold text-dark pr-4">{item.q}</span>
                    <svg className={`h-5 w-5 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4">
                      <p className="text-sm text-slate-600 leading-relaxed">{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          15. FINAL CTA
          ═══════════════════════════════════════════════════ */}
      <section className="py-20 lg:py-24 bg-gradient-to-r from-brand to-brand-dark relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-64 h-64 bg-white/5 rounded-full -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/5 rounded-full translate-x-1/3 translate-y-1/3" />

        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white mb-6 leading-tight">Stop Buang Waktu Untuk Pekerjaan Manual.</h2>
          <Button size="lg" onClick={() => scrollTo('form-daftar-section')} className="bg-white text-brand hover:bg-slate-100 rounded-full font-semibold text-base px-8 h-12 shadow-lg">
            🚀 Coba Gratis 10 Halaman
          </Button>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          16. FOOTER
          ═══════════════════════════════════════════════════ */}
      <footer className="py-8 bg-dark text-center">
        <p className="text-sm text-slate-400">© 2026 MAS Digital Converter. All rights reserved.</p>
      </footer>

      {/* ═══════════════════════════════════════════════════
          17. REGISTRATION MODAL
          ═══════════════════════════════════════════════════ */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModalOpen(false)} />

          {/* Modal Content */}
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto z-10">
            {/* Close button */}
            <button onClick={() => setModalOpen(false)} className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors z-20" aria-label="Close modal">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Modal header */}
            <div className="px-6 pt-6 pb-2 text-center">
              <img src="https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/mas-digital-converter.webp" alt="MAS Digital Converter" className="h-8 w-auto mx-auto mb-3" />
            </div>

            {/* Modal form */}
            <div className="px-6 pb-6">
              <RegistrationForm
                variant="modal"
                onSuccess={() => {
                  setModalSuccess(true);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
