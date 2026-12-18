'use client'

// Dashboard user — desain V4. Tampilan mengikuti file desain (kelas CSS identik, ter-scope ke .mas-dash),
// sedangkan data & logika tetap memakai yang asli: auth store, /api/user/profile, /api/wallet/transactions,
// /api/convert/history, /api/tools, /api/user/bonus, serta navigate() ke halaman converter & top-up.

import { useState, useEffect, useCallback, useRef, type MouseEvent, type ReactNode } from 'react'
import './dashboard.css'
import { useAuthStore } from '@/lib/auth-store'
import { useAppStore, formatRupiah, type ToolInfo, type TransactionLog, type ConvertLog } from '@/lib/store'
import { apiGet, ApiError } from '@/lib/api'
import { ICON_SPRITE } from './dashboard-icons'
import { LOGO, scrollToSection } from './landing-shared'

/** Slot iklan sesuai desain V4 (placeholder). Ubah ke false untuk menyembunyikannya. */
const SHOW_AD_PLACEHOLDERS = true

const WA_URL = 'https://wa.me/6281112536782'
const HISTORY_LIMIT = 20

type AuthUser = NonNullable<ReturnType<typeof useAuthStore.getState>['user']>
type Bonus = { hasBonus: boolean; cloudUsername: string; cloudPassword: string; cloudUrl: string; coretaxUrl: string; sentAt: string }
type Tab = 'saldo' | 'convert'

/* ─── Tampilan tool (nama & ikon mengikuti desain; tool baru memakai data dari API) ─── */
const BANK_MARK: Record<string, { label: string; cls: string }> = {
  'mutasi-bca': { label: 'BCA', cls: 'bca' },
  'mutasi-bni': { label: 'BNI', cls: 'bni' },
  'mutasi-bri': { label: 'BRI', cls: 'bri' },
  'mutasi-mandiri': { label: 'Mandiri', cls: 'mandiri' }
}
const TAX_VIEW: Record<string, { name: string; icon: string }> = {
  'faktur-pajak': { name: 'Faktur pajak ke Excel', icon: 'file' },
  'rename-faktur': { name: 'Rename faktur pajak', icon: 'edit' },
  'bupot-pajak': { name: 'Bukti potong ke Excel', icon: 'checkfile' }
}

const rp = (n: number) => 'Rp' + Number(n).toLocaleString('id-ID')
const unitLabel = (t: ToolInfo) => (t.pricingUnit === 'file' ? 'file' : 'halaman')

const ID_DATE_TIME: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
const ID_DATE_LONG: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }
function fmtDate(value: string | undefined, opts: Intl.DateTimeFormatOptions) {
  if (!value) return '-'
  // Hanya ISO yang diformat ulang; string lain (sudah diformat server) ditampilkan apa adanya.
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return value
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('id-ID', opts).replace(/\./g, ':').replace(' pukul', ',')
}
function maskEmail(email: string) {
  const [local, domain] = email.split('@')
  if (!domain) return email
  return `${local.slice(0, 3)}••••@${domain}`
}
function maskToken(token: string) {
  return `${token.slice(0, 4)}••••••`
}

function Icon({ n }: { n: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <use href={`#i-${n}`} />
    </svg>
  )
}

/* ─── Kartu tool ─────────────────────────────────────── */
function ToolButton({ tool, bank, canBypass }: { tool: ToolInfo; bank: boolean; canBypass: boolean }) {
  const navigate = useAppStore((s) => s.navigate)
  const maint = !!tool.isMaintenance && !canBypass
  const mark = BANK_MARK[tool.slug]
  const taxView = TAX_VIEW[tool.slug]
  const name = bank ? (mark ? `Rekening koran ${mark.label}` : tool.name) : taxView?.name || tool.name
  const sub = maint ? tool.maintenanceMessage || 'Sedang maintenance' : bank ? 'PDF ke Excel' : `${rp(tool.pricePerUnit)} / ${unitLabel(tool)}`
  const text = (
    <span className="tooltext">
      <span className="toolname">{name}</span>
      <span className="toolsub">{sub}</span>
    </span>
  )
  const arrow = (
    <span className="arrow">
      <Icon n="arrow" />
    </span>
  )
  return (
    <button className={maint ? 'tool maint' : 'tool'} disabled={maint} onClick={() => navigate('converter', tool.slug)}>
      {bank ? (
        <>
          <span className={`bankmark ${mark?.cls || ''}`}>{mark?.label || tool.shortName || tool.name}</span>
          {text}
          {arrow}
        </>
      ) : (
        <>
          <span className="iconbox red">
            <Icon n={taxView?.icon || 'file'} />
          </span>
          {arrow}
          {text}
        </>
      )}
    </button>
  )
}

function ToolSkeletons({ count, bank }: { count: number; bank: boolean }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div className="tool skel" key={i} aria-hidden="true">
          {bank ? <span className="bankmark" /> : <span className="iconbox" />}
          <span className="tooltext">
            <span className="skelbar" style={{ width: '70%' }} />
            <span className="skelbar" style={{ width: '45%', marginTop: 8 }} />
          </span>
        </div>
      ))}
    </>
  )
}

/* ─── Halaman ─────────────────────────────────────────── */
export default function Dashboard() {
  const user = useAuthStore((s) => s.user)
  const isRestoring = useAuthStore((s) => s.isRestoring)
  const navigate = useAppStore((s) => s.navigate)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [transactions, setTransactions] = useState<TransactionLog[]>([])
  const [convertLogs, setConvertLogs] = useState<ConvertLog[]>([])
  const [tools, setTools] = useState<ToolInfo[]>([])
  const [bonus, setBonus] = useState<Bonus | null>(null)
  const [bonusLoading, setBonusLoading] = useState(true)

  const [tab, setTab] = useState<Tab>('saldo')
  const [activeNav, setActiveNav] = useState('#dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [showToken, setShowToken] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const logoutRef = useRef<HTMLDialogElement>(null)
  const fetchedRef = useRef(false)

  const isInternal = user?.role === 'staff' || user?.role === 'super_admin'
  const canBypassMaintenance = user?.role === 'super_admin'
  const bankTools = tools.filter((t) => t.category === 'bank')
  const pajakTools = tools.filter((t) => t.category === 'pajak')

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 3500)
  }, [])

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [profile, txRes, cvRes, toolsRes] = await Promise.all([
        apiGet<{ nama: string; email: string; phone: string; token: string; tipeAkun: string; saldoRupiah: number; createdAt: string }>('/api/user/profile'),
        apiGet<{ items: TransactionLog[] }>(`/api/wallet/transactions?page=1&limit=${HISTORY_LIMIT}`),
        apiGet<{ items: ConvertLog[] }>(`/api/convert/history?page=1&limit=${HISTORY_LIMIT}`),
        apiGet<ToolInfo[]>('/api/tools')
      ])

      // Sinkronkan saldo & tanggal daftar terbaru ke auth store (hanya jika berubah).
      const current = useAuthStore.getState().user
      if (current && (current.saldoRupiah !== profile.saldoRupiah || current.createdAt !== profile.createdAt)) {
        useAuthStore.getState().updateProfile({ saldoRupiah: profile.saldoRupiah, createdAt: profile.createdAt })
      }

      setTransactions(txRes.items || [])
      setConvertLogs(cvRes.items || [])
      setTools(toolsRes)

      if (profile.tipeAkun === 'perusahaan') {
        try {
          setBonus(await apiGet<Bonus>('/api/user/bonus'))
        } catch {
          /* bonus belum tersedia */
        }
      }
      setBonusLoading(false)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        useAuthStore.getState().clearAuth()
        navigate('login')
        return
      }
      setError(err instanceof Error ? err.message : 'Gagal memuat data. Silakan coba lagi.')
      setBonusLoading(false)
    } finally {
      setLoading(false)
    }
  }, [navigate])

  useEffect(() => {
    if (isRestoring) return // tunggu sesi dipulihkan dari localStorage
    if (!user) {
      navigate('login')
      return
    }
    if (fetchedRef.current) return
    fetchedRef.current = true
    fetchData()
  }, [user, navigate, fetchData, isRestoring])

  // Dialog konfirmasi keluar memakai <dialog> native.
  useEffect(() => {
    const d = logoutRef.current
    if (!d) return
    if (logoutOpen && !d.open) d.showModal()
    if (!logoutOpen && d.open) d.close()
  }, [logoutOpen])

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current)
    },
    []
  )

  if (isRestoring || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 border-3 border-brand/30 border-t-brand rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Memuat sesi...</p>
        </div>
      </div>
    )
  }

  const doLogout = () => {
    // Hapus sesi lalu pindah halaman penuh agar tidak ada state lama yang memicu redirect.
    useAuthStore.getState().clearAuth()
    const bp = process.env.NEXT_PUBLIC_BASE_PATH || ''
    window.location.href = bp ? `${bp}/` : '/'
  }

  const onAnchorClick = (e: MouseEvent<HTMLDivElement>) => {
    const a = (e.target as HTMLElement).closest('a[href^="#"]') as HTMLAnchorElement | null
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    const hash = a.getAttribute('href')!
    const id = hash.slice(1)
    if (!id || !document.getElementById(id)) return
    e.preventDefault()
    scrollToSection(id)
    history.replaceState(null, '', hash)
    setActiveNav(hash)
    setMobileOpen(false)
  }

  const accountLabel = isInternal ? 'Internal' : user.tipeAkun === 'perusahaan' ? 'Perusahaan' : 'Individu'
  const accountSub = isInternal ? 'Akses internal' : user.tipeAkun === 'perusahaan' ? 'Akun perusahaan' : 'Akun penggunaan pribadi'
  const pagePrice = bankTools[0]?.pricePerUnit || 1000
  const quota = Math.floor(user.saldoRupiah / pagePrice)
  const balanceText = isInternal ? '—' : formatRupiah(user.saldoRupiah)
  const bankPriceText = bankTools.length ? `${rp(bankTools[0].pricePerUnit)} / ${unitLabel(bankTools[0])}` : ''
  const showTabs = !isInternal
  const activeTab: Tab = showTabs ? tab : 'convert'

  /* ── Data tabel riwayat (selaras dengan kolom desain V4) ── */
  const txTypes: Record<string, { label: string; cls: string }> = {
    topup: { label: 'Top up', cls: 'green' },
    deduct: { label: 'Pemotongan', cls: 'red' },
    refund: { label: 'Refund', cls: 'green' },
    bonus: { label: 'Bonus', cls: 'gray' },
    bonus_promo: { label: 'Bonus promo', cls: 'gray' }
  }
  const cvStatus: Record<string, { label: string; cls: string }> = {
    success: { label: 'Berhasil', cls: 'green' },
    failed: { label: 'Gagal', cls: 'red' },
    refunded: { label: 'Dikembalikan', cls: 'gray' },
    processing: { label: 'Diproses', cls: 'gray' }
  }
  const headers: Record<Tab, string[]> = {
    saldo: ['Tanggal & waktu', 'Jenis', 'Deskripsi', 'Jumlah'],
    convert: ['Tanggal & waktu', 'Dokumen', 'Detail', 'Biaya']
  }
  const rowCount = activeTab === 'saldo' ? transactions.length : convertLogs.length

  const exportCsv = () => {
    const rows =
      activeTab === 'saldo'
        ? transactions.map((t) => [fmtDate(t.createdAt, ID_DATE_TIME), txTypes[t.type]?.label || t.type, t.description, t.amount])
        : convertLogs.map((l) => [fmtDate(l.createdAt, ID_DATE_TIME), l.toolName, `${l.fileName || '-'} · ${l.pages} halaman · ${cvStatus[l.status]?.label || l.status}`, l.cost])
    if (!rows.length) {
      showToast('Belum ada riwayat untuk diunduh.')
      return
    }
    const csv = [headers[activeTab], ...rows].map((r) => r.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `MAS-riwayat-${activeTab}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    showToast('Riwayat diunduh.')
  }

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value)
      showToast(`${label} disalin.`)
    } catch {
      showToast('Gagal menyalin. Salin secara manual.')
    }
  }

  const navLink = (hash: string, icon: string, label: string) => (
    <a className={activeNav === hash ? 'active' : undefined} href={hash} onClick={() => setActiveNav(hash)}>
      <Icon n={icon} /> {label}
    </a>
  )

  const bonusRow = (label: string, value: string, opts?: { masked?: boolean; href?: boolean }) => (
    <div>
      <dt>{label}</dt>
      <dd className="tokenrow">
        {opts?.href ? (
          <a href={value} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--red)', overflowWrap: 'anywhere' }}>
            {value}
          </a>
        ) : (
          <span style={{ overflowWrap: 'anywhere' }}>{opts?.masked ? '••••••••' : value}</span>
        )}
        <button className="copy" aria-label={`Salin ${label}`} onClick={() => copy(value, label)}>
          <Icon n="copy" />
        </button>
      </dd>
    </div>
  )

  const emptyRow = (text: ReactNode) => (
    <tr>
      <td className="emptycell" colSpan={4}>
        {text}
      </td>
    </tr>
  )

  return (
    <div className="mas-dash" onClick={onAnchorClick}>
      <svg xmlns="http://www.w3.org/2000/svg" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: `<defs>${ICON_SPRITE}</defs>` }} />

      <header className="navshell">
        <div className="nav">
          <a href="#dashboard" aria-label="MAS Digital Converter" onClick={() => setActiveNav('#dashboard')}>
            <img className="logo" src={LOGO} alt="MAS Digital Converter" />
          </a>
          <nav className="navlinks" aria-label="Navigasi utama">
            {navLink('#dashboard', 'grid', 'Dashboard')}
            {navLink('#riwayat', 'history', 'Riwayat')}
            {navLink('#akun', 'user', 'Info akun')}
            {navLink('#bantuan', 'help', 'Bantuan')}
          </nav>
          <div className="navright">
            <div className="balancechip">
              <Icon n="wallet" /> <span className="muted">Saldo</span>
              <strong className="balanceDisplay">{balanceText}</strong>
            </div>
            <div className="profile">
              <span className="avatar">{user.nama.trim().charAt(0).toUpperCase()}</span>
              <span>{user.nama}</span>
            </div>
            <button className="btn outline logout" onClick={() => setLogoutOpen(true)}>
              <Icon n="exit" /> Keluar
            </button>
            <button className="burger" id="burger" aria-label="Buka menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen((o) => !o)}>
              <Icon n="menu" />
            </button>
          </div>
          <nav className={mobileOpen ? 'mobilelinks open' : 'mobilelinks'} id="mobilelinks">
            <a href="#dashboard">Dashboard</a>
            <a href="#riwayat">Riwayat</a>
            <a href="#akun">Info akun</a>
            <a href="#bantuan">Bantuan</a>
            <button
              className="btn outline"
              onClick={() => {
                setMobileOpen(false)
                setLogoutOpen(true)
              }}>
              Keluar
            </button>
          </nav>
        </div>
      </header>

      <main className="wrap" id="dashboard">
        <section className="welcome">
          <div>
            <div className="eyebrow">Dashboard converter</div>
            <h1>Halo, {user.nama}!</h1>
            <p className="muted">Kelola saldo dan konversi dokumen Anda dalam satu tempat.</p>
          </div>
          <div className="statusline">
            <span className="dot" /> {user.isActive === false ? 'Akun nonaktif' : 'Akun aktif'}
          </div>
        </section>

        <div className="layout">
          <div className="main">
            {error && (
              <div className="errbanner" role="alert">
                <span>{error}</span>
                <button className="btn outline" onClick={fetchData}>
                  Coba lagi
                </button>
              </div>
            )}

            <section className="summary" aria-label="Ringkasan akun">
              <article className="stat card balance">
                <div className="stathead">
                  <span className="iconbox red">
                    <Icon n="wallet" />
                  </span>{' '}
                  Saldo tersedia
                </div>
                <div className="statbottom">
                  <strong className="statvalue balanceDisplay">{balanceText}</strong>
                  {!isInternal && (
                    <button className="btn primary" id="topup" onClick={() => navigate('topup')}>
                      <Icon n="plus" /> Top up
                    </button>
                  )}
                </div>
                <p className="small muted">{isInternal ? 'Akses internal tidak memakai saldo.' : 'Gunakan saldo untuk konversi dokumen.'}</p>
              </article>
              <article className="stat card">
                <div className="stathead">
                  <span className="iconbox">
                    <Icon n="file" />
                  </span>{' '}
                  Estimasi kuota
                </div>
                <div className="statvalue">
                  {isInternal ? (
                    <span id="quota">—</span>
                  ) : (
                    <>
                      <span id="quota">{quota.toLocaleString('id-ID')}</span> <small>halaman</small>
                    </>
                  )}
                </div>
                <p className="small muted">{isInternal ? 'Akses internal' : `${rp(pagePrice)} per halaman konversi`}</p>
              </article>
              <article className="stat card">
                <div className="stathead">
                  <span className="iconbox">
                    <Icon n="user" />
                  </span>{' '}
                  Jenis akun
                </div>
                <div className="statbottom">
                  <strong className="statvalue">{accountLabel}</strong>
                  {!isInternal && (
                    <span className="badge">
                      <span className="dot" /> Aktif
                    </span>
                  )}
                </div>
                <p className="small muted">{accountSub}</p>
              </article>
            </section>

            <section id="converter">
              <div className="sectionhead">
                <div>
                  <h2>Pilih jenis dokumen</h2>
                  <p className="muted">Mulai konversi atau kelola file PDF sesuai kebutuhan Anda.</p>
                </div>
                <span className="count">{loading ? '' : `${tools.length} layanan tersedia`}</span>
              </div>
              <div className="card toolgroup">
                <div className="grouphead">
                  <h3>
                    <Icon n="bank" /> Rekening koran
                  </h3>
                  {bankPriceText && <span>{bankPriceText}</span>}
                </div>
                <div className="banks" id="banks">
                  {loading ? <ToolSkeletons count={4} bank /> : bankTools.map((t) => <ToolButton key={t.slug} tool={t} bank canBypass={canBypassMaintenance} />)}
                </div>
              </div>
              <div className="card toolgroup">
                <div className="grouphead">
                  <h3>
                    <Icon n="file" /> Dokumen perpajakan
                  </h3>
                </div>
                <div className="taxes" id="taxes">
                  {loading ? <ToolSkeletons count={3} bank={false} /> : pajakTools.map((t) => <ToolButton key={t.slug} tool={t} bank={false} canBypass={canBypassMaintenance} />)}
                </div>
              </div>
            </section>

            {SHOW_AD_PLACEHOLDERS && (
              <div className="adbanner" aria-label="Ruang iklan">
                <div className="adlabel">Iklan</div>
                <div className="adbox">
                  <Icon n="image" />{' '}
                  <div>
                    <strong>Ruang iklan · 728 × 90</strong>
                    <br />
                    Slot banner
                  </div>
                </div>
              </div>
            )}

            <section id="riwayat">
              <div className="sectionhead">
                <div>
                  <h2>Riwayat aktivitas</h2>
                  <p className="muted">Pantau penggunaan saldo dan konversi dokumen Anda.</p>
                </div>
              </div>
              <div className="card history">
                <div className="historyhead">
                  {showTabs ? (
                    <div className="tabs" role="tablist" aria-label="Jenis riwayat">
                      <button role="tab" aria-selected={tab === 'saldo'} onClick={() => setTab('saldo')}>
                        Transaksi saldo
                      </button>
                      <button role="tab" aria-selected={tab === 'convert'} onClick={() => setTab('convert')}>
                        Riwayat konversi
                      </button>
                    </div>
                  ) : (
                    <div className="tabs" role="tablist" aria-label="Jenis riwayat">
                      <button role="tab" aria-selected="true">
                        Riwayat konversi
                      </button>
                    </div>
                  )}
                  <button className="linkbutton" id="export" onClick={exportCsv}>
                    <Icon n="download" /> Unduh riwayat
                  </button>
                </div>
                <div className="tablewrap">
                  <table>
                    <thead id="thead">
                      <tr>
                        {headers[activeTab].map((h) => (
                          <th scope="col" key={h}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody id="tbody">
                      {loading
                        ? emptyRow('Memuat data…')
                        : activeTab === 'saldo'
                          ? transactions.length === 0
                            ? emptyRow('Belum ada transaksi')
                            : transactions.map((t) => {
                                const cfg = txTypes[t.type] || { label: t.type, cls: 'gray' }
                                return (
                                  <tr key={t.id}>
                                    <td className="muted">{fmtDate(t.createdAt, ID_DATE_TIME)}</td>
                                    <td>
                                      <span className={`type ${cfg.cls}`}>{cfg.label}</span>
                                    </td>
                                    <td>{t.description}</td>
                                    <td className={`amount ${t.amount < 0 ? 'minus' : t.amount > 0 ? 'plus' : ''}`}>{t.amount === 0 ? `${t.pages} halaman` : `${t.amount < 0 ? '-' : '+'}${rp(Math.abs(t.amount))}`}</td>
                                  </tr>
                                )
                              })
                          : convertLogs.length === 0
                            ? emptyRow('Belum ada riwayat konversi')
                            : convertLogs.map((l) => {
                                const st = cvStatus[l.status] || { label: l.status, cls: 'gray' }
                                return (
                                  <tr key={l.id}>
                                    <td className="muted">{fmtDate(l.createdAt, ID_DATE_TIME)}</td>
                                    <td>
                                      <span className="type gray">{l.toolName}</span>
                                    </td>
                                    <td>
                                      {l.fileName || '-'} · {l.pages} halaman
                                      {l.status !== 'success' && (
                                        <>
                                          {' '}
                                          <span className={`type ${st.cls}`}>{st.label}</span>
                                        </>
                                      )}
                                    </td>
                                    <td className="amount">{l.cost === 0 ? 'Gratis' : rp(l.cost)}</td>
                                  </tr>
                                )
                              })}
                    </tbody>
                  </table>
                </div>
                <div className="historyfoot">
                  <span id="rowcount">{loading ? '' : `${rowCount} ${activeTab === 'saldo' ? 'transaksi' : 'konversi'}`}</span>
                  <span>{rowCount >= HISTORY_LIMIT ? `${HISTORY_LIMIT} data terbaru` : ''}</span>
                </div>
              </div>
            </section>

            <section className="bottomgrid">
              <article className="card account" id="akun">
                <h3>
                  <Icon n="user" /> Informasi akun
                </h3>
                <dl className="accountdata">
                  <div>
                    <dt>Token akun</dt>
                    <dd className="tokenrow">
                      <span id="token">{showToken ? user.token : maskToken(user.token)}</span>
                      <button className="copy" id="showtoken" aria-label={showToken ? 'Sembunyikan token' : 'Tampilkan token'} onClick={() => setShowToken((s) => !s)}>
                        <Icon n="shield" />
                      </button>
                      <button className="copy" id="copytoken" aria-label="Salin token" onClick={() => copy(user.token, 'Token')}>
                        <Icon n="copy" />
                      </button>
                    </dd>
                  </div>
                  <div>
                    <dt>Terdaftar sejak</dt>
                    <dd>{fmtDate(user.createdAt, ID_DATE_LONG)}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{maskEmail(user.email)}</dd>
                  </div>
                  <div>
                    <dt>Jenis akun</dt>
                    <dd>{accountLabel}</dd>
                  </div>
                </dl>
              </article>
              <article className="card help" id="bantuan">
                <h3>
                  <Icon n="chat" /> Butuh bantuan?
                </h3>
                <p>Ada kendala konversi, saldo, atau akun? Hubungi tim MAS Digital untuk mendapatkan bantuan.</p>
                <a className="btn outline" href={WA_URL} target="_blank" rel="noopener">
                  <Icon n="chat" /> Chat WhatsApp <Icon n="arrow" />
                </a>
              </article>
            </section>

            {!isInternal && user.tipeAkun === 'perusahaan' && (
              <section className="card account bonuscard" aria-label="Bonus perusahaan">
                <h3>
                  <Icon n="shield" /> Bonus perusahaan
                </h3>
                {bonusLoading ? (
                  <div className="skelbar" style={{ height: 64, marginTop: 18 }} />
                ) : bonus?.hasBonus ? (
                  <dl className="accountdata">
                    {bonus.cloudUsername && bonusRow('MAS Cloud 5GB · User', bonus.cloudUsername)}
                    {bonus.cloudPassword && bonusRow('MAS Cloud 5GB · Password', bonus.cloudPassword, { masked: true })}
                    {bonus.cloudUrl && bonusRow('MAS Cloud 5GB · URL', bonus.cloudUrl, { href: true })}
                    {bonus.coretaxUrl && bonusRow('Coretax Bulk Download Extension', bonus.coretaxUrl, { href: true })}
                    {bonus.sentAt && (
                      <div>
                        <dt>Dikirim</dt>
                        <dd>{fmtDate(bonus.sentAt, ID_DATE_LONG)}</dd>
                      </div>
                    )}
                  </dl>
                ) : (
                  <p className="muted" style={{ marginTop: 14 }}>
                    Bonus perusahaan (MAS Cloud + Coretax): kredensial akan dikirim oleh admin.
                  </p>
                )}
              </section>
            )}
          </div>

          <aside className="rail">
            {SHOW_AD_PLACEHOLDERS && (
              <div>
                <div className="adlabel">Iklan</div>
                <div className="adbox">
                  <Icon n="image" /> <strong>Ruang iklan</strong>
                  <span>300 × 600</span>
                  <span className="small">Slot vertikal</span>
                </div>
              </div>
            )}
            <div className="card helprail">
              <span className="iconbox red">
                <Icon n="help" />
              </span>
              <div>
                <h3>Panduan penggunaan</h3>
                <p className="muted">Butuh bantuan memilih converter?</p>
                <a href="#bantuan">Hubungi tim kami →</a>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <footer className="footer">
        <span>© {new Date().getFullYear()} MAS Digital Converter</span>
        <span>Dashboard</span>
      </footer>

      <dialog ref={logoutRef} id="logoutdialog" onClose={() => setLogoutOpen(false)}>
        <div className="dialoghead">
          <h2>Keluar dari akun?</h2>
          <button className="close" aria-label="Tutup" onClick={() => setLogoutOpen(false)}>
            <Icon n="close" />
          </button>
        </div>
        <p>Anda perlu masuk kembali untuk mengakses dashboard.</p>
        <div className="dialogfoot">
          <button className="btn outline" onClick={() => setLogoutOpen(false)}>
            Batal
          </button>
          <button className="btn primary" id="exitconfirm" onClick={doLogout}>
            Keluar
          </button>
        </div>
      </dialog>
      <div className="toast" id="toast" role="status" hidden={!toast}>
        {toast}
      </div>
    </div>
  )
}
