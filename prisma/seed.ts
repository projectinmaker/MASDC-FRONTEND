// ═══════════════════════════════════════════════════════════════
// MAS Digital Converter v6 — Seed Data
// Default System Settings, Tool Configs, dan contoh Promo
// ═══════════════════════════════════════════════════════════════

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding MAS Digital Converter v6...')

  // ─────────────────────────────────────────────────────────
  // 1. SYSTEM SETTINGS  (PRD §5.8)
  //    Parameter global yang bisa diubah admin tanpa coding
  // ─────────────────────────────────────────────────────────
  const settings = [
    {
      key: 'bonus_saldo',
      value: '10000',
      label: 'Bonus Saldo Akun Baru (Rp)',
      description: 'Saldo gratis yang diberikan ke setiap akun baru yang terverifikasi.',
      type: 'number',
    },
    {
      key: 'min_topup_amount',
      value: '10000',
      label: 'Minimum Top-up (Rp)',
      description: 'Nominal terkecil yang boleh di-topup via QRIS. Menghindari fee gateway terlalu sering. PRD §5.2.',
      type: 'number',
    },
    {
      key: 'device_lock_enabled',
      value: 'false',
      label: 'Device Lock',
      description: 'Aktifkan pembatasan 1 token = 1 device. Token internal (staff MAS) tidak terpengaruh. PRD §5.8.',
      type: 'boolean',
    },
    {
      key: 'default_price_per_page',
      value: '1000',
      label: 'Harga Default per Halaman (Rp)',
      description: 'Tarif default per halaman jika tool tidak punya konfigurasi harga sendiri. PRD §5.2.',
      type: 'number',
    },
    {
      key: 'max_files_per_batch',
      value: '500',
      label: 'Maks File per Upload',
      description: 'Batas jumlah file PDF dalam satu kali upload batch.',
      type: 'number',
    },
    {
      key: 'max_file_size_mb',
      value: '50',
      label: 'Maks Ukuran File (MB)',
      description: 'Batas ukuran per file PDF yang boleh diupload. Rekomendasi: 50MB.',
      type: 'number',
    },
  ]

  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: { value: s.value, label: s.label, description: s.description, type: s.type },
      create: s,
    })
    console.log(`  ✓ SystemSetting: ${s.key} = ${s.value}`)
  }

  // ─────────────────────────────────────────────────────────
  // 2. TOOL CONFIGS  (PRD §5.2, §5.8)
  //    Harga per tool bisa diubah admin individual tanpa deploy
  // ─────────────────────────────────────────────────────────
  const tools = [
    {
      toolSlug: 'mutasi-bca',
      toolName: 'Rekening Koran BCA',
      category: 'bank',
      icon: 'Building2',
      description: 'Convert file PDF rekening koran BCA ke Excel secara otomatis.',
      pricePerUnit: 1000,
      pricingUnit: 'page',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200 hover:border-blue-400',
      sortOrder: 1,
    },
    {
      toolSlug: 'mutasi-bni',
      toolName: 'Rekening Koran BNI',
      category: 'bank',
      icon: 'Building2',
      description: 'Convert file PDF rekening koran BNI ke Excel secara otomatis.',
      pricePerUnit: 1000,
      pricingUnit: 'page',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200 hover:border-orange-400',
      sortOrder: 2,
    },
    {
      toolSlug: 'mutasi-bri',
      toolName: 'Rekening Koran BRI',
      category: 'bank',
      icon: 'Building2',
      description: 'Convert file PDF rekening koran BRI ke Excel secara otomatis.',
      pricePerUnit: 1000,
      pricingUnit: 'page',
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200 hover:border-red-400',
      sortOrder: 3,
    },
    {
      toolSlug: 'mutasi-mandiri',
      toolName: 'Rekening Koran Mandiri',
      category: 'bank',
      icon: 'Building2',
      description: 'Convert file PDF rekening koran Mandiri ke Excel secara otomatis.',
      pricePerUnit: 1000,
      pricingUnit: 'page',
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-50',
      borderColor: 'border-cyan-200 hover:border-cyan-400',
      sortOrder: 4,
    },
    {
      toolSlug: 'faktur-pajak',
      toolName: 'Converter Faktur Pajak',
      category: 'pajak',
      icon: 'Receipt',
      description: 'Convert faktur pajak PDF ke format Excel yang rapi.',
      pricePerUnit: 1000,
      pricingUnit: 'page',
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200 hover:border-amber-400',
      sortOrder: 5,
    },
    {
      toolSlug: 'rename-faktur',
      toolName: 'Rename Faktur Pajak PDF',
      category: 'pajak',
      icon: 'FileEdit',
      description: 'Rename file faktur pajak PDF secara otomatis dan rapi.',
      pricePerUnit: 100, // ★ Rp100/file — revisi harga terpisah dari per halaman
      pricingUnit: 'file',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200 hover:border-purple-400',
      sortOrder: 6,
    },
    {
      toolSlug: 'bupot-pajak',
      toolName: 'Converter Bukti Potong Pajak',
      category: 'pajak',
      icon: 'FileCheck',
      description: 'Ubah bukti potong PDF menjadi Excel siap olah.',
      pricePerUnit: 1000,
      pricingUnit: 'page',
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-200 hover:border-indigo-400',
      sortOrder: 7,
    },
  ]

  for (const t of tools) {
    await prisma.toolConfig.upsert({
      where: { toolSlug: t.toolSlug },
      update: {
        toolName: t.toolName,
        category: t.category,
        icon: t.icon,
        description: t.description,
        pricePerUnit: t.pricePerUnit,
        pricingUnit: t.pricingUnit,
        color: t.color,
        bgColor: t.bgColor,
        borderColor: t.borderColor,
        sortOrder: t.sortOrder,
      },
      create: t,
    })
    console.log(`  ✓ ToolConfig: ${t.toolSlug} — Rp${t.pricePerUnit}/${t.pricingUnit}`)
  }

  // ─────────────────────────────────────────────────────────
  // 3. CONTOH VOUCHER  (PRD §5.8)
  //    Non-aktif sebagai contoh, admin bisa aktifkan kapan saja
  // ─────────────────────────────────────────────────────────
  await prisma.voucher.upsert({
    where: { code: 'MAS-PROMO2026' },
    update: {},
    create: {
      code: 'MAS-PROMO2026',
      bonusPages: 5000,
      minTopupAmount: 50000,
      maxUses: 100,
      isActive: true,
    },
  })
  console.log('  ✓ Voucher: MAS-PROMO2026 (+Rp5.000 saldo, min 50rb, max 100 pakai)')

  // ─────────────────────────────────────────────────────────
  // 4. ADMIN USER  (Internal account — full access)
  //    Token: MAS-ADMIN1
  // ─────────────────────────────────────────────────────────
  const adminEmail = 'admin@mas.co.id'
  const adminToken = 'MAS-ADMIN1'

  const existingAdmin = await prisma.registration.findUnique({
    where: { email: adminEmail },
  })

  if (!existingAdmin) {
    const reg = await prisma.registration.create({
      data: {
        nama: 'Admin MAS',
        whatsapp: '081111111111',
        email: adminEmail,
        tipeAkun: 'individu',
        isVerified: true,
        verifiedAt: new Date(),
      },
    })
    await prisma.token.create({
      data: {
        registrationId: reg.id,
        token: adminToken,
        tipeAkun: 'individu',
        role: 'super_admin',
        isInternal: true,
        isActive: true,
        saldoRupiah: 0,
        freePagesTotal: 0,
        freePagesUsed: 0,
        lastLoginAt: new Date(),
      },
    })
    console.log(`  ✓ Admin: ${adminEmail} — token ${adminToken} (role: super_admin)`)
  } else {
    // Ensure admin token exists and is properly configured
    await prisma.registration.update({
      where: { id: existingAdmin.id },
      data: { isVerified: true, verifiedAt: existingAdmin.verifiedAt ?? new Date() },
    })
    const existingToken = await prisma.token.findFirst({
      where: { registrationId: existingAdmin.id, token: adminToken },
    })
    if (existingToken) {
      await prisma.token.update({
        where: { id: existingToken.id },
        data: { isInternal: true, isActive: true, role: 'super_admin' },
      })
      console.log(`  ✓ Admin role updated to super_admin: ${adminEmail}`)
    }
    console.log(`  ✓ Admin sudah ada: ${adminEmail} — token ${adminToken}`)
  }

  console.log('\n✅ Seed selesai!')
}

main()
  .catch((e) => {
    console.error('❌ Seed gagal:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })