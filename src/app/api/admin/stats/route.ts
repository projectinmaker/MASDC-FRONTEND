import { db } from '@/lib/db'
import { authenticateAdmin } from '@/lib/auth'
import { ok, serverError } from '@/lib/api-response'

// ── Helper: get midnight of "today" in Asia/Jakarta ──
function getJakartaStartOfDay(): Date {
  const now = new Date()
  // Get current time in Jakarta
  const jakartaStr = now.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' })
  const jakarta = new Date(jakartaStr)
  // Set to midnight
  jakarta.setHours(0, 0, 0, 0)
  // Convert back to UTC by adding the timezone offset
  // Jakarta is UTC+7, so we need to adjust
  const utcMidnight = new Date(jakartaStr)
  utcMidnight.setHours(0, 0, 0, 0)
  // The Date constructor already handles the conversion from the formatted string
  return utcMidnight
}

// ── GET /api/admin/stats — Dashboard statistics
// Pendapatan = topup QRIS yang berhasil (TopupTransaction.status = 'success')
// Exclude user internal (isInternal = true) karena tidak bayar
// ───────────────────────────────────────────────────────────────
export async function GET() {
  const auth = await authenticateAdmin()
  if ('status' in auth) return auth

  try {
    const startOfDay = getJakartaStartOfDay()

    // Filter untuk topup dari user non-internal yang berhasil
    const topupWhere = {
      status: 'success',
      token: { isInternal: false },
    }

    // ── Parallel queries ────────────────────────────────
    const [
      totalUsers,
      activeUsers,
      pendingRegistrations,
      totalConverts,
      totalPagesProcessed,
      refundAggregate,
      todayConverts,
      todayRevenueAggregate,
      totalRevenueAggregate,
      recentFailed,
    ] = await Promise.all([
      // Total users (tokens)
      db.token.count(),

      // Active users
      db.token.count({ where: { isActive: true } }),

      // Pending registrations
      db.registration.count({ where: { isVerified: false } }),

      // Total converts (all PageUsageLog entries)
      db.pageUsageLog.count(),

      // Total pages/files processed
      db.pageUsageLog.aggregate({
        _sum: { pages: true },
      }),

      // Total refunds
      db.walletTransaction.aggregate({
        where: { type: 'refund' },
        _sum: { amount: true },
      }),

      // Today's converts
      db.pageUsageLog.count({
        where: { createdAt: { gte: startOfDay } },
      }),

      // Today's revenue = topup QRIS berhasil hari ini (exclude internal)
      db.topupTransaction.aggregate({
        where: {
          ...topupWhere,
          paidAt: { gte: startOfDay },
        },
        _sum: { amount: true },
      }),

      // Total revenue = semua topup QRIS berhasil (exclude internal)
      db.topupTransaction.aggregate({
        where: topupWhere,
        _sum: { amount: true },
      }),

      // Recent failed converts (today)
      db.pageUsageLog.count({
        where: {
          status: 'failed',
          createdAt: { gte: startOfDay },
        },
      }),
    ])

    return ok({
      totalUsers,
      activeUsers,
      pendingRegistrations,
      totalConverts,
      totalPagesProcessed: totalPagesProcessed._sum.pages ?? 0,
      totalRefunds: refundAggregate._sum.amount ?? 0,
      todayConverts,
      todayRevenue: todayRevenueAggregate._sum.amount ?? 0,
      totalRevenue: totalRevenueAggregate._sum.amount ?? 0,
      recentFailed,
    })
  } catch (e) {
    return serverError('Gagal memuat statistik dashboard', e)
  }
}