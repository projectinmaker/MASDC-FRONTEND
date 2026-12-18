// ═══════════════════════════════════════════════════════════════
// Utility untuk mengekstrak IP address client dari request
// Mendukung reverse proxy (Cloudflare, Nginx, dll)
// ═══════════════════════════════════════════════════════════════

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const realIp = request.headers.get('x-real-ip')
  return forwarded?.split(',')[0]?.trim() || realIp || 'unknown'
}
