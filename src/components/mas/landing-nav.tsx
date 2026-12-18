'use client'

import { useEffect, useRef, useState } from 'react'
import { LOGO, REGISTER_HREF, LOGIN_HREF, useLandingActions } from './landing-shared'
import { prefersReducedMotion } from './landing-shared'
import type { DocKey } from './landing-interactive'

const SECTION_IDS = ['beranda', 'fitur', 'dokumen', 'cara-kerja', 'harga', 'faq', 'bantuan']

export default function LandingNav({ onPreviewDoc }: { onPreviewDoc: (doc: DocKey) => void }) {
  const { goRegister, goLogin } = useLandingActions()
  const [floating, setFloating] = useState(false) // navbar menempel di atas → "pill" melayang saat scroll
  const [active, setActive] = useState('#beranda') // link yang sedang aktif sesuai posisi scroll
  const [productOpen, setProductOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const toggleRef = useRef<HTMLAnchorElement>(null)
  const burgerRef = useRef<HTMLButtonElement>(null)
  const productRef = useRef<HTMLDivElement>(null)
  const floatingRef = useRef(false)
  const productOpenRef = useRef(false)
  const menuOpenRef = useRef(false)
  productOpenRef.current = productOpen
  menuOpenRef.current = menuOpen

  useEffect(() => {
    let queued = false
    const update = () => {
      queued = false
      const y = window.scrollY
      if (y > 40 && !floatingRef.current) {
        floatingRef.current = true
        setFloating(true)
      } else if (y < 12 && floatingRef.current) {
        floatingRef.current = false
        setFloating(false)
      }
      let current = '#beranda'
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= 145) current = '#' + id
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!queued) {
        queued = true
        requestAnimationFrame(update)
      }
    }
    const onDocClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.product-menu')) setProductOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (productOpenRef.current) {
        setProductOpen(false)
        toggleRef.current?.focus()
      } else if (menuOpenRef.current) {
        setMenuOpen(false)
        burgerRef.current?.focus()
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', update)
    document.addEventListener('click', onDocClick)
    document.addEventListener('keydown', onKey)
    update()
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', update)
      document.removeEventListener('click', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const pickDoc = (e: React.MouseEvent, doc: DocKey) => {
    e.preventDefault()
    onPreviewDoc(doc)
    setProductOpen(false)
  }
  const cur = (hash: string) => (active === hash ? { className: 'active', 'aria-current': 'location' as const } : {})
  const closeMenu = () => setMenuOpen(false)

  return (
    <div className={floating ? 'redesign-nav is-floating' : 'redesign-nav'}>
      <header>
        <div className="nav-inner">
          <a aria-label="MAS Digital Converter" className="brand" href="#beranda">
            <img alt="MAS Digital Converter" src={LOGO} />
          </a>
          <nav className="nav-links nav-desk">
            <a href="#beranda" {...cur('#beranda')} onClick={() => setActive('#beranda')}>
              Beranda
            </a>
            <a href="#fitur" {...cur('#fitur')} onClick={() => setActive('#fitur')}>
              Fitur
            </a>
            <a href="#cara-kerja" {...cur('#cara-kerja')} onClick={() => setActive('#cara-kerja')}>
              Cara Kerja
            </a>
            <a href="#harga" {...cur('#harga')} onClick={() => setActive('#harga')}>
              Harga
            </a>
            <div className="product-menu" ref={productRef}>
              <a aria-expanded={productOpen} aria-haspopup="true" href="#dokumen" id="product-menu-toggle" ref={toggleRef} {...cur('#dokumen')} onClick={(e) => { e.preventDefault(); setProductOpen((o) => !o) }}>
                {"Produk "}
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </a>
              <div className="product-popover" hidden={!productOpen}>
                <a href="#dokumen" onClick={() => setProductOpen(false)}>
                  Semua produk
                </a>
                <a href="#beranda" onClick={(e) => pickDoc(e, 'rk')}>
                  Rekening Koran ke Excel
                </a>
                <a href="#beranda" onClick={(e) => pickDoc(e, 'fp')}>
                  Faktur Pajak ke Excel
                </a>
                <a href="#beranda" onClick={(e) => pickDoc(e, 'bp')}>
                  Bukti Potong ke Excel
                </a>
                <a href="#dokumen" onClick={() => setProductOpen(false)}>
                  Rename Faktur Pajak
                </a>
              </div>
            </div>
            <a href="#faq" {...cur('#faq')} onClick={() => setActive('#faq')}>
              FAQ
            </a>
            <a href="#bantuan" {...cur('#bantuan')} onClick={() => setActive('#bantuan')}>
              Bantuan
            </a>
          </nav>
          <div className="nav-actions nav-desk">
            <a className="btn btn-outline" href={LOGIN_HREF} onClick={goLogin}>
              Masuk
            </a>
            <a className="btn btn-red signup-link" href={REGISTER_HREF} onClick={goRegister}>
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <circle cx="9" cy="7" r="3" />
                <path d="M2 21v-3a7 7 0 0 1 14 0v3H2m17-12v8m-4-4h8" />
              </svg>
              Daftar Gratis
            </a>
          </div>
          <button aria-expanded={menuOpen} aria-label="Menu" className="nav-burger" ref={burgerRef} onClick={() => setMenuOpen((o) => !o)}>
            {menuOpen ? '×' : '☰'}
          </button>
        </div>
        <nav className="nav-panel" hidden={!menuOpen}>
          <a href="#beranda" onClick={closeMenu}>
            Beranda
          </a>
          <a href="#fitur" onClick={closeMenu}>
            Fitur
          </a>
          <a href="#cara-kerja" onClick={closeMenu}>
            Cara Kerja
          </a>
          <a href="#harga" onClick={closeMenu}>
            Harga
          </a>
          <a href="#dokumen" onClick={closeMenu}>
            Produk
          </a>
          <a href="#faq" onClick={closeMenu}>
            FAQ
          </a>
          <a href="#bantuan" onClick={closeMenu}>
            Bantuan
          </a>
          <a href={LOGIN_HREF} onClick={(e) => { closeMenu(); goLogin(e) }}>
            Masuk
          </a>
          <a className="signup-link" href={REGISTER_HREF} onClick={(e) => { closeMenu(); goRegister(e) }}>
            Daftar Gratis
          </a>
        </nav>
      </header>
    </div>
  )
}
