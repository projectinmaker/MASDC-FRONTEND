import { create } from 'zustand'
import { apiGet } from './api'

// ── Types ──────────────────────────────────────────────
export interface AuthUser {
  id: string
  tokenId: string
  token: string
  nama: string
  email: string
  phone: string
  tipeAkun: 'individu' | 'perusahaan'
  role: string
  saldoRupiah: number
  isInternal: boolean
  isActive: boolean
  createdAt: string
}

interface AuthState {
  user: AuthUser | null
  token: string | null
  isAuthenticated: boolean
  isAdmin: boolean
  isRestoring: boolean

  // Actions
  setAuth: (user: AuthUser) => void
  clearAuth: () => void
  updateProfile: (data: Partial<AuthUser>) => void
  restoreSession: () => Promise<boolean>
}

const STORAGE_KEY = 'mas_auth_token'

// ── Helper: persist token to localStorage ──────────────
function saveToken(token: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, token)
  }
}

function loadToken(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(STORAGE_KEY)
  }
  return null
}

function clearToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY)
  }
}

// ── Store ──────────────────────────────────────────────
export const useAuthStore = create<AuthState>((set, get) => {
  const savedToken = loadToken()
  const hasToken = !!savedToken

  return {
    user: null,
    token: savedToken,
    isAuthenticated: false,
    isAdmin: false,
    isRestoring: hasToken, // only restore if token exists

    setAuth: (user: AuthUser) => {
      saveToken(user.token)
      set({
        user,
        token: user.token,
        isAuthenticated: true,
        isAdmin: user.isInternal,
        isRestoring: false,
      })
    },

    clearAuth: () => {
      clearToken()
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isAdmin: false,
        isRestoring: false,
      })
    },

    updateProfile: (data: Partial<AuthUser>) => {
      set((s) => ({
        user: s.user ? { ...s.user, ...data } : null,
      }))
    },

    restoreSession: async () => {
      const token = get().token
      if (!token) {
        set({ isRestoring: false })
        return false
      }

      try {
        const d = await apiGet<AuthUser>('/api/auth/check')

        const user: AuthUser = {
          id: d.id || '',
          tokenId: d.tokenId || '',
          token: d.token,
          nama: d.nama,
          email: d.email,
          phone: d.phone,
          tipeAkun: d.tipeAkun,
          role: d.role || 'user',
          saldoRupiah: d.saldoRupiah,
          isInternal: d.isInternal || false,
          isActive: d.isActive ?? true,
          createdAt: d.createdAt,
        }

        set({
          user,
          isAuthenticated: true,
          isAdmin: user.isInternal,
          isRestoring: false,
        })

        return true
      } catch {
        get().clearAuth()
        return false
      }
    },
  }
})