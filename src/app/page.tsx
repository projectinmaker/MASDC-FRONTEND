'use client'

import { useEffect } from 'react'
import { useAppStore } from '@/lib/store'
import { useAuthStore } from '@/lib/auth-store'
import Landing from '@/components/mas/landing'

// Home route ("/", served as tools.masconsulting.co.id/v2 via basePath).
// This used to be a state-switch that rendered every "page" from here;
// each page now lives at its own real route (see src/app/login,
// src/app/register, src/app/dashboard, etc.) so the URL actually changes.
export default function Home() {
  const navigate = useAppStore((s) => s.navigate)
  const isRestoring = useAuthStore((s) => s.isRestoring)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const restoreSession = useAuthStore((s) => s.restoreSession)

  // Auto-restore session from saved token; if valid, send straight to dashboard
  // (same behavior as before).
  useEffect(() => {
    if (isRestoring && !isAuthenticated) {
      restoreSession().then((ok) => {
        if (ok) navigate('dashboard')
      })
    }
  }, [isRestoring, isAuthenticated, restoreSession, navigate])

  // If we arrived here via a "/#section" link from another page (e.g. the
  // "FAQ" submenu clicked from /tentang-kami), scroll to that section once
  // the landing content has rendered.
  useEffect(() => {
    if (isRestoring) return
    const hash = window.location.hash?.slice(1)
    if (!hash) return
    const t = setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' })
    }, 150)
    return () => clearTimeout(t)
  }, [isRestoring])

  if (isRestoring) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 border-3 border-brand/30 border-t-brand rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Memuat sesi...</p>
        </div>
      </div>
    )
  }

  // Landing V4 sudah memuat navbar & footer sendiri (lihat components/mas/landing.tsx).
  return <Landing />
}
