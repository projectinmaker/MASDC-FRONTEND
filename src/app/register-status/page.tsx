'use client'

import dynamic from 'next/dynamic'

// Same component as /register — it internally reads the "register-status"
// flow via query params / session storage (matches old pageComponents map).
const Register = dynamic(() => import('@/components/mas/register'), { ssr: false })

export default function RegisterStatusPage() {
  return <Register />
}
