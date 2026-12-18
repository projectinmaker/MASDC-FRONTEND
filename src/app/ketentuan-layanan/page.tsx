import type { Metadata } from 'next'
import Navbar from '@/components/mas/navbar'
import Footer from '@/components/mas/footer'

const SITE_URL = 'https://tools.masconsulting.co.id'
const OG_IMAGE = 'https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/cover/mas-digital-converter-cover.webp'

export const metadata: Metadata = {
  title: 'Ketentuan Layanan',
  description:
    'Ketentuan layanan penggunaan MAS Digital Converter, termasuk hak, kewajiban, dan batasan tanggung jawab.',
  alternates: {
    canonical: `${SITE_URL}/ketentuan-layanan`,
  },
  openGraph: {
    locale: 'id_ID',
    type: 'website',
    siteName: 'MAS Digital Converter',
    title: 'Ketentuan Layanan - MAS Digital Converter',
    description:
      'Ketentuan layanan penggunaan MAS Digital Converter, termasuk hak, kewajiban, dan batasan tanggung jawab.',
    url: `${SITE_URL}/ketentuan-layanan`,
    images: [{ url: OG_IMAGE, width: 1200, height: 675, type: 'image/webp' }],
  },
  twitter: { card: 'summary_large_image' },
}

const sections = [
  {
    title: '1. Penerimaan Ketentuan',
    body: 'Dengan membuat akun dan menggunakan MAS Digital Converter, Anda menyetujui untuk terikat pada Ketentuan Layanan ini.',
  },
  {
    title: '2. Deskripsi Layanan',
    body: 'MAS Digital Converter menyediakan layanan konversi dokumen PDF (rekening koran, faktur pajak, bukti potong) menjadi format Excel secara otomatis berbasis web.',
  },
  {
    title: '3. Akun Pengguna',
    body: 'Anda bertanggung jawab menjaga kerahasiaan kredensial akun Anda. Setiap akun baru mendapatkan kuota konversi gratis sesuai ketentuan yang berlaku saat pendaftaran.',
  },
  {
    title: '4. Sistem Pembayaran',
    body: 'Layanan menggunakan sistem pay-per-use/pay-per-page. Saldo yang telah ditambahkan (top-up) digunakan untuk membayar biaya konversi sesuai tarif yang berlaku di platform.',
  },
  {
    title: '5. Batasan Penggunaan',
    body: 'Anda dilarang menggunakan layanan untuk mengunggah dokumen yang melanggar hukum, mengandung data pihak lain tanpa izin, atau untuk tujuan yang merugikan pihak ketiga.',
  },
  {
    title: '6. Batasan Tanggung Jawab',
    body: 'Kami berupaya menjaga akurasi hasil konversi setinggi mungkin, namun tidak menjamin hasil 100% bebas kesalahan. Pengguna disarankan memeriksa kembali hasil konversi sebelum digunakan untuk keperluan resmi/pelaporan.',
  },
  {
    title: '7. Perubahan Ketentuan',
    body: 'Kami dapat memperbarui Ketentuan Layanan ini sewaktu-waktu. Perubahan akan berlaku sejak dipublikasikan di halaman ini.',
  },
]

export default function KetentuanLayananPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <section className="bg-gradient-to-b from-white via-gray-50 to-brand-50 py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-dark mb-3">
              Ketentuan Layanan
            </h1>
            <p className="text-slate-500">
              Syarat dan ketentuan penggunaan MAS Digital Converter.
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
