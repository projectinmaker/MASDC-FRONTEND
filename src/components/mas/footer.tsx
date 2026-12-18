'use client'

import { useRouter, usePathname } from 'next/navigation'
import { Separator } from '@/components/ui/separator'
import { MessageCircle } from 'lucide-react'

// Matches the old site's footer structure exactly (Perusahaan → Tentang
// Kami only; Lainnya → the 3 legal pages).
const tentangItems = [{ label: 'Tentang Kami', href: '/tentang-kami' }]

const produkLabels = [
  'Rekening Koran BCA',
  'Rekening Koran BNI',
  'Rekening Koran BRI',
  'Rekening Koran Mandiri',
  'Faktur Pajak → Excel',
  'Rename Faktur Pajak',
  'Bukti Potong Pajak',
]

const bantuanItems = [
  { label: 'Cara Kerja', anchor: 'cara-kerja' },
  { label: 'Fitur', anchor: 'fitur' },
  { label: 'Demo', anchor: 'demo' },
  { label: 'FAQ', anchor: 'faq' },
  { label: 'Kontak', anchor: 'kontak' },
]

const lainnyaItems = [
  { label: 'Kebijakan Privasi', href: '/kebijakan-privasi' },
  { label: 'Ketentuan Layanan', href: '/ketentuan-layanan' },
  { label: 'Kebijakan Pengembalian Dana', href: '/kebijakan-pengembalian-dana' },
]

export default function Footer() {
  const router = useRouter()
  const pathname = usePathname()

  const scrollToSection = (anchor: string) => {
    if (pathname === '/') {
      document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' })
    } else {
      router.push(`/#${anchor}`)
    }
  }

  return (
    <footer className="bg-dark text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 lg:gap-12">
          {/* Tentang */}
          <div className="col-span-2 md:col-span-1">
            <img
              src="https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/mas-digital-converter.webp"
              alt="MAS Digital Converter"
              className="h-8 w-auto mb-4 brightness-0 invert"
            />
            <p className="text-slate-400 text-sm leading-relaxed">
              MAS Digital Converter membantu Anda mengonversi PDF rekening koran
              dan dokumen pajak ke Excel secara otomatis, cepat, dan akurat.
            </p>
          </div>

          {/* Produk */}
          <div>
            <h4 className="font-semibold text-sm mb-4 text-white">Produk</h4>
            <ul className="space-y-2.5">
              {produkLabels.map((item) => (
                <li key={item}>
                  <button
                    onClick={() => scrollToSection('harga')}
                    className="text-slate-400 text-sm hover:text-white transition-colors cursor-pointer text-left"
                  >
                    {item}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Perusahaan */}
          <div>
            <h4 className="font-semibold text-sm mb-4 text-white">Perusahaan</h4>
            <ul className="space-y-2.5">
              {tentangItems.map((item) => (
                <li key={item.label}>
                  <button
                    onClick={() => router.push(item.href)}
                    className="text-slate-400 text-sm hover:text-white transition-colors cursor-pointer text-left"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Bantuan */}
          <div>
            <h4 className="font-semibold text-sm mb-4 text-white">Bantuan</h4>
            <ul className="space-y-2.5">
              {bantuanItems.map((item) => (
                <li key={item.label}>
                  <button
                    onClick={() => scrollToSection(item.anchor)}
                    className="text-slate-400 text-sm hover:text-white transition-colors cursor-pointer text-left"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Lainnya */}
          <div>
            <h4 className="font-semibold text-sm mb-4 text-white">Lainnya</h4>
            <ul className="space-y-2.5">
              {lainnyaItems.map((item) => (
                <li key={item.label}>
                  <button
                    onClick={() => router.push(item.href)}
                    className="text-slate-400 text-sm hover:text-white transition-colors cursor-pointer text-left"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Separator className="my-8 bg-white/10" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-slate-500 text-sm">
            © 2026 MAS Digital Converter | v.2.0.0
          </p>
          <a
            href="https://wa.me/6281112536782"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-green-400 text-sm hover:text-green-300 transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            Chat WhatsApp
          </a>
        </div>
      </div>
    </footer>
  )
}