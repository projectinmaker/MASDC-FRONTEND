import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Status Pembayaran',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
}

export default function PaymentStatusLayout({ children }: { children: React.ReactNode }) {
  return children
}