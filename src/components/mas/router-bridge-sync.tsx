'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { setRouter } from '@/lib/router-bridge'
import { useAuthStore } from '@/lib/auth-store'
import { useAppStore } from '@/lib/store'

// Registers the App Router instance so store.ts's navigate() can push
// real URL changes. Mounted once in src/app/layout.tsx. Renders nothing.
// Also handles session restoration from localStorage on EVERY page,
// not just the landing page.
export default function RouterBridgeSync() {
  const router = useRouter()
  const isRestoring = useAuthStore((s) => s.isRestoring)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const restoreSession = useAuthStore((s) => s.restoreSession)
  const navigate = useAppStore((s) => s.navigate)

  useEffect(() => {
    setRouter(router)
  }, [router])

  // ── Auto-restore session on ALL pages (not just /) ───
  useEffect(() => {
    if (isRestoring && !isAuthenticated) {
      restoreSession().then((ok) => {
        // Only redirect if we're NOT on the landing/login page
        if (ok) {
          const path = window.location.pathname
          // If on landing or login, navigate to dashboard
          if (path === '/' || path.endsWith('/login')) {
            navigate('dashboard')
          }
          // If on dashboard/topup/converter/admin, stay — session is now restored
          // and the page will re-render with the user data
        }
      })
    }
  }, [isRestoring, isAuthenticated, restoreSession, navigate])

  return null
}
