'use client'

// Landing page — desain V4 (navbar menempel di atas lalu berubah jadi "pill" saat scroll).
// Navbar & footer sudah menjadi bagian dari halaman ini, jadi src/app/page.tsx tidak lagi
// membungkusnya dengan <Navbar /> / <Footer /> lama (yang tetap dipakai halaman lain).

import { useCallback, useState, type MouseEvent } from 'react'
import './landing.css'
import LandingNav from './landing-nav'
import { scrollToSection } from './landing-shared'
import type { DocKey } from './landing-interactive'
import { Hero, FiturSection, DokumenSection, HowSection, HargaSection, FaqSection, BantuanSection, MulaiSection, Footer } from './landing-sections'

export default function Landing() {
  const [doc, setDoc] = useState<DocKey>('rk')

  // "Lihat contoh" / menu Produk: ganti dokumen di demo hero, lalu scroll ke atas.
  const previewDoc = useCallback((key: DocKey) => {
    setDoc(key)
    scrollToSection('beranda')
  }, [])

  // Semua link anchor "#bagian" di halaman ini discroll halus (menggantikan html{scroll-behavior:smooth}).
  const onAnchorClick = (e: MouseEvent<HTMLDivElement>) => {
    const a = (e.target as HTMLElement).closest('a[href^="#"]') as HTMLAnchorElement | null
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    const id = a.getAttribute('href')!.slice(1)
    if (!id) return
    if (id !== 'beranda' && !document.getElementById(id)) return
    e.preventDefault()
    scrollToSection(id)
    history.replaceState(null, '', id === 'beranda' ? window.location.pathname + window.location.search : `#${id}`)
  }

  return (
    <div className="mas-landing" onClick={onAnchorClick}>
      <LandingNav onPreviewDoc={previewDoc} />
      <Hero doc={doc} onDoc={setDoc} />
      <FiturSection />
      <DokumenSection onPreviewDoc={previewDoc} />
      <HowSection />
      <HargaSection />
      <FaqSection />
      <BantuanSection />
      <MulaiSection />
      <Footer onPreviewDoc={previewDoc} />
    </div>
  )
}
