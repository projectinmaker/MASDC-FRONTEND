'use client'

import dynamic from 'next/dynamic'

const Topup = dynamic(() => import('@/components/mas/topup'), { ssr: false })

export default function TopupPage() {
  return <Topup />
}
