import type { Metadata } from 'next'
import Navbar from '@/components/mas/navbar'
import Footer from '@/components/mas/footer'
import { Badge } from '@/components/ui/badge'

const SITE_URL = 'https://tools.masconsulting.co.id'
const OG_IMAGE = 'https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/cover/mas-digital-converter-cover.webp'

export const metadata: Metadata = {
  title: 'Tentang Kami',
  description:
    'Tentang MAS Digital Converter, platform berbasis web untuk membantu proses convert rekening koran otomatis, faktur pajak, dan bukti potong dari PDF ke Excel secara cepat, rapi, dan efisien.',
  keywords: [
    'tentang mas digital converter',
    'tools convert PDF ke Excel',
    'converter rekening koran',
    'converter faktur pajak',
    'converter bukti potong',
    'software accounting Indonesia',
    'tools finance admin',
  ],
  alternates: {
    canonical: `${SITE_URL}/tentang-kami`,
  },
  openGraph: {
    locale: 'id_ID',
    type: 'website',
    siteName: 'MAS Digital Converter',
    title: 'Tentang Kami - MAS Digital Converter',
    description:
      'Tentang MAS Digital Converter, platform berbasis web untuk membantu proses convert rekening koran otomatis, faktur pajak, dan bukti potong dari PDF ke Excel secara cepat, rapi, dan efisien.',
    url: `${SITE_URL}/tentang-kami`,
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 675,
        type: 'image/webp',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
  },
}

export default function TentangKamiPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <section className="bg-gradient-to-b from-white via-gray-50 to-brand-50 py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center animate-fade-up">
            <Badge className="mb-4 bg-brand-50 text-brand border-brand-100">
              About MAS Digital Converter
            </Badge>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-dark mb-4">
              Tentang Kami
            </h1>
            <p className="text-slate-500 max-w-2xl mx-auto">
              MAS Digital Converter hadir untuk membantu proses kerja accounting,
              finance, dan pajak menjadi lebih cepat, rapi, dan efisien melalui
              sistem konversi dokumen otomatis berbasis web.
            </p>
          </div>
        </section>

        <section className="bg-white py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-dark mb-3">
                Solusi Convert Dokumen Keuangan Lebih Praktis
              </h2>
              <p className="text-slate-600 leading-relaxed mb-4">
                MAS Digital Converter adalah platform digital yang dirancang untuk
                membantu pengguna mengubah dokumen keuangan dari format PDF menjadi
                Excel secara lebih cepat dan efisien. Kami memahami bahwa proses
                input manual sering memakan waktu, rawan kesalahan, dan menghambat
                pekerjaan operasional harian.
              </p>
              <p className="text-slate-600 leading-relaxed">
                Karena itu, kami menghadirkan layanan converter berbasis web yang
                praktis, tanpa perlu instalasi, dan dapat diakses kapan saja melalui
                browser. Fokus utama kami adalah membantu staff accounting, staff
                pajak, finance admin, konsultan pajak, hingga pelaku usaha yang rutin
                mengelola data keuangan dan dokumen administratif.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-8">
              <div>
                <h3 className="font-bold text-dark mb-2">Apa yang Kami Bantu</h3>
                <ul className="space-y-1.5 text-slate-600 text-sm list-disc list-inside">
                  <li>Convert rekening koran PDF menjadi Excel</li>
                  <li>Convert faktur pajak PDF menjadi Excel</li>
                  <li>Convert bukti potong PDF menjadi Excel</li>
                  <li>Merapikan hasil data agar siap dipakai untuk proses lanjutan</li>
                </ul>
              </div>
              <div>
                <h3 className="font-bold text-dark mb-2">Tujuan Kami</h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Membantu pengguna menghemat waktu kerja, mengurangi proses copy
                  paste manual, dan meningkatkan efisiensi dalam pengolahan dokumen
                  keuangan.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-dark mb-2">Kenapa MAS Digital Converter</h3>
                <ul className="space-y-1.5 text-slate-600 text-sm list-disc list-inside">
                  <li>Berbasis web dan mudah diakses</li>
                  <li>Tidak perlu instalasi software tambahan</li>
                  <li>Proses lebih cepat dibanding input manual</li>
                  <li>Hasil lebih rapi dan terstruktur</li>
                  <li>Cocok untuk kebutuhan rutin tim accounting, finance, dan pajak</li>
                </ul>
              </div>
              <div>
                <h3 className="font-bold text-dark mb-2">Siapa Pengguna Kami</h3>
                <ul className="space-y-1.5 text-slate-600 text-sm list-disc list-inside">
                  <li>Staff Accounting</li>
                  <li>Staff Pajak</li>
                  <li>Finance Admin</li>
                  <li>Konsultan Pajak</li>
                  <li>UMKM dan pelaku usaha</li>
                </ul>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-dark mb-2">Komitmen Kami</h3>
              <p className="text-slate-600 leading-relaxed">
                Kami berkomitmen untuk terus mengembangkan sistem yang lebih stabil,
                mudah digunakan, dan relevan dengan kebutuhan pengguna di lapangan.
                Bagi kami, teknologi bukan hanya soal fitur, tetapi soal membantu
                pekerjaan menjadi lebih sederhana dan lebih cepat selesai.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-gray-50 py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid sm:grid-cols-3 gap-8 text-center">
            <div>
              <h3 className="font-bold text-dark mb-2">Lebih Cepat</h3>
              <p className="text-slate-500 text-sm">
                Membantu mempercepat proses input dan pengolahan dokumen dibanding
                cara manual.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-dark mb-2">Lebih Rapi</h3>
              <p className="text-slate-500 text-sm">
                Hasil data lebih terstruktur sehingga lebih siap dipakai untuk
                proses kerja berikutnya.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-dark mb-2">Lebih Praktis</h3>
              <p className="text-slate-500 text-sm">
                Bisa digunakan langsung dari browser tanpa instalasi yang rumit.
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
