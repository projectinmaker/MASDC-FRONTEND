import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Super Admin — MAS Digital Converter',
  robots: 'noindex, nofollow',
}

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      {children}
    </div>
  )
}