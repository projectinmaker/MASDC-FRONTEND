import { NextResponse } from 'next/server'

type SuccessData = Record<string, unknown> | unknown[] | null

export function ok(data?: SuccessData, status = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

export function created(data?: SuccessData) {
  return NextResponse.json({ success: true, data }, { status: 201 })
}

export function err(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    { success: false, error: message, ...(details ? { details } : {}) },
    { status },
  )
}

export function unauthorized(message = 'Token tidak valid atau tidak ditemukan') {
  return err(message, 401)
}

export function forbidden(message = 'Akses ditolak') {
  return err(message, 403)
}

export function notFound(message = 'Data tidak ditemukan') {
  return err(message, 404)
}

export function serverError(message = 'Terjadi kesalahan server', details?: unknown) {
  console.error('[Server Error]', message, details)
  return err(message, 500)
}