import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, serverError } from '@/lib/api-response'

// ── GET: Ambil semua tool config (termasuk inactive/maintenance)
export async function GET() {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    const tools = await db.toolConfig.findMany({
      orderBy: { sortOrder: 'asc' },
    })

    // Format output sesuai spesifikasi
    const data = tools.map(t => ({
      id: t.id,
      slug: t.toolSlug,
      toolName: t.toolName,
      category: t.category,
      icon: t.icon,
      description: t.description,
      pricePerUnit: t.pricePerUnit,
      pricingUnit: t.pricingUnit,
      isActive: t.isActive,
      isMaintenance: t.isMaintenance,
      maintenanceMessage: t.maintenanceMessage,
      color: t.color,
      bgColor: t.bgColor,
      borderColor: t.borderColor,
      sortOrder: t.sortOrder,
    }))

    return ok(data)
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e)
    return err(`Gagal memuat daftar tools: ${detail}`, 500)
  }
}