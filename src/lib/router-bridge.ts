// Bridge between the existing zustand `navigate()` API (used everywhere in
// navbar.tsx, login.tsx, register.tsx, dashboard.tsx, converter.tsx, topup.tsx)
// and the real Next.js App Router, so the browser URL actually changes
// per page instead of everything living on a single route.
//
// We intentionally do NOT touch every file that calls `navigate('login')`,
// `navigate('dashboard', slug)`, etc. Instead, store.ts's `navigate`
// function now calls `pushRoute()` below, which uses the App Router
// instance registered here.

type RouterLike = {
  push: (href: string) => void
  replace: (href: string) => void
}

let _router: RouterLike | null = null

export function setRouter(router: RouterLike) {
  _router = router
}

export function pushRoute(path: string) {
  if (_router) {
    _router.push(path)
  } else if (typeof window !== 'undefined') {
    // Fallback (shouldn't normally happen — RouterBridgeSync mounts in layout.tsx)
    window.location.href = path
  }
}

export function replaceRoute(path: string) {
  if (_router) {
    _router.replace(path)
  } else if (typeof window !== 'undefined') {
    window.location.href = path
  }
}
