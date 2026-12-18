import type { Metadata } from 'next'
import Navbar from '@/components/mas/navbar'
import Footer from '@/components/mas/footer'

const SITE_URL = 'https://tools.masconsulting.co.id'
const OG_IMAGE = 'https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/cover/mas-digital-converter-cover.webp'

export const metadata: Metadata = {
  title: 'Kebijakan Privasi',
  description:
    'Kebijakan privasi MAS Digital Converter mengenai pengumpulan, penggunaan, dan perlindungan data pengguna.',
  alternates: {
    canonical: `${SITE_URL}/kebijakan-privasi`,
  },
  openGraph: {
    locale: 'id_ID',
    type: 'website',
    siteName: 'MAS Digital Converter',
    title: 'Kebijakan Privasi - MAS Digital Converter',
    description:
      'Kebijakan privasi MAS Digital Converter mengenai pengumpulan, penggunaan, dan perlindungan data pengguna.',
    url: `${SITE_URL}/kebijakan-privasi`,
    images: [{ url: OG_IMAGE, width: 1200, height: 675, type: 'image/webp' }],
  },
  twitter: { card: 'summary_large_image' },
}

const sections = [
  {
    title: '1. Data yang Kami Kumpulkan',
    body: 'Kami mengumpulkan data akun (nama, email, nomor telepon) saat Anda mendaftar, serta file PDF yang Anda unggah untuk keperluan konversi ke Excel.',
  },
  {
    title: '2. Penggunaan Data',
    body: 'Data akun digunakan untuk autentikasi, komunikasi terkait layanan, dan pengelolaan saldo/kuota konversi. File PDF hanya digunakan untuk proses konversi yang Anda minta.',
  },
  {
    title: '3. Keamanan & Penyimpanan File',
    body: 'File yang Anda unggah diproses secara otomatis dan dihapus dari server setelah proses konversi selesai. Kami tidak menyimpan salinan permanen dari isi dokumen finansial Anda.',
  },
  {
    title: '4. Pembagian Data ke Pihak Ketiga',
    body: 'Kami tidak menjual atau membagikan data pribadi Anda kepada pihak ketiga untuk kepentingan pemasaran. Data hanya dibagikan ke penyedia layanan pendukung (contoh: payment gateway) sebatas yang diperlukan untuk memproses transaksi.',
  },
  {
    title: '5. Hak Pengguna',
    body: 'Anda berhak meminta akses, perbaikan, atau penghapusan data pribadi Anda dengan menghubungi tim kami melalui WhatsApp atau email yang tercantum di halaman Kontak.',
  },
  {
    title: '6. Perubahan Kebijakan',
    body: 'Kebijakan ini dapat diperbarui dari waktu ke waktu. Perubahan akan diinformasikan melalui halaman ini.',
  },
]

export default function KebijakanPrivasiPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <section className="bg-gradient-to-b from-white via-gray-50 to-brand-50 py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-dark mb-3">
              Kebijakan Privasi
            </h1>
            <p className="text-slate-500">
              Komitmen kami dalam menjaga dan melindungi data pribadi Anda.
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
