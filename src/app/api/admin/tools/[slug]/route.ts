import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, err, notFound, serverError } from '@/lib/api-response'

// ── PUT: Update tool config berdasarkan slug
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  const { slug } = await params

  try {
    const body = await request.json()

    // Cek apakah tool ada
    const existing = await db.toolConfig.findUnique({
      where: { toolSlug: slug },
    })

    if (!existing) {
      return notFound('Tool tidak ditemukan')
    }

    // Field yang boleh diupdate
    const allowedFields = [
      'toolName', 'pricePerUnit', 'isActive', 'isMaintenance',
      'maintenanceMessage', 'color', 'bgColor', 'borderColor', 'sortOrder',
    ] as const

    type FieldKey = (typeof allowedFields)[number]
    const data: Record<string, unknown> = {}

    for (const field of allowedFields) {
      if (field in body) {
        data[field] = body[field]
      }
    }

    if (Object.keys(data).length === 0) {
      return err('Tidak ada field yang diupdate')
    }

    const updated = await db.toolConfig.update({
      where: { toolSlug: slug },
      data,
    })

    return ok({
      id: updated.id,
      toolSlug: updated.toolSlug,
      toolName: updated.toolName,
      category: updated.category,
      icon: updated.icon,
      description: updated.description,
      pricePerUnit: updated.pricePerUnit,
      pricingUnit: updated.pricingUnit,
      isActive: updated.isActive,
      isMaintenance: updated.isMaintenance,
      maintenanceMessage: updated.maintenanceMessage,
      color: updated.color,
      bgColor: updated.bgColor,
      borderColor: updated.borderColor,
      sortOrder: updated.sortOrder,
    })
  } catch (e) {
    return serverError('Gagal mengupdate tool', e)
  }
}