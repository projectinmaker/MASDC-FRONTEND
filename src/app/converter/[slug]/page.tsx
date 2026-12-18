'use client'

import { useEffect, use } from 'react'
import dynamic from 'next/dynamic'
import { useAppStore } from '@/lib/store'

// ssr:false — both components read toolSlug from the zustand store which is only
// hydrated client-side; skip server rendering to avoid build-time crashes.
const Converter = dynamic(() => import('@/components/mas/converter'), { ssr: false })
const RenameFaktur = dynamic(() => import('@/components/mas/rename-faktur'), { ssr: false })
const BupotPajak = dynamic(() => import('@/components/mas/bupot-pajak'), { ssr: false })
const FakturPajak = dynamic(() => import('@/components/mas/faktur-pajak'), { ssr: false })
const MutasiBca = dynamic(() => import('@/components/mas/mutasi-bca'), { ssr: false })
const MutasiBni = dynamic(() => import('@/components/mas/mutasi-bni'), { ssr: false })
const MutasiBri = dynamic(() => import('@/components/mas/mutasi-bri'), { ssr: false })
const MutasiMandiri = dynamic(() => import('@/components/mas/mutasi-mandiri'), { ssr: false })

export default function ConverterPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  // Next.js 16: params is a Promise — must use React.use() to unwrap
  const { slug } = use(params)
  const setToolSlug = useAppStore((s) => s.setToolSlug)
  const toolSlug = useAppStore((s) => s.toolSlug)

  // Hydrate toolSlug from the URL param (needed on direct load / refresh,
  // since Converter reads toolSlug from the store rather than from params).
  useEffect(() => {
    setToolSlug(slug)
  }, [slug, setToolSlug])

  if (!toolSlug) return null

  // rename-faktur has its own dedicated component (Python backend)
  if (toolSlug === 'rename-faktur') {
    return <RenameFaktur />
  }

  // bupot-pajak has its own dedicated component (Python backend)
  if (toolSlug === 'bupot-pajak') {
    return <BupotPajak />
  }

  // faktur-pajak has its own dedicated component (Python backend)
  if (toolSlug === 'faktur-pajak') {
    return <FakturPajak />
  }

  // mutasi-bca has its own dedicated component (Python backend)
  if (toolSlug === 'mutasi-bca') {
    return <MutasiBca />
  }

  // mutasi-bni has its own dedicated component (Python backend)
  if (toolSlug === 'mutasi-bni') {
    return <MutasiBni />
  }

  // mutasi-bri has its own dedicated component (Python backend)
  if (toolSlug === 'mutasi-bri') {
    return <MutasiBri />
  }

  // mutasi-mandiri has its own dedicated component (Python backend)
  if (toolSlug === 'mutasi-mandiri') {
    return <MutasiMandiri />
  }

  return <Converter />
}