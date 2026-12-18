'use client'

import { use } from 'react'

export default function ConverterError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  // Try to get slug from params if available via the error boundary
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8 max-w-md w-full text-center">
        <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="h-7 w-7 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h1 className="text-lg font-bold text-slate-900 mb-2">Tool Error</h1>
        <p className="text-sm text-slate-500 mb-6">
          {error.message || 'Terjadi kesalahan saat memuat tool. Silakan coba lagi.'}
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="px-4 py-2 bg-brand hover:bg-brand-dark text-white text-sm font-medium rounded-xl transition-colors"
          >
            Coba Lagi
          </button>
          <button
            onClick={() => (window.location.href = '/dashboard')}
            className="px-4 py-2 border border-slate-200 text-slate-600 text-sm font-medium rounded-xl hover:bg-slate-50 transition-colors"
          >
            Ke Dashboard
          </button>
        </div>
      </div>
    </div>
  )
}