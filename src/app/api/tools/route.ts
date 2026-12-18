import { db } from '@/lib/db'
import { ok, serverError } from '@/lib/api-response'

// ── Derive shortName dari toolName ──────────────────
// Contoh: "Rekening Koran BCA" → "BCA", "Rename Faktur Pajak PDF" → "Rename"
function deriveShortName(toolName: string): string {
  const words = toolName.split(/\s+/)

  // Coba ambil kata terakhir yang besar (BCA, BNI, BRI, Mandiri, dll)
  const lastWord = words[words.length - 1]
  if (lastWord && lastWord.length >= 3 && /^[A-Z]/.test(lastWord)) {
    return lastWord
  }

  // Fallback: kata pertama yang bermakna
  for (const w of words) {
    if (w.length >= 3 && /^[A-Z]/.test(w)) return w
  }

  // Ambil 1-2 huruf pertama per kata
  const abbrev = words
    .filter((w) => w.length > 0)
    .slice(0, 3)
    .map((w) => w[0].toUpperCase())
    .join('')
  return abbrev || words[0] || ''
}

// ── GET /api/tools — Daftar tool aktif ──────────────
export async function GET() {
  try {
    const tools = await db.toolConfig.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    })

    const data = tools.map((t) => ({
      slug: t.toolSlug,
      name: t.toolName,
      shortName: deriveShortName(t.toolName),
      description: t.description ?? '',
      icon: t.icon,
      color: t.color ?? 'text-gray-600',
      bgColor: t.bgColor ?? 'bg-gray-50',
      borderColor: t.borderColor ?? 'border-gray-200 hover:border-gray-400',
      category: t.category as 'bank' | 'pajak',
      pricePerUnit: t.pricePerUnit,
      pricingUnit: t.pricingUnit as 'page' | 'file',
      isActive: t.isActive,
      isMaintenance: t.isMaintenance,
      maintenanceMessage: t.maintenanceMessage ?? '',
    }))

    return ok(data)
  } catch (e) {
    return serverError('Gagal memuat daftar tool', e)
  }
}