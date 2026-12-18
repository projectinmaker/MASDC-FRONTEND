'use client'

import type { MouseEvent } from 'react'
import { useAppStore } from '@/lib/store'

const BP = process.env.NEXT_PUBLIC_BASE_PATH || ''

export const LOGO = `${BP}/mas-digital-converter.webp`
export const REGISTER_HREF = `${BP}/register`
export const LOGIN_HREF = `${BP}/login`

// Tombol "Daftar" / "Masuk" memakai navigate() dari store aplikasi (sama seperti navbar lama),
// href tetap diisi agar klik-kanan / buka di tab baru tetap berfungsi.
export function useLandingActions() {
  const navigate = useAppStore((s) => s.navigate)
  return {
    goRegister: (e: MouseEvent) => {
      e.preventDefault()
      navigate('register')
    },
    goLogin: (e: MouseEvent) => {
      e.preventDefault()
      navigate('login')
    }
  }
}

export function scrollToSection(id: string) {
  if (id === 'beranda') {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    return
  }
  document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
