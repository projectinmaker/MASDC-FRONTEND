import { db } from '@/lib/db'
import { unauthorized } from '@/lib/api-response'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

// ── Type yang dipakai banyak route ──────────────────────────
export interface AuthUser {
  id: string
  tokenId: string
  token: string
  nama: string
  email: string
  phone: string
  tipeAkun: string
  role: string
  saldoRupiah: number
  isInternal: boolean
  isActive: boolean
}

// ── Ambil token dari header Authorization ───────────────────
export async function getTokenFromRequest(): Promise<string | null> {
  const h = await headers()
  const auth = h.get('authorization')
  if (!auth) return null
  const match = auth.match(/^Bearer\s+(.+)$/i)
  return match?.[1] ?? null
}

// ── Validasi token, return user + token record ──────────────
export async function authenticate(): Promise<
  | { user: AuthUser; tokenRecord: { id: string; isInternal: boolean; isActive: boolean } }
  | NextResponse
> {
  const token = await getTokenFromRequest()
  if (!token) return unauthorized('Token tidak ditemukan. Silakan login.')

  const record = await db.token.findUnique({
    where: { token },
    include: { registration: true },
  })

  if (!record || !record.isActive) {
    return unauthorized('Token tidak valid atau akun tidak aktif.')
  }

  const reg = record.registration
  const user: AuthUser = {
    id: reg.id,
    tokenId: record.id,
    token: record.token,
    nama: reg.nama,
    email: reg.email,
    phone: reg.whatsapp,
    tipeAkun: record.tipeAkun,
    role: record.role,
    saldoRupiah: record.saldoRupiah,
    isInternal: record.isInternal,
    isActive: record.isActive,
  }

  return { user, tokenRecord: record }
}

// ── Validasi token + cek admin ──────────────────────────────
export async function authenticateAdmin(): Promise<
  | { user: AuthUser; tokenRecord: { id: string; isInternal: boolean; isActive: boolean } }
  | NextResponse
> {
  const auth = await authenticate()
  if ('status' in auth) return auth

  if (!auth.tokenRecord.isInternal) {
    return unauthorized('Akses terbatas untuk admin.')
  }

  return auth
}