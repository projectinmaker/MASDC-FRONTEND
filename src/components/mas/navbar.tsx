'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useAppStore, TOOLS } from '@/lib/store';
import { ChevronDown, Menu, X, Building2, Receipt, FileEdit, FileCheck, HelpCircle, Info, MessageCircle, FileQuestion, Phone, PlayCircle } from 'lucide-react';

const produkItems = [
  { label: 'Rekening Koran BCA', anchor: 'harga', icon: Building2 },
  { label: 'Rekening Koran BNI', anchor: 'harga', icon: Building2 },
  { label: 'Rekening Koran BRI', anchor: 'harga', icon: Building2 },
  { label: 'Rekening Koran Mandiri', anchor: 'harga', icon: Building2 },
  { label: 'Faktur Pajak → Excel', anchor: 'harga', icon: Receipt },
  { label: 'Rename Faktur Pajak', anchor: 'harga', icon: FileEdit },
  { label: 'Bukti Potong Pajak', anchor: 'harga', icon: FileCheck }
];

// href = real Next.js route. anchor = section id on the homepage (home
// itself is a real route too — see src/app/page.tsx / src/app/tentang-kami).
const perusahaanItems = [{ label: 'Tentang Kami', icon: Info, href: '/tentang-kami' }];

const bantuanItems = [
  { label: 'Cara Kerja', icon: HelpCircle, anchor: 'cara-kerja' },
  { label: 'Fitur', icon: FileCheck, anchor: 'fitur' },
  { label: 'Demo', icon: PlayCircle, anchor: 'demo' },
  { label: 'FAQ', icon: FileQuestion, anchor: 'faq' },
  { label: 'Kontak', icon: Phone, anchor: 'kontak' }
];

// Scrolls to a landing-page section by id. If we're not on the home route
// ("/") it navigates there first, then scrolls once the page has mounted
// (mirrors the old site's behavior where submenu links became full
// "https://.../#faq" URLs when clicked from another page).
function useSectionScroll() {
  const router = useRouter();
  const pathname = usePathname();

  return (anchor: string) => {
    if (pathname === '/') {
      document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      router.push(`/#${anchor}`);
    }
  };
}

function DropdownDesktop({
  label,
  items
}: {
  label: string;
  items: {
    label: string;
    slug?: string;
    href?: string;
    anchor?: string;
    icon: React.ElementType;
  }[];
}) {
  const [open, setOpen] = useState(false);
  const navigate = useAppStore((s) => s.navigate);
  const router = useRouter();
  const scrollToSection = useSectionScroll();

  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-700 hover:text-brand transition-colors">
        {label}
        <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute top-full left-0 pt-2 z-50">
          <div className="absolute top-0 left-6 w-3 h-3 bg-white border-l border-t border-slate-200 rotate-45 -translate-y-1/2" />
          <div className="bg-white border border-slate-200 rounded-2xl shadow-lg py-2 min-w-[240px]">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-600 hover:bg-brand-50 hover:text-brand transition-colors text-left"
                  onClick={() => {
                    if (item.slug) {
                      navigate('dashboard', item.slug);
                    } else if (item.href) {
                      router.push(item.href);
                    } else if (item.anchor) {
                      scrollToSection(item.anchor);
                    }
                    setOpen(false);
                  }}>
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function MobileMenu() {
  const [open, setOpen] = useState(false);
  const [produkOpen, setProdukOpen] = useState(false);
  const [perusahaanOpen, setPerusahaanOpen] = useState(false);
  const [bantuanOpen, setBantuanOpen] = useState(false);
  const navigate = useAppStore((s) => s.navigate);
  const router = useRouter();
  const scrollToSection = useSectionScroll();

  return (
    <div className="md:hidden">
      <button onClick={() => setOpen(!open)} className="p-2 text-slate-600 hover:text-brand transition-colors" aria-label="Menu">
        {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
      {open && (
        <div className="absolute top-full left-0 right-0 bg-white border-b border-slate-200 shadow-lg z-50">
          <div className="px-4 py-3 space-y-1">
            {/* Produk */}
            <button onClick={() => setProdukOpen(!produkOpen)} className="w-full flex items-center justify-between py-2.5 text-sm font-medium text-slate-700">
              Produk
              <ChevronDown className={`h-4 w-4 transition-transform ${produkOpen ? 'rotate-180' : ''}`} />
            </button>
            {produkOpen && (
              <div className="pl-4 space-y-0.5">
                {produkItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      onClick={() => {
                        if (item.slug) navigate('dashboard', item.slug);
                        setOpen(false);
                      }}
                      className="w-full flex items-center gap-3 py-2 text-sm text-slate-500 hover:text-brand transition-colors text-left">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Perusahaan */}
            <button onClick={() => setPerusahaanOpen(!perusahaanOpen)} className="w-full flex items-center justify-between py-2.5 text-sm font-medium text-slate-700">
              Perusahaan
              <ChevronDown className={`h-4 w-4 transition-transform ${perusahaanOpen ? 'rotate-180' : ''}`} />
            </button>
            {perusahaanOpen && (
              <div className="pl-4">
                {perusahaanItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      onClick={() => {
                        router.push(item.href);
                        setOpen(false);
                      }}
                      className="w-full flex items-center gap-3 py-2 text-sm text-slate-500 hover:text-brand transition-colors text-left">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Bantuan */}
            <button onClick={() => setBantuanOpen(!bantuanOpen)} className="w-full flex items-center justify-between py-2.5 text-sm font-medium text-slate-700">
              Bantuan
              <ChevronDown className={`h-4 w-4 transition-transform ${bantuanOpen ? 'rotate-180' : ''}`} />
            </button>
            {bantuanOpen && (
              <div className="pl-4">
                {bantuanItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      onClick={() => {
                        scrollToSection(item.anchor);
                        setOpen(false);
                      }}
                      className="w-full flex items-center gap-3 py-2 text-sm text-slate-500 hover:text-brand transition-colors text-left">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-3 flex flex-col gap-2 border-t border-slate-100">
              <Button
                variant="outline"
                className="w-full rounded-xl"
                onClick={() => {
                  navigate('login');
                  setOpen(false);
                }}>
                Masuk
              </Button>
              <Button
                className="w-full bg-brand hover:bg-brand-dark text-white rounded-xl"
                onClick={() => {
                  navigate('register');
                  setOpen(false);
                }}>
                Coba Gratis
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const navigate = useAppStore((s) => s.navigate);

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200/80 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <button onClick={() => navigate('landing')} className="flex items-center gap-2 shrink-0">
            <img src="https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/mas-digital-converter.webp" alt="MAS Digital Converter" className="h-8 w-auto" />
          </button>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            <DropdownDesktop label="Produk" items={produkItems} />
            <DropdownDesktop label="Perusahaan" items={perusahaanItems} />
            <DropdownDesktop label="Bantuan" items={bantuanItems} />
          </nav>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-3">
            <Button variant="outline" className="rounded-xl font-medium" onClick={() => navigate('login')}>
              Masuk
            </Button>
            <Button className="bg-brand hover:bg-brand-dark text-white rounded-xl font-medium" onClick={() => navigate('register')}>
              Coba Gratis
            </Button>
          </div>

          {/* Mobile */}
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
