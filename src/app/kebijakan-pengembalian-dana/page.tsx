import type { Metadata } from 'next'
import Navbar from '@/components/mas/navbar'
import Footer from '@/components/mas/footer'

const SITE_URL = 'https://tools.masconsulting.co.id'
const OG_IMAGE = 'https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/cover/mas-digital-converter-cover.webp'

export const metadata: Metadata = {
  title: 'Kebijakan Pengembalian Dana',
  description:
    'Kebijakan pengembalian dana (refund) untuk saldo dan transaksi di MAS Digital Converter.',
  alternates: {
    canonical: `${SITE_URL}/kebijakan-pengembalian-dana`,
  },
  openGraph: {
    locale: 'id_ID',
    type: 'website',
    siteName: 'MAS Digital Converter',
    title: 'Kebijakan Pengembalian Dana - MAS Digital Converter',
    description:
      'Kebijakan pengembalian dana (refund) untuk saldo dan transaksi di MAS Digital Converter.',
    url: `${SITE_URL}/kebijakan-pengembalian-dana`,
    images: [{ url: OG_IMAGE, width: 1200, height: 675, type: 'image/webp' }],
  },
  twitter: { card: 'summary_large_image' },
}

const sections = [
  {
    title: '1. Auto-Refund Kegagalan Konversi',
    body: 'Jika proses konversi gagal karena kesalahan sistem (misalnya format PDF tidak dapat diproses oleh sistem kami), saldo yang telah terpotong akan dikembalikan secara otomatis (auto-refund) ke saldo akun Anda.',
  },
  {
    title: '2. Top-Up Saldo',
    body: 'Saldo yang sudah berhasil ditambahkan (top-up) melalui QRIS bersifat non-refundable dalam bentuk uang tunai, kecuali terjadi kesalahan sistem pada sisi kami saat proses top-up (contoh: saldo tidak masuk padahal pembayaran berhasil).',
  },
  {
    title: '3. Kesalahan Input Pengguna',
    body: 'Kami tidak dapat memproses refund untuk kegagalan yang disebabkan oleh kesalahan pengguna, seperti mengunggah dokumen yang salah atau bukan dokumen digital asli (hasil scan/foto).',
  },
  {
    title: '4. Cara Mengajukan Refund',
    body: 'Jika Anda mengalami masalah transaksi yang menurut Anda perlu ditinjau, silakan hubungi tim kami melalui WhatsApp atau email pada halaman Kontak dengan menyertakan bukti transaksi.',
  },
  {
    title: '5. Waktu Proses',
    body: 'Pengajuan refund akan kami tinjau dan proses dalam waktu kerja yang wajar setelah laporan diterima dan diverifikasi.',
  },
]

export default function KebijakanPengembalianDanaPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <section className="bg-gradient-to-b from-white via-gray-50 to-brand-50 py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-dark mb-3">
              Kebijakan Pengembalian Dana
            </h1>
            <p className="text-slate-500">
              Ketentuan refund saldo dan transaksi di MAS Digital Converter.
            </p>
          </div>
        </section>
        <section className="bg-white py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            {sections.map((s) => (
              <div key={s.title}>
                <h2 className="font-bold text-dark mb-2">{s.title}</h2>
                <p className="text-slate-600 leading-relaxed text-sm">{s.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
