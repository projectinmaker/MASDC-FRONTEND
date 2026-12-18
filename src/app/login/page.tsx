'use client'

import dynamic from 'next/dynamic'

// ssr:false — this screen reads session/auth state from localStorage,
// which doesn't exist on the server. Rendering it client-only avoids the
// server trying (and failing) to prerender it during `next build`.
const Login = dynamic(() => import('@/components/mas/login'), { ssr: false })

export default function LoginPage() {
  return <Login />
}
