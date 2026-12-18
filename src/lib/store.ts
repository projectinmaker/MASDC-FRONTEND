import { create } from 'zustand'
import { pushRoute } from './router-bridge'

// ── Navigation ────────────────────────────────────────
export type Page =
  | 'landing'
  | 'register'
  | 'login'
  | 'dashboard'
  | 'topup'
  | 'converter'
  | 'register-status'
  | 'payment-status'

// Real URL for each page (Next.js basePath "/v2" is prepended automatically
// by the router — see next.config.ts). Keeping this map here means every
// existing `navigate('login')`, `navigate('dashboard', slug)`, etc. call
// across navbar.tsx / login.tsx / register.tsx / dashboard.tsx / converter.tsx
// / topup.tsx keeps working unchanged, but now actually changes the URL.
const PAGE_ROUTES: Record<Page, (toolSlug?: string | null) => string> = {
  landing: () => '/',
  login: () => '/login',
  register: () => '/register',
  dashboard: () => '/dashboard',
  topup: () => '/topup',
  converter: (slug) => `/converter/${slug ?? ''}`,
  'register-status': () => '/register-status',
  'payment-status': () => '/payment-status',
}

interface AppState {
  page: Page
  toolSlug: string | null
  navigate: (page: Page, toolSlug?: string) => void
  setToolSlug: (toolSlug: string | null) => void
  goBack: () => void
  history: Page[]
}

export const useAppStore = create<AppState>((set) => ({
  page: 'landing',
  toolSlug: null,
  history: ['landing'],
  navigate: (page, toolSlug) => {
    set((s) => ({
      page,
      toolSlug: toolSlug ?? null,
      history: [...s.history, page],
    }))
    pushRoute(PAGE_ROUTES[page](toolSlug))
  },
  // Used by route files (e.g. /converter/[slug]/page.tsx) to hydrate
  // toolSlug from the URL param on direct load/refresh, without pushing
  // a duplicate navigation entry.
  setToolSlug: (toolSlug) => set({ toolSlug }),
  goBack: () =>
    set((s) => {
      const h = s.history.slice(0, -1)
      const prevPage = h[h.length - 1] || 'landing'
      pushRoute(PAGE_ROUTES[prevPage]())
      return { page: prevPage, history: h }
    }),
}))

// ── Data Types ────────────────────────────────────────
export interface ToolInfo {
  slug: string
  name: string
  shortName: string
  description: string
  icon: string
  color: string
  bgColor: string
  borderColor: string
  category: 'bank' | 'pajak'
  isActive?: boolean
  isMaintenance?: boolean
  maintenanceMessage?: string
  pricePerUnit: number
  pricingUnit: string
}

export interface TransactionLog {
  id: string
  type: 'topup' | 'deduct' | 'refund' | 'bonus' | 'bonus_promo'
  amount: number
  pages: number
  tool?: string
  description: string
  createdAt: string
}

export interface ConvertLog {
  id: string
  toolName: string
  toolSlug: string
  pages: number
  cost: number
  status: 'success' | 'failed' | 'refunded' | 'processing'
  createdAt: string
  fileName?: string
}

// ── Tools Configuration (UI metadata — colors, icons, etc.)
// The active/maintenance/price data comes from API, but visual config is static.
// ──────────────────────────────────────────────────────
export const TOOLS: ToolInfo[] = [
  {
    slug: 'mutasi-bca',
    name: 'Rekening Koran BCA',
    shortName: 'BCA',
    description: 'Convert file PDF rekening koran BCA ke Excel secara otomatis.',
    icon: 'Building2',
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200 hover:border-blue-400',
    category: 'bank',
    pricePerUnit: 1000,
    pricingUnit: 'page',
  },
  {
    slug: 'mutasi-bni',
    name: 'Rekening Koran BNI',
    shortName: 'BNI',
    description: 'Convert file PDF rekening koran BNI ke Excel secara otomatis.',
    icon: 'Building2',
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200 hover:border-orange-400',
    category: 'bank',
    pricePerUnit: 1000,
    pricingUnit: 'page',
  },
  {
    slug: 'mutasi-bri',
    name: 'Rekening Koran BRI',
    shortName: 'BRI',
    description: 'Convert file PDF rekening koran BRI ke Excel secara otomatis.',
    icon: 'Building2',
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200 hover:border-red-400',
    category: 'bank',
    pricePerUnit: 1000,
    pricingUnit: 'page',
  },
  {
    slug: 'mutasi-mandiri',
    name: 'Rekening Koran Mandiri',
    shortName: 'Mandiri',
    description: 'Convert file PDF rekening koran Mandiri ke Excel secara otomatis.',
    icon: 'Building2',
    color: 'text-cyan-600',
    bgColor: 'bg-cyan-50',
    borderColor: 'border-cyan-200 hover:border-cyan-400',
    category: 'bank',
    pricePerUnit: 1000,
    pricingUnit: 'page',
  },
  {
    slug: 'faktur-pajak',
    name: 'Converter Faktur Pajak',
    shortName: 'Faktur',
    description: 'Convert faktur pajak PDF ke format Excel yang rapi.',
    icon: 'Receipt',
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200 hover:border-amber-400',
    category: 'pajak',
    pricePerUnit: 1000,
    pricingUnit: 'page',
  },
  {
    slug: 'rename-faktur',
    name: 'Rename Faktur Pajak PDF',
    shortName: 'Rename',
    description: 'Rename file faktur pajak PDF secara otomatis dan rapi.',
    icon: 'FileEdit',
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200 hover:border-purple-400',
    category: 'pajak',
    pricePerUnit: 100,
    pricingUnit: 'file',
  },
  {
    slug: 'bupot-pajak',
    name: 'Converter Bukti Potong Pajak',
    shortName: 'Bupot',
    description: 'Ubah bukti potong PDF menjadi Excel siap olah.',
    icon: 'FileCheck',
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
    borderColor: 'border-indigo-200 hover:border-indigo-400',
    category: 'pajak',
    pricePerUnit: 1000,
    pricingUnit: 'page',
  },
]

// ── Helpers ───────────────────────────────────────────
export function formatRupiah(amount: number): string {
  if (amount === 0) return 'Rp0'
  const abs = Math.abs(amount)
  const formatted = abs.toLocaleString('id-ID')
  return amount < 0 ? `-Rp${formatted}` : `Rp${formatted}`
}

export function getTool(slug: string): ToolInfo | undefined {
  return TOOLS.find((t) => t.slug === slug)
}

export function getToolLabel(slug: string): string {
  return getTool(slug)?.name ?? slug
}