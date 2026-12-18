'use client'

import dynamic from 'next/dynamic'

// ssr:false — Dashboard reads the logged-in user from useAuthStore, which
// is hydrated from localStorage client-side only (null during any server
// render). Without this, `next build` crashes trying to prerender this page.
const Dashboard = dynamic(() => import('@/components/mas/dashboard'), { ssr: false })

export default function DashboardPage() {
  return <Dashboard />
}
