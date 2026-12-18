'use client'

// Bagian statis landing page (desain V4). Markup & kelas CSS identik dengan file desain;
// hanya link/tombol yang disambungkan ke route aplikasi asli.

import Link from 'next/link'
import { LOGO, REGISTER_HREF, LOGIN_HREF, useLandingActions } from './landing-shared'
import { HeroDemo, HowItWorks, Calculator, FaqList, type DocKey } from './landing-interactive'


export function Hero({ doc, onDoc }: { doc: DocKey, onDoc: (doc: DocKey) => void }) {
  const { goRegister } = useLandingActions()
  return (
    <section className="hero-new" id="beranda">
      <svg aria-hidden="true" className="hero-wave" preserveAspectRatio="none" viewBox="0 0 850 790">
        <defs>
          <linearGradient id="waveRed" x1="0" x2="1" y1="1" y2="0">
            <stop stopColor="#ff9a9f" stopOpacity=".12" />
            <stop offset=".55" stopColor="#ff353e" />
            <stop offset="1" stopColor="#e9000b" />
          </linearGradient>
          <linearGradient id="wavePink" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#ffd6d9" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M200 230C400 10 580 15 850 85V790H0C350 580 80 420 200 230Z" fill="url(#wavePink)" />
        <path d="M455 160C620 40 720 15 850 13V600C710 640 640 640 500 600C300 540 220 565 0 710C160 440 300 260 455 160Z" fill="url(#waveRed)" />
        <path d="M0 685C210 555 300 560 493 603C655 640 750 632 850 578V790H0Z" fill="url(#waveRed)" opacity=".8" />
      </svg>
      <div className="hero-inner">
        <div className="hero-copy">
          <div className="eyebrow">
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M13 2 3 14h8l-1 8 11-12h-8l1-8z" />
            </svg>
            {" PDF to Excel Automation"}
          </div>
          <h1>
            Converter Rekening
            <br className="hero-line" />
            {" Koran dan Faktur"}
            <br className="hero-line" />
            {" Pajak"}
            <span>
              PDF to Excel
            </span>
          </h1>
          <p className="hero-desc">
            Konversi rekening koran, faktur pajak, dan bukti potong menjadi Excel siap olah. Tanpa input manual, tanpa instalasi.
          </p>
          <div className="benefits">
            <div className="benefit">
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="M13 2 3 14h8l-1 8 11-12h-8l1-8z" />
              </svg>
              <div>
                <strong>
                  Proses Cepat
                </strong>
                <small>
                  Hitungan detik
                </small>
              </div>
            </div>
            <div className="benefit">
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m12 2 10 6-10 6L2 8zm-10 10 10 6 10-6M2 16l10 6 10-6" />
              </svg>
              <div>
                <strong>
                  Hasil Rapi
                </strong>
                <small>
                  Siap diolah
                </small>
              </div>
            </div>
            <div className="benefit">
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="M12 2 3 6v6c0 5 4 8 9 10 5-2 9-5 9-10V6zM8 12l3 3 5-6" />
              </svg>
              <div>
                <strong>
                  Akses Praktis
                </strong>
                <small>
                  Via browser
                </small>
              </div>
            </div>
          </div>
          <div className="hero-actions">
            <a className="btn btn-red signup-link" href={REGISTER_HREF} onClick={goRegister}>
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <circle cx="9" cy="7" r="3" />
                <path d="M2 21v-3a7 7 0 0 1 14 0v3H2m17-12v8m-4-4h8" />
              </svg>
              {" Daftar Gratis – Bonus Rp10.000 "}
              <svg aria-hidden="true" className="arrow" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="M3 12h17m-7-7 7 7-7 7" />
              </svg>
            </a>
            <a className="btn btn-outline" href="#cara-kerja">
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <circle cx="12" cy="12" r="10" />
                <path d="m10 8 6 4-6 4z" />
              </svg>
              {" Lihat Demo"}
            </a>
          </div>
        </div>
        <HeroDemo doc={doc} onDoc={onDoc} />
      </div>
      <div className="bonus-wrap">
        <div className="bonus">
          <div className="bonus-title">
            <span className="gift-icon">
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <rect height="4" rx="1" width="18" x="3" y="8" />
                <path d="M5 12v10h14V12M12 8v14M12 8C4 8 5 1 9 3l3 5zm0 0c8 0 7-7 3-5z" />
              </svg>
            </span>
            Bonus Khusus Akun Perusahaan
          </div>
          <div className="bonus-item">
            <span className="check-icon">
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m5 12 4 4L19 6" />
              </svg>
            </span>
            {" MAS Cloud 5GB GRATIS"}
          </div>
          <div className="bonus-item">
            <span className="check-icon">
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m5 12 4 4L19 6" />
              </svg>
            </span>
            {" Coretax Bulk Download Extension"}
          </div>
        </div>
      </div>
    </section>
  )
}

export function FiturSection() {
  return (
    <section className="v2-section soft" id="fitur">
      <div className="v2-wrap">
        <div className="v2-head center">
          <span className="v2-kicker">
            Tantangan pekerjaan sehari-hari
          </span>
          <h2>
            Waktu Anda terlalu berharga
            <br className="desktop-break" />
            {" untuk "}
            <em>
              copy-paste data.
            </em>
          </h2>
          <p>
            Kurangi pekerjaan administratif berulang dan fokus pada analisis, rekonsiliasi, serta pelaporan keuangan.
          </p>
        </div>
        <div className="pain-grid">
          <article className="pain-card">
            <span className="v2-icon">
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            </span>
            <h3>
              Input data memakan waktu
            </h3>
            <p>
              Memindahkan transaksi dari PDF ke Excel satu per satu menyita waktu kerja.
            </p>
          </article>
          <article className="pain-card">
            <span className="v2-icon">
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="M10.3 4.2 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
                <path d="M12 9v4m0 3h.01" />
              </svg>
            </span>
            <h3>
              Risiko kesalahan input
            </h3>
            <p>
              Angka, tanggal, dan keterangan transaksi bisa keliru atau terlewat saat diinput manual.
            </p>
          </article>
          <article className="pain-card">
            <span className="v2-icon">
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <rect height="16" rx="2" width="18" x="3" y="5" />
                <path d="M7 3v4m10-4v4M3 10h18m-13 5h3m3 0h2" />
              </svg>
            </span>
            <h3>
              Closing bulanan tertunda
            </h3>
            <p>
              Rekonsiliasi dan penyusunan laporan terhambat ketika data belum siap diolah.
            </p>
          </article>
        </div>
        <div className="comparison">
          <div className="compare-label">
            <span>
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
              {" Cara manual"}
            </span>
            <span>
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m5 12 4 4L19 6" />
              </svg>
              {" Dengan MAS Digital Converter"}
            </span>
          </div>
          <div className="compare-row">
            <div>
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
              Copy-paste transaksi satu per satu
            </div>
            <div>
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m5 12 4 4L19 6" />
              </svg>
              Ekstraksi data PDF secara otomatis
            </div>
          </div>
          <div className="compare-row">
            <div>
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
              Input manual yang berulang
            </div>
            <div>
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m5 12 4 4L19 6" />
              </svg>
              Data Excel terstruktur, siap diperiksa
            </div>
          </div>
          <div className="compare-row">
            <div>
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
              Risiko salah ketik dan data terlewat
            </div>
            <div>
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m5 12 4 4L19 6" />
              </svg>
              Mengurangi kesalahan input manual
            </div>
          </div>
          <div className="compare-row">
            <div>
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
              Persiapan data sebelum rekonsiliasi
            </div>
            <div>
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="m5 12 4 4L19 6" />
              </svg>
              Fokus pada pengecekan dan analisis
            </div>
          </div>
        </div>
        <p className="v2-note center">
          Hasil konversi tetap perlu diperiksa sebelum digunakan untuk pelaporan.
        </p>
      </div>
    </section>
  )
}

export function DokumenSection({ onPreviewDoc }: { onPreviewDoc: (doc: DocKey) => void }) {
  const { goRegister } = useLandingActions()
  return (
    <section className="v2-section white" id="dokumen">
      <div className="v2-wrap">
        <div className="v2-head center">
          <span className="v2-kicker">
            Dokumen & fitur
          </span>
          <h2>
            {"Satu platform untuk "}
            <em>
              dokumen keuangan.
            </em>
          </h2>
          <p>
            Pilih jenis dokumen yang Anda butuhkan. Ubah PDF menjadi Excel yang terstruktur, tanpa instalasi software tambahan.
          </p>
        </div>
        <div className="doc-grid">
          <article className="doc-card doc-feature">
            <div className="doc-card-top">
              <span className="v2-icon">
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="m3 9 9-6 9 6H3Zm2 11h14M3 22h18M7 10v8m5-8v8m5-8v8" />
                </svg>
              </span>
              <span className="doc-type">
                PDF → Excel
              </span>
            </div>
            <h3>
              Rekening Koran
            </h3>
            <p>
              Ubah mutasi rekening menjadi tabel transaksi yang siap digunakan untuk rekonsiliasi.
            </p>
            <div className="bank-list">
              <span>
                BCA
              </span>
              <span>
                BNI
              </span>
              <span>
                BRI
              </span>
              <span>
                Mandiri
              </span>
            </div>
            <div className="doc-bottom">
              <span>
                Rp1.000 / halaman
              </span>
              <a href="#beranda" onClick={(e) => { e.preventDefault(); onPreviewDoc("rk") }}>
                {"Lihat contoh "}
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="M4 12h15m-6-6 6 6-6 6" />
                </svg>
              </a>
            </div>
          </article>
          <article className="doc-card">
            <div className="doc-card-top">
              <span className="v2-icon">
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                  <path d="M14 3v5h5M8 12h6m-6 4h6" />
                </svg>
              </span>
              <span className="doc-type">
                PDF → Excel
              </span>
            </div>
            <h3>
              Faktur Pajak
            </h3>
            <p>
              Ekstrak informasi faktur pajak ke Excel dengan susunan kolom yang terstruktur.
            </p>
            <div className="doc-bottom">
              <span>
                Rp1.000 / halaman
              </span>
              <a href="#beranda" onClick={(e) => { e.preventDefault(); onPreviewDoc("fp") }}>
                {"Lihat contoh "}
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="M4 12h15m-6-6 6 6-6 6" />
                </svg>
              </a>
            </div>
          </article>
          <article className="doc-card">
            <div className="doc-card-top">
              <span className="v2-icon">
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="m5 19 14-14" />
                  <circle cx="7" cy="7" r="3" />
                  <circle cx="17" cy="17" r="3" />
                </svg>
              </span>
              <span className="doc-type">
                PDF → Excel
              </span>
            </div>
            <h3>
              Bukti Potong
            </h3>
            <p>
              Rekap data bukti pemotongan pajak dalam format spreadsheet yang mudah diolah.
            </p>
            <div className="doc-bottom">
              <span>
                Rp1.000 / halaman
              </span>
              <a href="#beranda" onClick={(e) => { e.preventDefault(); onPreviewDoc("bp") }}>
                {"Lihat contoh "}
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="M4 12h15m-6-6 6 6-6 6" />
                </svg>
              </a>
            </div>
          </article>
          <article className="doc-card">
            <div className="doc-card-top">
              <span className="v2-icon">
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M8 16l1-4 9-9 3 3-9 9-4 1Z" />
                </svg>
              </span>
              <span className="doc-type">
                Penamaan file
              </span>
            </div>
            <h3>
              Rename Faktur Pajak
            </h3>
            <p>
              Rapikan nama file faktur pajak agar lebih mudah dicari dan dikelola.
            </p>
            <div className="doc-bottom">
              <span>
                Rp100 / file
              </span>
              <a className="signup-link" href={REGISTER_HREF} onClick={goRegister}>
                {"Coba fitur "}
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="M4 12h15m-6-6 6 6-6 6" />
                </svg>
              </a>
            </div>
          </article>
        </div>
        <div className="mini-benefits">
          <div>
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <rect height="13" rx="2" width="18" x="3" y="4" />
              <path d="M8 21h8m-4-4v4" />
            </svg>
            <div>
              <strong>
                Tanpa instalasi
              </strong>
              <small>
                Langsung dari browser
              </small>
            </div>
          </div>
          <div>
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <rect height="18" rx="2" width="18" x="3" y="3" />
              <path d="M3 9h18M9 3v18m-6-6h18" />
            </svg>
            <div>
              <strong>
                Excel terstruktur
              </strong>
              <small>
                Mudah diperiksa dan diolah
              </small>
            </div>
          </div>
          <div>
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="m13 2-9 12h7l-1 8 10-13h-8l1-7Z" />
            </svg>
            <div>
              <strong>
                Proses otomatis
              </strong>
              <small>
                Kurangi pekerjaan berulang
              </small>
            </div>
          </div>
          <div>
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="m5 12 4 4L19 6" />
            </svg>
            <div>
              <strong>
                Minim input manual
              </strong>
              <small>
                Bantu kurangi salah ketik
              </small>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function HowSection() {
  return (
    <section className="v2-section soft" id="cara-kerja">
      <span id="demo" aria-hidden="true" style={{ position: "absolute" }} />
      <div className="v2-wrap">
        <div className="v2-head">
          <span className="v2-kicker">
            Cara kerja
          </span>
          <h2>
            {"Tiga langkah. "}
            <em>
              Lebih praktis.
            </em>
          </h2>
          <p>
            Tidak perlu proses yang rumit. Mulai dari PDF dan lanjutkan pekerjaan Anda di Excel.
          </p>
        </div>
        <HowItWorks />
        <p className="v2-note demo-caption">
          Demo ini menggunakan data contoh, bukan proses konversi file sungguhan.
        </p>
      </div>
    </section>
  )
}

export function HargaSection() {
  const { goRegister } = useLandingActions()
  return (
    <section className="v2-section white" id="harga">
      <div className="v2-wrap">
        <div className="v2-head center">
          <span className="v2-kicker">
            Harga transparan
          </span>
          <h2>
            {"Bayar sesuai "}
            <em>
              pemakaian.
            </em>
          </h2>
          <p>
            Tidak ada biaya langganan bulanan. Gunakan saldo sesuai kebutuhan konversi Anda.
          </p>
        </div>
        <div className="pricing-grid">
          <article className="price-card">
            <span className="v2-kicker">
              Tarif konversi
            </span>
            <div className="price-big">
              {"Rp1.000 "}
              <small>
                / halaman
              </small>
            </div>
            <p>
              Tarif berlaku untuk jenis dokumen konversi yang didukung.
            </p>
            <div className="price-divider" />
            <ul className="tick-list">
              <li>
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="m5 12 4 4L19 6" />
                </svg>
                Rekening koran BCA, BNI, BRI, dan Mandiri
              </li>
              <li>
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="m5 12 4 4L19 6" />
                </svg>
                Faktur pajak dan bukti potong pajak
              </li>
              <li>
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="m5 12 4 4L19 6" />
                </svg>
                Rename faktur pajak Rp100 per file
              </li>
              <li>
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="m5 12 4 4L19 6" />
                </svg>
                Top-up melalui QRIS, mulai Rp10.000
              </li>
              <li>
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="m5 12 4 4L19 6" />
                </svg>
                Saldo dikembalikan otomatis jika konversi gagal
              </li>
            </ul>
            <a className="v2-btn signup-link" href={REGISTER_HREF} onClick={goRegister}>
              Daftar Gratis – Bonus Rp10.000
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="M4 12h15m-6-6 6 6-6 6" />
              </svg>
            </a>
            <small className="v2-note">
              Bonus saldo untuk akun baru.
            </small>
          </article>
          <Calculator />
        </div>
        <div className="business-perks">
          <span className="v2-icon">
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <rect height="4" rx="1" width="18" x="3" y="8" />
              <path d="M5 12v9h14v-9M12 8v13M12 8H8a2.5 2.5 0 1 1 2.5-2.5L12 8Zm0 0h4a2.5 2.5 0 1 0-2.5-2.5L12 8Z" />
            </svg>
          </span>
          <div>
            <h3>
              Bonus khusus akun perusahaan
            </h3>
            <p>
              Dapatkan manfaat tambahan untuk kebutuhan operasional bisnis.
            </p>
          </div>
          <div className="perk">
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M7 18a5 5 0 1 1 .7-10A6 6 0 0 1 19 10a4 4 0 0 1 0 8Z" />
            </svg>
            {" MAS Cloud 5GB gratis"}
          </div>
          <div className="perk">
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M12 3v13m-5-5 5 5 5-5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
            </svg>
            {" Coretax Bulk Download Extension"}
          </div>
        </div>
      </div>
    </section>
  )
}

export function FaqSection() {
  return (
    <section className="v2-section soft" id="faq">
      <div className="v2-wrap">
        <div className="faq-grid">
          <div>
            <div className="v2-head">
              <span className="v2-kicker">
                FAQ
              </span>
              <h2>
                Ada yang ingin
                <br />
                {" Anda "}
                <em>
                  ketahui?
                </em>
              </h2>
              <p>
                Temukan jawaban atas pertanyaan seputar layanan, tarif, saldo, dan dokumen.
              </p>
            </div>
            <div className="faq-contact">
              <span className="v2-icon">
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01" />
                </svg>
              </span>
              <h3>
                Belum menemukan jawabannya?
              </h3>
              <p>
                Tim kami siap membantu.
              </p>
              <a href="https://wa.me/6281112536782" rel="noopener" target="_blank">
                {"Hubungi tim kami "}
                <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                  <path d="M4 12h15m-6-6 6 6-6 6" />
                </svg>
              </a>
            </div>
          </div>
          <FaqList />
        </div>
      </div>
    </section>
  )
}

export function BantuanSection() {
  return (
    <section className="v2-section white" id="bantuan">
      <span id="kontak" aria-hidden="true" style={{ position: "absolute" }} />
      <div className="v2-wrap">
        <div className="support-grid">
          <div className="v2-head">
            <span className="v2-kicker">
              Bantuan
            </span>
            <h2>
              {"Kami siap "}
              <em>
                membantu.
              </em>
            </h2>
            <p>
              Punya pertanyaan atau kendala saat menggunakan layanan? Hubungi tim kami.
            </p>
          </div>
          <a className="support-card" href="https://wa.me/6281112536782" rel="noopener" target="_blank">
            <span className="v2-icon">
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="M21 11a9 9 0 0 1-9 9 9 9 0 0 1-4-.9L3 21l1.9-5A9 9 0 1 1 21 11Z" />
                <path d="M8 11h.01m4 0h.01m4 0h.01" />
              </svg>
            </span>
            <span>
              <small>
                WhatsApp
              </small>
              <strong>
                0811 1253 6782
              </strong>
            </span>
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M4 12h15m-6-6 6 6-6 6" />
            </svg>
          </a>
          <a className="support-card" href="mailto:adm.masdigital@gmail.com">
            <span className="v2-icon">
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <rect height="14" rx="2" width="18" x="3" y="5" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            </span>
            <span>
              <small>
                Email
              </small>
              <strong>
                adm.masdigital@gmail.com
              </strong>
            </span>
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M4 12h15m-6-6 6 6-6 6" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  )
}

export function MulaiSection() {
  const { goRegister } = useLandingActions()
  return (
    <section className="v2-section closing" id="mulai">
      <div className="v2-wrap">
        <div className="closing-panel">
          <div>
            <span className="closing-kicker">
              Mulai dengan akun gratis
            </span>
            <h2>
              Kurangi input manual.
              <br />
              Mulai bekerja lebih efisien.
            </h2>
            <p>
              Daftar sekarang dan dapatkan bonus saldo Rp10.000 untuk mencoba konversi dokumen Anda.
            </p>
          </div>
          <div className="closing-action">
            <a className="v2-btn signup-link white-btn" href={REGISTER_HREF} onClick={goRegister}>
              Daftar Gratis Sekarang
              <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                <path d="M4 12h15m-6-6 6 6-6 6" />
              </svg>
            </a>
            <span>
              Tanpa biaya langganan bulanan.
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Footer({ onPreviewDoc }: { onPreviewDoc: (doc: DocKey) => void }) {
  return (
    <footer className="v2-footer">
      <div className="v2-wrap">
        <div className="footer-grid">
          <div className="footer-brand">
            <a href="#beranda">
              <img alt="MAS Digital Converter" src={LOGO} />
            </a>
            <p>
              Otomasi konversi dokumen keuangan dan perpajakan dari PDF ke Excel untuk membantu pekerjaan Anda.
            </p>
          </div>
          <div>
            <h3>
              Produk
            </h3>
            <a href="#beranda" onClick={(e) => { e.preventDefault(); onPreviewDoc("rk") }}>
              Rekening Koran (BCA, BNI, BRI, Mandiri)
            </a>
            <a href="#beranda" onClick={(e) => { e.preventDefault(); onPreviewDoc("fp") }}>
              Faktur Pajak ke Excel
            </a>
            <a href="#beranda" onClick={(e) => { e.preventDefault(); onPreviewDoc("bp") }}>
              Bukti Potong ke Excel
            </a>
            <a href="#dokumen">
              Rename Faktur Pajak
            </a>
          </div>
          <div>
            <h3>
              Bantuan
            </h3>
            <a href="#cara-kerja">
              Cara kerja
            </a>
            <a href="#harga">
              Harga
            </a>
            <a href="#faq">
              FAQ
            </a>
            <a href="#bantuan">
              Kontak
            </a>
          </div>
          <div>
            <h3>
              Informasi
            </h3>
            <Link href="/tentang-kami">Tentang kami</Link>
            <Link href="/kebijakan-privasi">Kebijakan privasi</Link>
            <Link href="/ketentuan-layanan">Ketentuan layanan</Link>
            <Link href="/kebijakan-pengembalian-dana">Kebijakan pengembalian dana</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © 2026 MAS Digital Converter
          </span>
          <a href="#beranda">
            Kembali ke atas ↑
          </a>
        </div>
      </div>
    </footer>
  )
}
