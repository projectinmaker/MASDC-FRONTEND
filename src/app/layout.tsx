import type { Metadata } from 'next';
import Script from 'next/script';
import { Geist, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import RouterBridgeSync from '@/components/mas/router-bridge-sync';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin']
});

// Font untuk landing page & dashboard (desain V4). Bobot statis 400–800 sama seperti
// <link> Google Fonts di file desain, supaya render teks identik.
const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap'
});

const SITE_URL = 'https://tools.masconsulting.co.id';
const SITE_NAME = 'MAS Digital Converter';
const OG_IMAGE = 'https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/cover/mas-digital-converter-cover.webp';

// ── JSON-LD Structured Data (Corporation) ─────────────
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Corporation',
  name: 'CV. Mitra Andalan Sahabat',
  alternateName: 'MAS Digital Convert',
  url: SITE_URL,
  logo: 'https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/mas-digital-converter.webp',
  sameAs: ['https://www.instagram.com/masdigital_']
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} - Converter PDF Rekening Koran dan Faktur Pajak ke Excel Otomatis`,
    template: `%s | ${SITE_NAME}`
  },
  description: 'Convert PDF rekening koran otomatis ke Excel, faktur pajak, dan bukti potong pajak. Tanpa copy paste, hasil rapi & cepat. Cocok untuk staff accounting, pajak & finance. Coba gratis sekarang di Tools MAS Digital Converter.',
  keywords: ['convert PDF ke Excel', 'PDF ke Excel otomatis', 'converter PDF ke Excel', 'convert rekening koran ke Excel', 'convert faktur pajak ke Excel', 'convert bukti potong ke Excel', 'tools accounting otomatis', 'software convert PDF accounting', 'PDF bank statement ke Excel', 'PDF e-faktur ke Excel', 'PDF e-bupot ke Excel', 'convert rekening koran bca ke excel', 'converter faktur pajak', 'convert rekening koran ke excel', 'convert pdf rekening koran ke excel', 'faktur pajak excel otomatis'],
  icons: {
    icon: 'https://cdn.masconsulting.co.id/neptunus/assets/img/favicon.webp'
  },
  verification: {
    google: 'N8Btz7kkVJgXe4hBDi4dY9ZkEtGAJJExhOBNWJf7fuM'
  },
  alternates: {
    canonical: SITE_URL
  },
  openGraph: {
    locale: 'id_ID',
    type: 'website',
    siteName: SITE_NAME,
    title: `${SITE_NAME} - Converter PDF Rekening Koran dan Faktur Pajak ke Excel Otomatis`,
    description: 'Convert PDF rekening koran otomatis ke Excel, faktur pajak, dan bukti potong pajak. Tanpa copy paste, hasil rapi & cepat. Cocok untuk staff accounting, pajak & finance. Coba gratis sekarang di Tools MAS Digital Converter.',
    url: SITE_URL,
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 675,
        type: 'image/webp'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image'
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        {/* Google tag GA4 (gtag.js) */}
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-7QJ92V4MRG" strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-7QJ92V4MRG');
          `}
        </Script>

        {/* JSON-LD Structured Data */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body className={`${geistSans.variable} ${jakarta.variable} font-sans antialiased`}>
        <RouterBridgeSync />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
