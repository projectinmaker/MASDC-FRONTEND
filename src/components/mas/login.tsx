'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAppStore } from '@/lib/store';
import { useAuthStore, type AuthUser } from '@/lib/auth-store';
import { apiPost, ApiError } from '@/lib/api';
import { ArrowRight, KeyRound, AlertCircle } from 'lucide-react';
import Turnstile from '@/components/mas/turnstile';

interface LoginResponse {
  nama: string;
  email: string;
  phone: string;
  token: string;
  tipeAkun: 'individu' | 'perusahaan';
  role: string;
  saldoRupiah: number;
  freePagesTotal: number;
  freePagesUsed: number;
  isInternal: boolean;
  createdAt: string;
}

export default function Login() {
  const navigate = useAppStore((s) => s.navigate);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

  const handleCaptchaVerify = useCallback((tkn: string) => setCaptchaToken(tkn), []);
  const handleCaptchaError = useCallback(() => setCaptchaToken(''), []);
  const handleCaptchaExpire = useCallback(() => setCaptchaToken(''), []);

  // Generate a simple device fingerprint on mount
  const [deviceId, setDeviceId] = useState<string | null>(null);
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.textBaseline = 'top';
        ctx.font = '14px Arial';
        ctx.fillText('MAS-DeviceFP', 2, 2);
        const data = canvas.toDataURL();
        let hash = 0;
        for (let i = 0; i < data.length; i++) {
          const ch = data.charCodeAt(i);
          hash = ((hash << 5) - hash + ch) | 0;
        }
        setDeviceId(Math.abs(hash).toString(36));
      }
    } catch {
      // Fallback: use a random ID stored in localStorage
      let id = localStorage.getItem('mas_device_id');
      if (!id) {
        id = Math.random().toString(36).substring(2, 15);
        localStorage.setItem('mas_device_id', id);
      }
      setDeviceId(id);
    }
  }, []);

  // Pre-fill token from registration flow (via sessionStorage)
  useEffect(() => {
    const prefill = sessionStorage.getItem('mas_prefill_token');
    if (prefill) {
      setToken(prefill);
      sessionStorage.removeItem('mas_prefill_token');
    }
  }, []);

  // Redirect to dashboard if already authenticated
  useEffect(() => {
    if (isAuthenticated && useAuthStore.getState().user) {
      navigate('dashboard');
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!captchaToken && turnstileSiteKey) {
      setError('Harap selesaikan verifikasi captcha terlebih dahulu.');
      setLoading(false);
      return;
    }

    try {
      const data = await apiPost<LoginResponse>('/api/auth/login', {
        token: token.trim(),
        deviceId,
        captchaToken
      });

      const authUser: AuthUser = {
        id: '',
        tokenId: '',
        token: data.token,
        nama: data.nama,
        email: data.email,
        phone: data.phone,
        tipeAkun: data.tipeAkun,
        role: data.role,
        saldoRupiah: data.saldoRupiah,
        freePagesTotal: data.freePagesTotal,
        freePagesUsed: data.freePagesUsed,
        isInternal: data.isInternal,
        isActive: true,
        createdAt: data.createdAt
      };

      useAuthStore.getState().setAuth(authUser);
      navigate('dashboard');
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
          <h1 className="text-xl font-extrabold text-dark mb-1">Login</h1>
          <p className="text-sm text-slate-500 mb-8">Masukkan token akses kamu untuk masuk ke dashboard.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Token Akses</Label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input required value={token} onChange={(e) => setToken(e.target.value)} placeholder="MAS-XXXXXX" className="rounded-xl h-11 pl-10" />
              </div>
            </div>

            {/* Error message */}
            {error && (
              <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl p-3.5">
                <AlertCircle className="h-4.5 w-4.5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* Cloudflare Turnstile */}
            {turnstileSiteKey && <Turnstile siteKey={turnstileSiteKey} onVerify={handleCaptchaVerify} onError={handleCaptchaError} onExpire={handleCaptchaExpire} className="mt-2" />}

            <Button type="submit" disabled={loading || !token.trim() || (turnstileSiteKey ? !captchaToken : false)} className="w-full bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold h-11">
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Masuk...
                </span>
              ) : (
                <>
                  Login Sekarang
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          {/* Helper links */}
          <div className="mt-6 flex items-center justify-center text-sm">
            <button onClick={() => navigate('register')} className="text-slate-500 hover:text-brand transition-colors">
              Belum punya token? <span className="font-medium text-brand">Daftar sekarang</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
