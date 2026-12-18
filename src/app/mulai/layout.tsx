import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'MAS Digital Converter - Ubah PDF Jadi Excel Dalam Hitungan Detik',
  description: 'Ubah file PDF rekening koran bank dan dokumen perpajakan menjadi format Excel yang rapi dalam hitungan detik. Tanpa instalasi, langsung pakai di browser.',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false
    }
  }
};

export default function MulaiLayout({ children }: { children: React.ReactNode }) {
  return children;
}
