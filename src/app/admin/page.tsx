/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AdminDashboard from '@/components/mas/admin-dashboard';
import { useAuthStore } from '@/lib/auth-store';
import { apiPost, apiGet, ApiError } from '@/lib/api';
import { Loader2, ShieldAlert } from 'lucide-react';
import Turnstile from '@/components/mas/turnstile';

const STORAGE_KEY = 'mas_auth_token';

const bp = typeof window !== 'undefined' ? process.env.NEXT_PUBLIC_BASE_PATH || '' : '';

interface CheckData {
  role: string;
}
interface LoginData {
  token: string;
  role: string;
}

async function checkSuperAdminToken(t: string): Promise<boolean> {
  try {
    useAuthStore.setState({ token: t });
    const data = await apiGet<CheckData>('/api/auth/check');
    return data.role === 'super_admin';
  } catch {
    return false;
  } finally {
    useAuthStore.setState({ token: null });
  }
}

async function loginWithToken(t: string, ct: string): Promise<{ ok: boolean; error?: string; token?: string }> {
  try {
    const data = await apiPost<LoginData>('/api/auth/login', { token: t.trim(), captchaToken: ct });
    if (data.role !== 'super_admin') return { ok: false, error: 'Akses ditolak. Hanya token Super Admin yang dapat mengakses panel ini.' };
    return { ok: true, token: data.token };
  } catch (err) {
    if (err instanceof ApiError) {
      return { ok: false, error: err.message };
    }
    return { ok: false, error: 'Gagal terhubung ke server.' };
  }
}

export default function SuperAdminPage() {
  const [status, setStatus] = useState<'loading' | 'unauthorized' | 'granted'>('loading');
  const [token, setToken] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const initRef = useRef(false);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

  const handleCaptchaVerify = useCallback((tkn: string) => setCaptchaToken(tkn), []);
  const handleCaptchaError = useCallback(() => setCaptchaToken(''), []);
  const handleCaptchaExpire = useCallback(() => setCaptchaToken(''), []);

  // On mount, check if there's already a valid super admin session
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      setStatus('unauthorized');
      return;
    }

    checkSuperAdminToken(saved).then((valid) => {
      if (valid) {
        setToken(saved);
        // Ensure Zustand store has the token for API calls
        useAuthStore.setState({ token: saved });
        setStatus('granted');
      } else {
        localStorage.removeItem(STORAGE_KEY);
        setStatus('unauthorized');
      }
    });
  }, []);

  const handleLogin = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setLoginError('');
      setLoggingIn(true);

      if (!captchaToken && turnstileSiteKey) {
        setLoginError('Harap selesaikan verifikasi captcha terlebih dahulu.');
        setLoggingIn(false);
        return;
      }

      const result = await loginWithToken(token, captchaToken);

      if (result.ok && result.token) {
        localStorage.setItem(STORAGE_KEY, result.token);
        setToken(result.token);
        // Sync token to Zustand auth store so apiGet/apiPost send the auth header
        useAuthStore.setState({ token: result.token });
        setStatus('granted');
      } else {
        setLoginError(result.error || 'Gagal login.');
      }
      setLoggingIn(false);
    },
    [token, captchaToken, turnstileSiteKey]
  );

  const handleLogout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setToken('');
    useAuthStore.setState({ token: null });
    setStatus('unauthorized');
  }, []);

  // ── Loading state ──────────────────────────────────────
  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 text-slate-400 animate-spin" />
          <p className="text-sm text-slate-500">Memverifikasi akses...</p>
        </div>
      </div>
    );
  }

  // ── Unauthorized — show login form ────────────────────
  if (status === 'unauthorized') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="w-full max-w-[420px]">
          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-1">
              <ShieldAlert className="h-5 w-5 text-slate-400" />
              <h1 className="text-lg font-bold text-dark">Super Admin Panel</h1>
            </div>
            <p className="text-sm text-slate-500 mb-6">Masukkan token super admin untuk mengakses panel pengelolaan.</p>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Token Super Admin</label>
                <Input required value={token} onChange={(e) => setToken(e.target.value)} placeholder="MAS-XXXXXX" className="rounded-xl h-11" autoFocus />
              </div>

              {loginError && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-3">
                  <ShieldAlert className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700">{loginError}</p>
                </div>
              )}

              {turnstileSiteKey && <Turnstile siteKey={turnstileSiteKey} onVerify={handleCaptchaVerify} onError={handleCaptchaError} onExpire={handleCaptchaExpire} className="mt-2" />}

              <Button type="submit" disabled={loggingIn || !token.trim() || (turnstileSiteKey ? !captchaToken : false)} className="w-full bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-semibold h-11">
                {loggingIn ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memverifikasi...
                  </span>
                ) : (
                  'Masuk ke Panel'
                )}
              </Button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-100">
              <Link href="/" className="text-sm text-slate-400 hover:text-slate-600 transition-colors">
                ← Kembali ke halaman utama
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Granted — show super admin dashboard ──────────────
  return <AdminDashboard onLogout={handleLogout} />;
}
