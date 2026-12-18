'use client'

// Bagian interaktif landing page (demo dokumen di hero, langkah cara kerja, kalkulator harga, FAQ).

import { useState } from 'react'

export type DocKey = 'rk' | 'fp' | 'bp'

// Data contoh untuk demo di hero (bukan data nyata).
const DOCS: Record<DocKey, { file: string; pages: string; heads: string[]; rows: string[][] }> = {
  rk: { file: 'rekening-koran-bca.pdf', pages: '3 halaman', heads: ['Tanggal', 'Keterangan', 'Mutasi', 'Jenis'], rows: [['2026/06/01', 'Transfer Masuk', '15.000.000', 'Kredit'], ['2026/06/02', 'Pembayaran', '-3.500.000', 'Debit'], ['2026/06/03', 'Transfer Keluar', '-7.200.000', 'Debit']] },
  fp: { file: 'faktur-pajak-keluaran.pdf', pages: '1 halaman', heads: ['No. Faktur', 'Pembeli', 'DPP', 'PPN'], rows: [['0100000001', 'PT Contoh Abadi', '10.000.000', '1.100.000'], ['0100000002', 'CV Contoh Jaya', '4.500.000', '495.000'], ['0100000003', 'PT Contoh Makmur', '22.000.000', '2.420.000']] },
  bp: { file: 'bukti-potong-pph23.pdf', pages: '1 halaman', heads: ['No. Bukti', 'Jenis PPh', 'Bruto', 'PPh dipotong'], rows: [['BP-0001', 'PPh 23', '5.000.000', '100.000'], ['BP-0002', 'PPh 23', '12.000.000', '240.000'], ['BP-0003', 'PPh 4(2)', '30.000.000', '900.000']] }
}

const svgProps = { 'aria-hidden': true, width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export function HeroDemo({ doc, onDoc }: { doc: DocKey; onDoc: (doc: DocKey) => void }) {
  const d = DOCS[doc]
  return (
    <div className="demo-window">
      <div className="demo-body">
        <div aria-label="Jenis dokumen" className="doc-tabs" role="group">
          <button aria-pressed={doc === 'rk'} className="doc-tab" data-doc="rk" type="button" onClick={() => onDoc('rk')}>
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="m2 8 10-6 10 6H2zm3 2v9m5-9v9m4-9v9m5-9v9M2 22h20" />
            </svg>
            Rekening Koran
          </button>
          <button aria-pressed={doc === 'fp'} className="doc-tab" data-doc="fp" type="button" onClick={() => onDoc('fp')}>
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M5 2h9l5 5v15H5zm9 0v6h5M8 12h8m-8 4h8" />
            </svg>
            Faktur Pajak
          </button>
          <button aria-pressed={doc === 'bp'} className="doc-tab" data-doc="bp" type="button" onClick={() => onDoc('bp')}>
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <circle cx="6" cy="6" r="3" />
              <circle cx="6" cy="18" r="3" />
              <path d="m8 8 13 13M8 16 21 3" />
            </svg>
            Bukti Potong
          </button>
        </div>
        <div className="demo-content">
          <div className="pdf-preview">
            <div className="pdf-info">
              <span className="pdf-file">
                PDF
              </span>
              <div>
                <strong>{d.file}</strong>
                <small>{d.pages}</small>
              </div>
            </div>
            <div className="pdf-lines">
              <div className="skeleton" style={{width: "98%"}} />
              <div className="skeleton" style={{width: "76%"}} />
              <div className="skeleton" style={{width: "90%"}} />
              <div className="skeleton" style={{width: "55%"}} />
            </div>
            <div className="conversion-art">
              <svg aria-hidden="true" viewBox="0 0 90 106">
                <path d="M10 4H58L82 28V97Q82 102 77 102H10Q5 102 5 97V9Q5 4 10 4Z" fill="#fff" stroke="#d6000c" strokeWidth="4" transform="rotate(-8 45 53)" />
                <path d="M55 4V29H80" fill="#ffe9e9" stroke="#d6000c" strokeWidth="3" transform="rotate(-8 45 53)" />
                <rect fill="#d9000b" height="34" rx="5" transform="rotate(-8 45 53)" width="69" x="4" y="53" />
                <text fill="white" fontSize="23" fontWeight="800" textAnchor="middle" transform="rotate(-8 45 53)" x="38" y="76">
                  PDF
                </text>
              </svg>
              <svg className="convert-arrow" viewBox="0 0 74 45">
                <path d="M3 31Q19 10 46 12V1L71 22 46 44V32Q21 27 3 37Z" />
              </svg>
              <svg aria-hidden="true" viewBox="0 0 96 106">
                <rect fill="#0aab58" height="96" rx="7" transform="rotate(5 56 53)" width="70" x="21" y="5" />
                <path d="M48 6h35v23H48z" fill="#21d97c" />
                <path d="M48 29h35v24H48z" fill="#15c466" />
                <path d="M48 53h35v23H48z" fill="#07994c" />
                <path d="M48 76h35v23H48z" fill="#057339" />
                <rect fill="#087b3b" height="55" rx="5" transform="rotate(5 30 53)" width="55" x="3" y="26" />
                <text fill="white" fontSize="40" fontWeight="750" textAnchor="middle" x="30" y="65">
                  X
                </text>
              </svg>
            </div>
          </div>
          <div>
            <div className="sheet-card">
              <div className="sheet-head">
                <b>
                  <span style={{background: "white", color: "#00873d", padding: "0 5px", borderRadius: "3px"}}>
                    X
                  </span>
                  {" Hasil Excel"}
                </b>
                <small>
                  <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                  {" Data rapi & siap olah"}
                </small>
              </div>
              <div className="sheet-wrap">
                <table className="sheet">
                  <thead>
                    <tr>
                      <th>{d.heads[0]}</th>
                      <th>{d.heads[1]}</th>
                      <th>{d.heads[2]}</th>
                      <th>{d.heads[3]}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.rows.map((row) => (
                      <tr key={row[0]}>
                        {row.map((v, i) => (
                          <td key={i}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="sheet-note">
              Data contoh untuk ilustrasi.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

const WALK_STEPS = [
  <div className="walk-upload" key="0">
    <span className="v2-icon">
      <svg {...svgProps}>
        <path d="M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5" />
      </svg>
    </span>
    <strong>Unggah dokumen PDF</strong>
    <small>Contoh: rekening-koran-bca.pdf</small>
    <small>3 halaman · Data contoh</small>
  </div>,
  <div key="1">
    <div className="walk-file">
      <span className="v2-icon">
        <svg {...svgProps}>
          <path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
          <path d="M14 3v5h5M8 12h6m-6 4h6" />
        </svg>
      </span>
      <span>rekening-koran-bca.pdf</span>
      <span>3 halaman</span>
    </div>
    <strong>Ekstraksi data transaksi</strong>
    <div className="progress-track">
      <span></span>
    </div>
    <div className="walk-status">
      <span>Ilustrasi proses konversi</span>
      <span>76%</span>
    </div>
  </div>,
  <div key="2">
    <div className="download-preview">
      <svg {...svgProps}>
        <path d="m5 12 4 4L19 6" />
      </svg>{' '}
      Hasil Excel — contoh
    </div>
    <table className="walk-table">
      <thead>
        <tr>
          <th>Tanggal</th>
          <th>Keterangan</th>
          <th>Mutasi (Rp)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>01/06/2026</td>
          <td>Transfer masuk</td>
          <td>15.000.000</td>
        </tr>
        <tr>
          <td>02/06/2026</td>
          <td>Pembayaran</td>
          <td>-3.500.000</td>
        </tr>
      </tbody>
    </table>
    <span className="v2-note">Ilustrasi hasil konversi. Tidak ada file yang diunggah.</span>
  </div>
]

export function HowItWorks() {
  const [step, setStep] = useState(0)
  return (
    <div className="how-grid">
      <div className="step-list">
        <button aria-pressed={step === 0} className="step-item" data-step="0" type="button" onClick={() => setStep(0)}>
          <span className="step-number">
            01
          </span>
          <span>
            <strong>
              Unggah PDF
            </strong>
            <small>
              Pilih jenis dokumen, lalu unggah file PDF Anda.
            </small>
          </span>
          <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
            <path d="M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5" />
          </svg>
        </button>
        <button aria-pressed={step === 1} className="step-item" data-step="1" type="button" onClick={() => setStep(1)}>
          <span className="step-number">
            02
          </span>
          <span>
            <strong>
              Konversi otomatis
            </strong>
            <small>
              Sistem mengekstrak data dari dokumen yang didukung.
            </small>
          </span>
          <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
            <path d="m13 2-9 12h7l-1 8 10-13h-8l1-7Z" />
          </svg>
        </button>
        <button aria-pressed={step === 2} className="step-item" data-step="2" type="button" onClick={() => setStep(2)}>
          <span className="step-number">
            03
          </span>
          <span>
            <strong>
              Unduh Excel
            </strong>
            <small>
              Unduh hasilnya, periksa data, lalu lanjutkan pekerjaan.
            </small>
          </span>
          <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
            <path d="M12 3v13m-5-5 5 5 5-5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
          </svg>
        </button>
      </div>
      <div className="walkthrough">
        <div className="walk-head">
          <span className="walk-dots">
            <i />
            <i />
            <i />
          </span>
          <span>
            Demo MAS Digital Converter
          </span>
          <span>
            Simulasi
          </span>
        </div>
        <div className="walk-body" id="walk-body">
          {WALK_STEPS[step]}
        </div>
        <div className="walk-bottom">
          <span id="walk-counter">Langkah {step + 1} dari 3</span>
          <button className="v2-btn" id="walk-next" type="button" onClick={() => setStep((step + 1) % 3)}>
            {step === 2 ? 'Ulangi demo ' : 'Lanjutkan '}
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M4 12h15m-6-6 6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}

const PRICE_PER_PAGE = 1000
const clampPages = (v: number) => Math.min(100000, Math.max(1, Math.floor(Number(v) || 1)))

export function Calculator() {
  const [raw, setRaw] = useState('50')
  const n = clampPages(Number(raw))
  const total = 'Rp' + (n * PRICE_PER_PAGE).toLocaleString('id-ID')
  return (
    <article className="calculator">
      <div className="calc-title">
        <span className="v2-icon">
          <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
            <rect height="18" rx="2" width="18" x="3" y="3" />
            <path d="M3 9h18M9 3v18m-6-6h18" />
          </svg>
        </span>
        <div>
          <h3>
            Hitung estimasi biaya
          </h3>
          <p>
            Sesuaikan dengan jumlah halaman Anda.
          </p>
        </div>
      </div>
      <label htmlFor="page-count">
        Jumlah halaman
      </label>
      <div className="count-field">
        <button aria-label="Kurangi halaman" id="minus" type="button" onClick={() => setRaw(String(clampPages(n - 1)))}>
          −
        </button>
        <input id="page-count" max="100000" min="1" step="1" type="number" value={raw} onChange={(e) => setRaw(e.target.value)} onBlur={() => setRaw(String(n))} />
        <button aria-label="Tambah halaman" id="plus" type="button" onClick={() => setRaw(String(clampPages(n + 1)))}>
          +
        </button>
      </div>
      <div className="preset-row">
        <button aria-pressed={n === 10} className="calc-preset" data-pages="10" type="button" onClick={() => setRaw('10')}>
          10 hlm
        </button>
        <button aria-pressed={n === 50} className="calc-preset" data-pages="50" type="button" onClick={() => setRaw('50')}>
          50 hlm
        </button>
        <button aria-pressed={n === 100} className="calc-preset" data-pages="100" type="button" onClick={() => setRaw('100')}>
          100 hlm
        </button>
        <button aria-pressed={n === 500} className="calc-preset" data-pages="500" type="button" onClick={() => setRaw('500')}>
          500 hlm
        </button>
      </div>
      <div className="calc-rate">
        <span>
          Tarif per halaman
        </span>
        <strong>
          Rp1.000
        </strong>
      </div>
      <div className="calc-total">
        <span>
          Estimasi biaya konversi
        </span>
        <strong aria-live="polite" id="price-result">{total}</strong>
      </div>
      <small className="v2-note">
        Estimasi sebelum penggunaan bonus saldo.
      </small>
    </article>
  )
}

export function FaqList() {
  // Hanya satu pertanyaan yang terbuka dalam satu waktu.
  const [openIdx, setOpenIdx] = useState<number | null>(null)
  return (
    <div className="faq-list">
      <details open={openIdx === 0} onToggle={(e) => { if (e.currentTarget.open) setOpenIdx(0); else if (openIdx === 0) setOpenIdx(null) }}>
        <summary>
          Berapa biaya konversi per halaman?
          <span className="faq-plus">
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
        </summary>
        <p>
          Tarif konversi adalah Rp1.000 per halaman untuk rekening koran, faktur pajak, dan bukti potong yang didukung. Fitur rename faktur pajak dikenakan Rp100 per file.
        </p>
      </details>
      <details open={openIdx === 1} onToggle={(e) => { if (e.currentTarget.open) setOpenIdx(1); else if (openIdx === 1) setOpenIdx(null) }}>
        <summary>
          Apakah ada biaya langganan bulanan?
          <span className="faq-plus">
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
        </summary>
        <p>
          Tidak ada. Anda membayar sesuai jumlah halaman yang dikonversi.
        </p>
      </details>
      <details open={openIdx === 2} onToggle={(e) => { if (e.currentTarget.open) setOpenIdx(2); else if (openIdx === 2) setOpenIdx(null) }}>
        <summary>
          Bagaimana jika konversi gagal?
          <span className="faq-plus">
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
        </summary>
        <p>
          Saldo dikembalikan secara otomatis jika proses konversi gagal.
        </p>
      </details>
      <details open={openIdx === 3} onToggle={(e) => { if (e.currentTarget.open) setOpenIdx(3); else if (openIdx === 3) setOpenIdx(null) }}>
        <summary>
          Apa bonus untuk akun baru?
          <span className="faq-plus">
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
        </summary>
        <p>
          Akun baru mendapatkan bonus saldo Rp10.000. Akun perusahaan juga mendapatkan MAS Cloud 5GB dan Coretax Bulk Download Extension.
        </p>
      </details>
      <details open={openIdx === 4} onToggle={(e) => { if (e.currentTarget.open) setOpenIdx(4); else if (openIdx === 4) setOpenIdx(null) }}>
        <summary>
          Bagaimana cara top-up saldo?
          <span className="faq-plus">
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
        </summary>
        <p>
          Top-up dapat dilakukan melalui QRIS dengan nominal mulai dari Rp10.000.
        </p>
      </details>
      <details open={openIdx === 5} onToggle={(e) => { if (e.currentTarget.open) setOpenIdx(5); else if (openIdx === 5) setOpenIdx(null) }}>
        <summary>
          Bagaimana file PDF saya dikelola?
          <span className="faq-plus">
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
        </summary>
        <p>
          Untuk informasi mengenai penyimpanan, akses, dan penghapusan dokumen, silakan hubungi tim MAS Digital sebelum mengunggah dokumen sensitif.
        </p>
      </details>
      <details open={openIdx === 6} onToggle={(e) => { if (e.currentTarget.open) setOpenIdx(6); else if (openIdx === 6) setOpenIdx(null) }}>
        <summary>
          Apa perbedaan akun Individu dan Perusahaan?
          <span className="faq-plus">
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
        </summary>
        <p>
          Akun perusahaan mendapat manfaat tambahan berupa MAS Cloud 5GB dan Coretax Bulk Download Extension. Hubungi tim kami untuk detail lainnya.
        </p>
      </details>
      <details open={openIdx === 7} onToggle={(e) => { if (e.currentTarget.open) setOpenIdx(7); else if (openIdx === 7) setOpenIdx(null) }}>
        <summary>
          Format PDF apa yang didukung?
          <span className="faq-plus">
            <svg aria-hidden="true" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="24">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
        </summary>
        <p>
          Rekening koran PDF BCA, BNI, BRI, dan Mandiri, faktur pajak, serta bukti potong pajak. Untuk memastikan dukungan PDF hasil scan, silakan hubungi tim kami.
        </p>
      </details>
    </div>
  )
}
