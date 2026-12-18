'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAppStore } from '@/lib/store';
import { apiPost, ApiError } from '@/lib/api';
import { ArrowRight, Gift, Building2, User, CheckCircle2, Copy, Check, AlertCircle, Cloud, Link2, Star } from 'lucide-react';
import Turnstile from '@/components/mas/turnstile';

const bidangUsahaOptions = ['Perdagangan', 'Jasa Selain Konstruksi', 'Jasa Konstruksi', 'Manufaktur', 'Pertambangan', 'Pengelolaan SDA', 'Transportasi dan Pergudangan', 'Informasi dan Komunikasi'];

interface RegisterResponse {
  message: string;
  email: string;
  token: string;
  tipeAkun: string;
  bonusFreePages: number;
  promoBonus?: string;
}

export default function Register() {
  const navigate = useAppStore((s) => s.navigate);

  // Form state
  const [nama, setNama] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [tipeAkun, setTipeAkun] = useState<string>('');
  const [namaPerusahaan, setNamaPerusahaan] = useState('');
  const [bidangUsaha, setBidangUsaha] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Captcha state
  const [captchaToken, setCaptchaToken] = useState('');
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

  const handleCaptchaVerify = useCallback((tkn: string) => setCaptchaToken(tkn), []);
  const handleCaptchaError = useCallback(() => setCaptchaToken(''), []);
  const handleCaptchaExpire = useCallback(() => setCaptchaToken(''), []);

  // Success state
  const [successData, setSuccessData] = useState<RegisterResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const isPerusahaan = tipeAkun === 'perusahaan';

  const handleCopy = async () => {
    if (!successData) return;
    try {
      await navigator.clipboard.writeText(successData.token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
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

  const handleLoginWithToken = () => {
    if (!successData) return;
    sessionStorage.setItem('mas_prefill_token', successData.token);
    navigate('login');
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
      const data = await apiPost<RegisterResponse>('/api/auth/register', {
        nama: nama.trim(),
        whatsapp: whatsapp.trim(),
        email: email.trim(),
        tipeAkun,
        namaPerusahaan: isPerusahaan ? namaPerusahaan.trim() : undefined,
        bidangUsaha: isPerusahaan ? bidangUsaha.trim() : undefined,
        captchaToken
      });

      setSuccessData(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Terjadi kesalahan. Silakan coba lagi.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Success Screen ───────────────────────────────────
  if (successData) {
    return (
      <div className="min-h-screen bg-gray-50 dot-pattern flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[520px]">
          {/* Logo */}
          <div className="text-center mb-6">
            <button onClick={() => navigate('landing')}>
              <img src="https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/mas-digital-converter.webp" alt="MAS Digital Converter" className="h-10 w-auto mx-auto" />
            </button>
          </div>

          {/* Card */}
          <div className="bg-white rounded-3xl shadow-lg border border-slate-200 p-6 sm:p-8">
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
                <CheckCircle2 className="h-9 w-9 text-green-600" />
              </div>
              <h1 className="text-xl font-extrabold text-dark mb-1">Pendaftaran Berhasil!</h1>
              <p className="text-sm text-slate-500">
                Akun Anda sudah aktif. Token juga dikirim ke <strong className="text-slate-700">{successData.email}</strong>.
              </p>
            </div>

            {/* Token display */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-4">
              <p className="text-xs font-medium text-slate-500 mb-2">Token Akses Anda</p>
              <div className="flex items-center gap-3">
                <code className="flex-1 text-lg font-mono font-bold text-dark tracking-wider bg-white border border-slate-200 rounded-lg px-4 py-2.5">{successData.token}</code>
                <Button type="button" variant="outline" size="icon" onClick={handleCopy} className="h-11 w-11 shrink-0 rounded-xl border-slate-200 hover:bg-slate-100">
                  {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4 text-slate-500" />}
                </Button>
              </div>
              <p className="text-xs text-slate-400 mt-2">{copied ? 'Tersalin!' : 'Klik tombol salin atau catat token ini'}</p>
            </div>

            {/* Bonus info */}
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4">
              <div className="flex items-start gap-3">
                <Gift className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-green-800 mb-1">Bonus Saldo Rp{(successData.bonusFreePages || 10000).toLocaleString('id-ID')}</p>
                  <p className="text-xs text-green-700 leading-relaxed">
                    Anda mendapat bonus saldo Rp{(successData.bonusFreePages || 10000).toLocaleString('id-ID')} untuk konversi.
                    {successData.promoBonus && ` ${successData.promoBonus}.`}
                  </p>
                </div>
              </div>
            </div>

            {/* Bonus Perusahaan */}
            {successData.tipeAkun === 'perusahaan' && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-6">
                <div className="flex items-start gap-3 mb-3">
                  <Building2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-800">Bonus Eksklusif Perusahaan</p>
                    <p className="text-xs text-emerald-700 leading-relaxed mt-0.5">Kredensial berikut akan dikirim oleh admin melalui dashboard Anda.</p>
                  </div>
                </div>
                <div className="space-y-2 ml-8">
                  <div className="flex items-center gap-2 text-xs text-emerald-700">
                    <Cloud className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-medium">MAS Cloud 5GB</span>
                    <span className="text-emerald-500">— Akun penyimpanan cloud gratis</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-emerald-700">
                    <Link2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-medium">Coretax Bulk Download Extension</span>
                    <span className="text-emerald-500">— Akses download massal faktur pajak</span>
                  </div>
                </div>
              </div>
            )}

            {!successData.tipeAkun?.includes('perusahaan') && <div className="mb-6" />}

            {/* Actions */}
            <Button type="button" onClick={handleLoginWithToken} className="w-full bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold h-11">
              Langsung Login
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>

          {/* Bottom link */}
          <p className="text-center text-sm text-slate-500 mt-5">
            <button onClick={() => navigate('landing')} className="text-brand font-medium hover:underline">
              Kembali ke Beranda
            </button>
          </p>
        </div>
      </div>
    );
  }

  // ── Registration Form ────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 dot-pattern flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[520px]">
        {/* Logo */}
        <div className="text-center mb-6">
          <button onClick={() => navigate('landing')}>
            <img src="https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/mas-digital-converter.webp" alt="MAS Digital Converter" className="h-10 w-auto mx-auto" />
          </button>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-lg border border-slate-200 p-6 sm:p-8">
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

          <h1 className="text-xl font-extrabold text-dark mb-1">Daftar Akses Tools</h1>
          <p className="text-sm text-slate-500 mb-6">
            Isi data untuk memulai. Anda mendapat <strong className="text-brand">bonus saldo Rp10.000</strong>.
            <br />
            <Star className="h-4 w-4 inline text-amber-500 mr-1" />
            Tipe Akun <strong>Perusahaan</strong> <strong className="text-brand">mendapat bonus MAS Cloud 5GB + Coretax Bulk Download Extension</strong>.
          </p>

          {/* Error message */}
          {error && (
            <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl p-3.5 mb-4">
              <AlertCircle className="h-4.5 w-4.5 text-red-500 shrink-0 mt-0.5" />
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
                  <SelectItem value="individu">
                    <span className="flex items-center gap-2">
                      <User className="h-4 w-4" /> Individu
                    </span>
                  </SelectItem>
                  <SelectItem value="perusahaan">
                    <span className="flex items-center gap-2">
                      <Building2 className="h-4 w-4" /> Perusahaan
                    </span>
                  </SelectItem>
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
                  <Select value={bidangUsaha} onValueChange={setBidangUsaha} required>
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

                {/* Bonus notice */}
                <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <Gift className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-green-800 mb-1">Bonus untuk Akun Perusahaan</p>
                      <p className="text-xs text-green-700 leading-relaxed">Gratis MAS Cloud 5GB + Akses Coretax Bulk Download Extension. Detail akan dikirim ke email Anda.</p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Checkbox */}
            <div className="flex items-start gap-2.5 pt-1">
              <Checkbox id="agree" checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} className="mt-0.5" />
              <label htmlFor="agree" className="text-xs text-slate-500 leading-relaxed cursor-pointer">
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

            {/* Submit */}
            <Button type="submit" disabled={!agreed || loading || !tipeAkun || (isPerusahaan && (!namaPerusahaan.trim() || !bidangUsaha)) || (turnstileSiteKey ? !captchaToken : false)} className="w-full bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold h-11">
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Memproses...
                </span>
              ) : (
                <>
                  Daftar Sekarang
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        </div>

        {/* Bottom link */}
        <p className="text-center text-sm text-slate-500 mt-5">
          Sudah punya token?{' '}
          <button onClick={() => navigate('login')} className="text-brand font-medium hover:underline">
            Login
          </button>
        </p>
      </div>
    </div>
  );
}
