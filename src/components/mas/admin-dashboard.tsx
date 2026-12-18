'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { TOOLS, formatRupiah, getToolLabel } from '@/lib/store';
import Link from 'next/link';
import { apiGet, apiPost, apiPut, apiDelete, ApiError } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import { toast } from '@/hooks/use-toast';
import { LayoutDashboard, Key, UserPlus, CreditCard, Receipt, Settings, Users, TrendingUp, ArrowLeft, Save, Menu, X, Search, ChevronLeft, ChevronRight, RotateCcw, Plus, Trash2, Pencil, Loader2, AlertCircle, LogOut, CheckCircle2, Ban, UserCog, Gift, UserCheck, MoreHorizontal, Shield, HardHat, User, Cloud, Link2, Send, Download } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const sidebarItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pendaftaran', label: 'Pendaftaran', icon: UserPlus },
  { id: 'token', label: 'Pengguna', icon: Users },
  { id: 'pembayaran', label: 'Pembayaran', icon: CreditCard },
  { id: 'transaksi', label: 'Transaksi', icon: Receipt },
  { id: 'settings', label: 'Pengaturan', icon: Settings }
];

/* ─── Types ──────────────────────────────────────────── */
interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  pendingRegistrations: number;
  totalConverts: number;
  totalPagesProcessed: number;
  totalRevenue: number;
  totalRefunds: number;
  todayConverts: number;
  todayRevenue: number;
  recentFailed: number;
}

interface SystemSettings {
  [key: string]: string;
}

interface ToolConfigAdmin {
  id: string;
  slug: string;
  toolName: string;
  category: string;
  isActive: boolean;
  isMaintenance: boolean;
  pricePerUnit: number;
  pricingUnit: string;
  sortOrder: number;
  maintenanceMessage?: string;
}

interface VoucherAdmin {
  id: string;
  code: string;
  bonusPages: number;
  minTopupAmount: number;
  maxUses: number | null;
  currentUses: number;
  isActive: boolean;
  expiresAt: string | null;
  useCount: number;
  createdAt: string;
}

interface Registration {
  id: string;
  nama: string;
  email: string;
  whatsapp: string;
  tipeAkun: string;
  namaPerusahaan: string | null;
  bidangUsaha: string | null;
  isVerified: boolean;
  source: string;
  token: { token: string; isActive: boolean } | null;
  createdAt: string;
}

interface UserRow {
  id: string;
  nama: string;
  email: string;
  token: string;
  tipeAkun: string;
  role: string;
  saldoRupiah: number;
  isInternal: boolean;
  isActive: boolean;
  deviceId: string | null;
  createdAt: string;
}

interface ConvertLogAdmin {
  id: string;
  toolSlug: string;
  toolName: string;
  fileName: string;
  pages: number;
  costRupiah: number;
  status: string;
  ipAddress: string | null;
  user: { nama: string; email: string; token: string };
  createdAt: string;
}

interface TopupAdmin {
  id: string;
  amount: number;
  status: string;
  gatewayOrderId: string;
  gatewayStatus: string | null;
  paidAt: string | null;
  paidAmount: number | null;
  createdAt: string;
  user: { nama: string; email: string; token: string };
}

/* ─── Reusable Components ───────────────────────────── */
function AdminStatCard({ icon: Icon, label, value, sub, color, loading }: { icon: React.ElementType; label: string; value: string; sub: string; color: string; loading?: boolean }) {
  return (
    <Card className="rounded-2xl border-slate-200">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-slate-500">{label}</span>
          <div className={`w-9 h-9 ${color} rounded-xl flex items-center justify-center`}>
            <Icon className="h-4.5 w-4.5" />
          </div>
        </div>
        {loading ? <Skeleton className="h-8 w-24 mb-1" /> : <p className="text-2xl font-extrabold text-dark">{value}</p>}
        <p className="text-xs text-slate-400 mt-1">{sub}</p>
      </CardContent>
    </Card>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i} className="rounded-2xl border-slate-200">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-9 rounded-xl" />
            </div>
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-3 w-32" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function TableSkeleton({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 px-4 py-3 bg-slate-50 rounded-xl">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

function Pagination({ page, total, limit, onPageChange }: { page: number; total: number; limit: number; onPageChange: (p: number) => void }) {
  const totalPages = Math.ceil(total / limit);
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-4">
      <p className="text-xs text-slate-400">
        Menampilkan {(page - 1) * limit + 1}–{Math.min(page * limit, total)} dari {total}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => onPageChange(page - 1)} disabled={page <= 1} className="h-8 px-2">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm text-slate-600 min-w-[80px] text-center">
          {page} / {totalPages}
        </span>
        <Button variant="outline" size="sm" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} className="h-8 px-2">
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function ErrorDisplay({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="text-center py-12">
      <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
      <p className="text-sm text-slate-500 mb-3">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="rounded-xl">
          Coba Lagi
        </Button>
      )}
    </div>
  );
}

function EmptyDisplay({ message }: { message: string }) {
  return (
    <div className="text-center py-12">
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   TAB 1: Dashboard
   ═══════════════════════════════════════════════════════ */
function AdminDashboardTab() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await apiGet<AdminStats>('/api/admin/stats'));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Gagal memuat statistik.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (error) return <ErrorDisplay message={error} onRetry={fetchStats} />;

  return (
    <div>
      <h2 className="text-lg font-bold text-dark mb-4">Ringkasan</h2>
      {loading ? (
        <StatsSkeleton />
      ) : stats ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AdminStatCard icon={Users} label="Total Akun" value={stats.totalUsers.toLocaleString('id-ID')} sub={`${stats.activeUsers} aktif`} color="bg-blue-50 text-blue-600" />
            <AdminStatCard icon={CreditCard} label="Pendapatan Hari Ini" value={formatRupiah(stats.todayRevenue)} sub={`Total: ${formatRupiah(stats.totalRevenue)}`} color="bg-amber-50 text-amber-600" />
            <AdminStatCard icon={TrendingUp} label="Konversi Hari Ini" value={stats.todayConverts.toLocaleString('id-ID')} sub={`${stats.totalPagesProcessed.toLocaleString('id-ID')} hal total`} color="bg-brand-50 text-brand" />
            <AdminStatCard icon={UserCheck} label="Pengguna Aktif" value={stats.activeUsers.toLocaleString('id-ID')} sub={`${stats.totalUsers} total akun`} color="bg-green-50 text-green-600" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
            <Card className="rounded-2xl border-slate-200">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-dark">{stats.totalConverts.toLocaleString('id-ID')}</p>
                <p className="text-xs text-slate-400 mt-1">Total Konversi</p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-slate-200">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-dark">{formatRupiah(stats.totalRevenue)}</p>
                <p className="text-xs text-slate-400 mt-1">Total Pendapatan</p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-slate-200">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-dark">{formatRupiah(stats.totalRefunds)}</p>
                <p className="text-xs text-slate-400 mt-1">Total Refund</p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-slate-200">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-red-500">{stats.recentFailed}</p>
                <p className="text-xs text-slate-400 mt-1">Gagal Terakhir</p>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   TAB 2: Pendaftaran
   ═══════════════════════════════════════════════════════ */
function AdminPendaftaranTab() {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [exporting, setExporting] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'ad' | 'organic' | 'lynk'>('all');
  const [approving, setApproving] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Registration | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const limit = 20;

  const fetchData = useCallback(async (p: number, q?: string, status?: string, source?: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(p), limit: String(limit) });
      if (q) params.set('search', q);
      if (status && status !== 'all') params.set('status', status);
      if (source && source !== 'all') params.set('source', source);
      const data = await apiGet<{ registrations: Registration[]; total: number; page: number }>(`/api/admin/registrations?${params.toString()}`);
      setRegistrations(data.registrations);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Gagal memuat data pendaftaran.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(1);
  }, [fetchData]);

  const handleSearch = (q: string) => {
    setSearch(q);
    fetchData(1, q, statusFilter, sourceFilter);
  };
  const handleStatusChange = (s: 'all' | 'pending' | 'approved') => {
    setStatusFilter(s);
    fetchData(1, search, s, sourceFilter);
  };
  const handleSourceChange = (s: 'all' | 'ad' | 'organic' | 'lynk') => {
    setSourceFilter(s);
    fetchData(1, search, statusFilter, s);
  };

  const handleApprove = async (id: string) => {
    setApproving(id);
    try {
      await apiPost(`/api/admin/registrations/${id}/approve`);
      toast({ title: 'Berhasil', description: 'Pendaftaran disetujui, token telah dibuat.' });
      fetchData(page, search, statusFilter, sourceFilter);
    } catch (e) {
      toast({ title: 'Gagal', description: e instanceof ApiError ? e.message : 'Gagal menyetujui.', variant: 'destructive' });
    } finally {
      setApproving(null);
    }
  };

  const handleReject = async (id: string) => {
    setRejecting(id);
    try {
      await apiPost(`/api/admin/registrations/${id}/reject`);
      toast({ title: 'Ditolak', description: 'Pendaftaran telah ditolak.' });
      fetchData(page, search, statusFilter, sourceFilter);
    } catch (e) {
      toast({ title: 'Gagal', description: e instanceof ApiError ? e.message : 'Gagal menolak.', variant: 'destructive' });
    } finally {
      setRejecting(null);
    }
  };

  const handleDelete = async (reg: Registration) => {
    setDeletingId(reg.id);
    try {
      await apiDelete(`/api/admin/registrations/${reg.id}`);
      toast({ title: 'Berhasil Dihapus', description: `Pendaftaran ${reg.nama} (${reg.email}) telah dihapus beserta semua datanya.` });
      setConfirmDelete(null);
      const newTotal = total - 1;
      const maxPage = Math.max(1, Math.ceil(newTotal / limit));
      fetchData(page > maxPage ? maxPage : page, search, statusFilter, sourceFilter);
    } catch (e) {
      toast({ title: 'Gagal', description: e instanceof ApiError ? e.message : 'Gagal menghapus.', variant: 'destructive' });
    } finally {
      setDeletingId(null);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (sourceFilter !== 'all') params.set('source', sourceFilter);

      const token = useAuthStore.getState().token;
      const bp = process.env.NEXT_PUBLIC_BASE_PATH || '';
      const res = await fetch(`${bp}/api/admin/registrations/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Gagal mengekspor');

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.headers.get('Content-Disposition')?.split('filename=')[1]?.replace(/"/g, '') || 'Pendaftaran.xlsx';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({ title: 'Berhasil', description: 'Data berhasil diekspor ke Excel.' });
    } catch (e) {
      toast({ title: 'Gagal', description: 'Gagal mengekspor data.', variant: 'destructive' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <h2 className="text-lg font-bold text-dark mb-4">Pendaftaran</h2>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input placeholder="Cari nama, email, token..." value={search} onChange={(e) => handleSearch(e.target.value)} className="pl-10 rounded-xl h-11" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {(['all', 'pending', 'approved'] as const).map((s) => (
            <Button key={s} variant={statusFilter === s ? 'default' : 'outline'} size="sm" onClick={() => handleStatusChange(s)} className="rounded-lg text-xs h-9">
              {s === 'all' ? 'Semua' : s === 'pending' ? 'Menunggu' : 'Disetujui'}
            </Button>
          ))}
          <div className="w-px bg-slate-200 mx-1 hidden sm:block" />
          {(['all', 'ad', 'organic', 'lynk'] as const).map((s) => (
            <Button key={s} variant={sourceFilter === s ? 'default' : 'outline'} size="sm" onClick={() => handleSourceChange(s)} className="rounded-lg text-xs h-9">
              {s === 'all' ? 'Semua Sumber' : s === 'ad' ? '📱 Iklan' : s === 'lynk' ? '🔗 Lynk.id' : '🌿 Organik'}
            </Button>
          ))}
          <div className="w-px bg-slate-200 mx-1 hidden sm:block" />
          <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting} className="rounded-lg text-xs h-9 gap-1.5">
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Export Excel
          </Button>
        </div>
      </div>

      {error && <ErrorDisplay message={error} onRetry={() => fetchData(page)} />}
      {loading && <TableSkeleton rows={5} cols={7} />}
      {!loading && !error && registrations.length === 0 && <EmptyDisplay message="Tidak ada data pendaftaran." />}

      {!loading && !error && registrations.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <div className="min-w-[1000px]">
              <div className="grid gap-2 px-4 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wide" style={{ gridTemplateColumns: '2.5fr 1.5fr 1fr auto auto auto 1.2fr 1fr auto' }}>
                <span>Nama</span>
                <span>Email</span>
                <span>WA</span>
                <span>Tipe</span>
                <span>Status</span>
                <span>Sumber</span>
                <span>Token</span>
                <span>Tanggal</span>
                <span>Aksi</span>
              </div>
              <div className="space-y-2 mt-1 max-h-[480px] overflow-y-auto custom-scrollbar">
                {registrations.map((reg) => {
                  const isProcessing = approving === reg.id || rejecting === reg.id;
                  return (
                    <div key={reg.id} className="grid gap-2 px-4 py-3 bg-slate-50 rounded-xl text-sm items-center" style={{ gridTemplateColumns: '2.5fr 1.5fr 1fr auto auto auto 1.2fr 1fr auto' }}>
                      <div className="min-w-0">
                        <p className="font-medium text-dark truncate">{reg.nama}</p>
                        {reg.tipeAkun === 'perusahaan' && (reg.namaPerusahaan || reg.bidangUsaha) && (
                          <p className="text-[11px] text-slate-400 truncate" title={`${reg.namaPerusahaan || ''}${reg.namaPerusahaan && reg.bidangUsaha ? ' · ' : ''}${reg.bidangUsaha || ''}`}>
                            {reg.namaPerusahaan || ''}
                            {reg.namaPerusahaan && reg.bidangUsaha ? ' · ' : ''}
                            {reg.bidangUsaha || ''}
                          </p>
                        )}
                      </div>
                      <span className="text-slate-600 truncate">{reg.email}</span>
                      <span className="text-slate-600 text-xs">{reg.whatsapp}</span>
                      <span>
                        <Badge variant="outline" className="text-xs font-normal rounded-md">
                          {reg.tipeAkun}
                        </Badge>
                      </span>
                      <span>
                        <Badge className={`text-xs rounded-md ${reg.isVerified ? 'bg-green-100 text-green-700 border-green-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>{reg.isVerified ? 'Terverifikasi' : 'Menunggu'}</Badge>
                      </span>
                      <span>
                        <Badge className={`text-xs rounded-md ${reg.source === 'ad' ? 'bg-purple-100 text-purple-700 border-purple-200' : reg.source === 'lynk' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>{reg.source === 'ad' ? 'Iklan' : reg.source === 'lynk' ? '🔗 Lynk.id' : 'Organik'}</Badge>
                      </span>
                      <span className="font-mono text-xs text-brand font-semibold">{reg.token?.token ?? '-'}</span>
                      <span className="text-xs text-slate-400">{reg.createdAt}</span>
                      <span>
                        {!reg.isVerified ? (
                          <div className="flex gap-1">
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-green-600 hover:bg-green-50" disabled={isProcessing} onClick={() => handleApprove(reg.id)}>
                              {approving === reg.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5 mr-0.5" />
                                  Setujui
                                </>
                              )}
                            </Button>
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-red-600 hover:bg-red-50" disabled={isProcessing} onClick={() => handleReject(reg.id)}>
                              {rejecting === reg.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <>
                                  <Ban className="h-3.5 w-3.5 mr-0.5" />
                                  Tolak
                                </>
                              )}
                            </Button>
                          </div>
                        ) : (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-7 px-2">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setConfirmDelete(reg)} className="text-red-600 focus:text-red-600 focus:bg-red-50 rounded-lg cursor-pointer">
                                <Trash2 className="h-4 w-4 mr-2" />
                                Hapus Pendaftaran
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <Pagination page={page} total={total} limit={limit} onPageChange={(p) => fetchData(p, search, statusFilter, sourceFilter)} />
        </>
      )}

      {/* Confirm Delete Registration Dialog */}
      <AlertDialog open={!!confirmDelete} onOpenChange={(open) => !open && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Hapus Pendaftaran
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              {confirmDelete && (
                <>
                  <p>
                    Anda akan <span className="font-semibold text-red-600">menghapus permanen</span> pendaftaran:
                  </p>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-1">
                    <p className="font-semibold text-dark">{confirmDelete.nama}</p>
                    <p className="text-sm text-slate-600">{confirmDelete.email}</p>
                    <p className="text-sm font-mono text-slate-500">{confirmDelete.token?.token ?? 'Belum punya token'}</p>
                  </div>
                  {confirmDelete.isVerified && <p className="text-xs text-red-500 font-medium">⚠️ Pendaftaran ini sudah terverifikasi. Semua data terkait akan dihapus: token, riwayat konversi, transaksi saldo, dan log penggunaan.</p>}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!deletingId}>Batal</AlertDialogCancel>
            <Button onClick={() => confirmDelete && handleDelete(confirmDelete)} disabled={!!deletingId} className="bg-red-600 hover:bg-red-700 text-white rounded-xl">
              {deletingId ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menghapus...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Trash2 className="h-4 w-4" />
                  Ya, Hapus Permanen
                </span>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   TAB 3: Pengguna / Token
   ═══════════════════════════════════════════════════════ */
/* ── Role helpers ──────────────────────────────────── */
const ROLE_CONFIG: Record<string, { label: string; icon: typeof Shield; className: string; rowClass: string }> = {
  super_admin: { label: 'Super Admin', icon: Shield, className: 'bg-slate-800 text-white border-slate-800', rowClass: 'border-l-4 border-l-slate-800 bg-slate-50' },
  staff: { label: 'Staff', icon: HardHat, className: 'bg-sky-100 text-sky-700 border-sky-300', rowClass: 'border-l-4 border-l-sky-400 bg-sky-50/50' },
  user: { label: 'User', icon: User, className: 'bg-slate-100 text-slate-600 border-slate-200', rowClass: 'bg-white' }
};

function RoleBadge({ role }: { role: string }) {
  const cfg = ROLE_CONFIG[role] || ROLE_CONFIG.user;
  const Icon = cfg.icon;
  return (
    <Badge variant="outline" className={`text-[11px] gap-1 ${cfg.className}`}>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </Badge>
  );
}

function AdminTokenTab() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<UserRow | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<UserRow | null>(null);
  const [bonusUser, setBonusUser] = useState<UserRow | null>(null);
  const [bonusLoading, setBonusLoading] = useState(false);
  const [bonusCloudUser, setBonusCloudUser] = useState('');
  const [bonusCloudPass, setBonusCloudPass] = useState('');
  const [bonusCoretaxUrl, setBonusCoretaxUrl] = useState('');
  const [bonusExisting, setBonusExisting] = useState<{ cloudUsername: string; coretaxUrl: string; sentAt: string } | null>(null);
  const limit = 20;

  // ── Adjust Saldo State ─────────────────────────────
  const [saldoUser, setSaldoUser] = useState<UserRow | null>(null);
  const [saldoAmount, setSaldoAmount] = useState('');
  const [saldoType, setSaldoType] = useState<'add' | 'deduct'>('add');
  const [saldoReason, setSaldoReason] = useState('');
  const [saldoLoading, setSaldoLoading] = useState(false);

  const fetchData = useCallback(async (p: number, q?: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(p), limit: String(limit) });
      if (q) params.set('search', q);
      const data = await apiGet<{ users: UserRow[]; total: number; page: number }>(`/api/admin/users?${params.toString()}`);
      setUsers(data.users);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Gagal memuat data pengguna.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(1);
  }, [fetchData]);

  const handleSearch = (q: string) => {
    setSearch(q);
    fetchData(1, q);
  };

  const doToggleActive = async (user: UserRow) => {
    setTogglingId(user.id);
    try {
      await apiPut(`/api/admin/users/${user.id}`, { isActive: !user.isActive });
      toast({ title: 'Berhasil', description: `${user.nama} ${!user.isActive ? 'diaktifkan' : 'dinonaktifkan'}.` });
      setConfirmToggle(null);
      fetchData(page, search);
    } catch (e) {
      toast({ title: 'Gagal', description: e instanceof ApiError ? e.message : 'Gagal mengubah status.', variant: 'destructive' });
    } finally {
      setTogglingId(null);
    }
  };

  const doDeleteUser = async (user: UserRow) => {
    setDeletingId(user.id);
    try {
      await apiDelete(`/api/admin/users/${user.id}`);
      toast({ title: 'Berhasil Dihapus', description: `Akun ${user.nama} (${user.token}) telah dihapus beserta semua datanya.` });
      setConfirmDelete(null);
      const newTotal = total - 1;
      const maxPage = Math.max(1, Math.ceil(newTotal / limit));
      fetchData(page > maxPage ? maxPage : page, search);
    } catch (e) {
      toast({ title: 'Gagal Menghapus', description: e instanceof ApiError ? e.message : 'Gagal menghapus user.', variant: 'destructive' });
    } finally {
      setDeletingId(null);
    }
  };

  const handleResetDevice = async (user: UserRow) => {
    try {
      await apiPut(`/api/admin/users/${user.id}`, { resetDeviceId: true });
      toast({ title: 'Berhasil', description: `Device lock untuk ${user.nama} (${user.token}) telah direset. User bisa login dari perangkat mana saja.` });
      fetchData(page, search);
    } catch (e) {
      toast({ title: 'Gagal', description: e instanceof ApiError ? e.message : 'Gagal reset device lock.', variant: 'destructive' });
    }
  };

  const canToggle = (u: UserRow) => u.role !== 'super_admin';
  const canDelete = (u: UserRow) => u.role !== 'super_admin';
  const hasActions = (u: UserRow) => canToggle(u) || canDelete(u);

  // ── Bonus Perusahaan ──────────────────────────────
  // ── Adjust Saldo Handler ──────────────────────────
  const handleOpenSaldo = (user: UserRow) => {
    setSaldoUser(user);
    setSaldoAmount('');
    setSaldoType('add');
    setSaldoReason('');
  };

  const handleAdjustSaldo = async () => {
    if (!saldoUser) return;
    const amount = parseInt(saldoAmount, 10);
    if (!amount || amount <= 0) {
      toast({ title: 'Error', description: 'Jumlah saldo harus lebih dari 0.', variant: 'destructive' });
      return;
    }
    if (!saldoReason.trim()) {
      toast({ title: 'Error', description: 'Alasan wajib diisi.', variant: 'destructive' });
      return;
    }
    setSaldoLoading(true);
    try {
      const result = await apiPost<{ adjustment: string; newSaldo: number }>(`/api/admin/users/${saldoUser.id}/adjust-saldo`, { amount, type: saldoType, reason: saldoReason });
      toast({ title: 'Saldo Diperbarui', description: `${saldoUser.nama}: ${result.adjustment}. Saldo baru: ${formatRupiah(result.newSaldo)}` });
      setSaldoUser(null);
      fetchData(page, search);
    } catch (e) {
      toast({ title: 'Gagal', description: e instanceof ApiError ? e.message : 'Gagal menyesuaikan saldo.', variant: 'destructive' });
    } finally {
      setSaldoLoading(false);
    }
  };

  const handleOpenBonus = async (user: UserRow) => {
    setBonusUser(user);
    setBonusCloudUser('');
    setBonusCloudPass('');
    setBonusCoretaxUrl('');
    setBonusExisting(null);
    try {
      const data = await apiGet<{ id: string; cloudUsername: string; coretaxUrl: string; sentAt: string } | null>(`/api/admin/users/${user.id}/bonus`);
      if (data) {
        setBonusExisting(data);
        setBonusCloudUser(data.cloudUsername || '');
        setBonusCoretaxUrl(data.coretaxUrl || '');
      }
    } catch {
      /* ignore, just show empty form */
    }
  };

  const handleSendBonus = async () => {
    if (!bonusUser) return;
    setBonusLoading(true);
    try {
      await apiPut(`/api/admin/users/${bonusUser.id}/bonus`, {
        cloudUsername: bonusCloudUser || undefined,
        cloudPassword: bonusCloudPass || undefined,
        coretaxUrl: bonusCoretaxUrl || undefined
      });
      toast({ title: 'Bonus Terkirim', description: `Kredensial bonus untuk ${bonusUser.nama} berhasil dikirim.` });
      setBonusUser(null);
      fetchData(page, search);
    } catch (e) {
      toast({ title: 'Gagal', description: e instanceof ApiError ? e.message : 'Gagal mengirim bonus.', variant: 'destructive' });
    } finally {
      setBonusLoading(false);
    }
  };

  // ── Create account state ─────────────────────────────
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newNama, setNewNama] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newWa, setNewWa] = useState('');
  const [newTipe, setNewTipe] = useState('individu');
  const [newRole, setNewRole] = useState('user');
  const [newNamaPerusahaan, setNewNamaPerusahaan] = useState('');
  const [newBidangUsaha, setNewBidangUsaha] = useState('');

  const resetCreateForm = () => {
    setNewNama('');
    setNewEmail('');
    setNewWa('');
    setNewTipe('individu');
    setNewRole('user');
    setNewNamaPerusahaan('');
    setNewBidangUsaha('');
  };

  const openCreate = () => {
    resetCreateForm();
    setShowCreate(true);
  };

  const isInternalRole = newRole === 'staff' || newRole === 'super_admin';
  const isPerusahaanCreate = newTipe === 'perusahaan';
  const createFormValid = newNama.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail) && newWa.trim().length >= 8 && (!isPerusahaanCreate || (newNamaPerusahaan.trim().length >= 2 && newBidangUsaha));

  const doCreateUser = async () => {
    setCreating(true);
    try {
      const payload: Record<string, unknown> = {
        nama: newNama,
        email: newEmail,
        whatsapp: newWa,
        tipeAkun: isInternalRole ? 'internal' : newTipe,
        role: newRole
      };
      if (isPerusahaanCreate) {
        payload.namaPerusahaan = newNamaPerusahaan.trim();
        payload.bidangUsaha = newBidangUsaha;
      }
      const result = await apiPost<UserRow>('/api/admin/users', payload);
      toast({
        title: 'Akun Berhasil Dibuat',
        description: `${result.nama} (${result.token}) — token telah dikirim ke ${result.email}`
      });
      setShowCreate(false);
      fetchData(1, search);
    } catch (e) {
      toast({ title: 'Gagal Membuat Akun', description: e instanceof ApiError ? e.message : 'Terjadi kesalahan.', variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-dark">Manajemen Pengguna</h2>
        <Button onClick={openCreate} className="bg-brand hover:bg-brand-dark text-white rounded-xl text-sm h-9 gap-1.5">
          <Plus className="h-4 w-4" />
          Buat Akun Baru
        </Button>
      </div>

      <div className="mb-4 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input placeholder="Cari nama, email, atau token..." value={search} onChange={(e) => handleSearch(e.target.value)} className="pl-10 rounded-xl h-11" />
      </div>

      {error && <ErrorDisplay message={error} onRetry={() => fetchData(page)} />}
      {loading && <TableSkeleton rows={5} cols={8} />}
      {!loading && !error && users.length === 0 && <EmptyDisplay message="Tidak ada data pengguna." />}

      {!loading && !error && users.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <div className="min-w-[880px]">
              {/* Header */}
              <div className="grid grid-cols-[1fr_1fr_130px_90px_100px_72px_40px] gap-2 px-4 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                <span>Pengguna</span>
                <span>Token</span>
                <span>Role</span>
                <span>Tipe</span>
                <span>Saldo</span>
                <span>Status</span>
                <span></span>
              </div>
              {/* Rows */}
              <div className="space-y-2 mt-1 max-h-[520px] overflow-y-auto custom-scrollbar">
                {users.map((u) => {
                  const roleCfg = ROLE_CONFIG[u.role] || ROLE_CONFIG.user;
                  const busy = togglingId === u.id || deletingId === u.id;
                  return (
                    <div key={u.id} className={`grid grid-cols-[1fr_1fr_130px_90px_100px_72px_40px] gap-2 px-4 py-3 rounded-xl text-sm items-center border border-slate-100 ${roleCfg.rowClass}`}>
                      {/* Pengguna: nama + email */}
                      <div className="min-w-0">
                        <p className="font-medium text-dark truncate">{u.nama}</p>
                        <p className="text-xs text-slate-400 truncate">{u.email}</p>
                      </div>
                      {/* Token */}
                      <span className="font-mono text-xs text-brand font-semibold truncate">{u.token}</span>
                      {/* Role */}
                      <RoleBadge role={u.role} />
                      {/* Tipe */}
                      <Badge variant="outline" className="text-[11px] font-normal rounded-md w-fit">
                        {u.role === 'staff' || u.role === 'super_admin' ? 'Internal' : u.tipeAkun}
                      </Badge>
                      {/* Saldo */}
                      <span className="font-medium text-dark text-xs">{u.role === 'super_admin' || u.role === 'staff' ? '∞' : formatRupiah(u.saldoRupiah)}</span>
                      {/* Status */}
                      <span className={`inline-flex items-center gap-1 text-[11px] rounded-md px-2 py-0.5 border w-fit ${u.isActive ? 'bg-green-100 text-green-700 border-green-200' : 'bg-red-100 text-red-700 border-red-200'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-green-500' : 'bg-red-500'}`} />
                        {u.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                      {/* Aksi */}
                      <span className="flex justify-center">
                        {hasActions(u) ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg hover:bg-slate-200" disabled={busy}>
                                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4 text-slate-500" />}
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48 rounded-xl">
                              {canToggle(u) && (
                                <DropdownMenuItem onClick={() => setConfirmToggle(u)} className={`rounded-lg cursor-pointer ${u.isActive ? 'text-amber-600 focus:text-amber-600 focus:bg-amber-50' : 'text-green-600 focus:text-green-600 focus:bg-green-50'}`}>
                                  {u.isActive ? (
                                    <>
                                      <Ban className="h-4 w-4 mr-2" />
                                      Nonaktifkan Akun
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle2 className="h-4 w-4 mr-2" />
                                      Aktifkan Akun
                                    </>
                                  )}
                                </DropdownMenuItem>
                              )}
                              {canToggle(u) && u.deviceId && (
                                <DropdownMenuItem onClick={() => handleResetDevice(u)} className="text-amber-600 focus:text-amber-600 focus:bg-amber-50 rounded-lg cursor-pointer">
                                  <RotateCcw className="h-4 w-4 mr-2" />
                                  Reset Device Lock
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => handleOpenSaldo(u)} className="text-blue-600 focus:text-blue-600 focus:bg-blue-50 rounded-lg cursor-pointer">
                                <span className="h-4 w-4 mr-2 font-bold">Rp</span>Atur Saldo
                              </DropdownMenuItem>
                              {u.tipeAkun === 'perusahaan' && (
                                <DropdownMenuItem onClick={() => handleOpenBonus(u)} className="text-emerald-600 focus:text-emerald-600 focus:bg-emerald-50 rounded-lg cursor-pointer">
                                  <Gift className="h-4 w-4 mr-2" />
                                  Kirim Bonus Perusahaan
                                </DropdownMenuItem>
                              )}
                              {canToggle(u) && canDelete(u) && <DropdownMenuSeparator />}
                              {canDelete(u) && (
                                <DropdownMenuItem onClick={() => setConfirmDelete(u)} className="text-red-600 focus:text-red-600 focus:bg-red-50 rounded-lg cursor-pointer">
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Hapus Pengguna
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-medium">—</span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <Pagination page={page} total={total} limit={limit} onPageChange={(p) => fetchData(p, search)} />
        </>
      )}

      {/* Confirm Toggle Dialog */}
      <AlertDialog open={!!confirmToggle} onOpenChange={(open) => !open && setConfirmToggle(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmToggle?.isActive ? 'Nonaktifkan' : 'Aktifkan'} Pengguna</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmToggle && (
                <>
                  Anda akan {confirmToggle.isActive ? 'menonaktifkan' : 'mengaktifkan'} akun <span className="font-semibold text-dark">{confirmToggle.nama}</span> ({confirmToggle.token}).
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!togglingId}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirmToggle && doToggleActive(confirmToggle)} disabled={!!togglingId} className="bg-dark hover:bg-dark/80 text-white rounded-xl">
              {togglingId ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memproses...
                </span>
              ) : (
                'Ya, Lanjutkan'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm Delete Dialog */}
      <AlertDialog open={!!confirmDelete} onOpenChange={(open) => !open && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Hapus Pengguna
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              {confirmDelete && (
                <>
                  <p>
                    Anda akan <span className="font-semibold text-red-600">menghapus permanen</span> akun:
                  </p>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-1">
                    <p className="font-semibold text-dark">{confirmDelete.nama}</p>
                    <p className="text-sm text-slate-600">{confirmDelete.email}</p>
                    <p className="text-sm font-mono text-slate-500">{confirmDelete.token}</p>
                  </div>
                  <p className="text-sm text-slate-600">
                    Sisa saldo: <span className="font-semibold text-dark">{formatRupiah(confirmDelete.saldoRupiah)}</span>
                  </p>
                  <p className="text-xs text-red-500 font-medium">⚠️ Semua data terkait akan dihapus: riwayat konversi, transaksi pembayaran, dan log penggunaan.</p>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!deletingId}>Batal</AlertDialogCancel>
            <Button onClick={() => confirmDelete && doDeleteUser(confirmDelete)} disabled={!!deletingId} className="bg-red-600 hover:bg-red-700 text-white rounded-xl">
              {deletingId ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menghapus...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Trash2 className="h-4 w-4" />
                  Ya, Hapus Permanen
                </span>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bonus Perusahaan Dialog */}
      <AlertDialog open={!!bonusUser} onOpenChange={(open) => !open && setBonusUser(null)}>
        <AlertDialogContent className="sm:max-w-[500px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-emerald-700">
              <Gift className="h-5 w-5" />
              Kirim Bonus Perusahaan
            </AlertDialogTitle>
            <AlertDialogDescription>
              {bonusUser && (
                <span>
                  Kirim kredensial bonus untuk <span className="font-semibold text-dark">{bonusUser.nama}</span> ({bonusUser.email})
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {bonusExisting && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-sm space-y-1">
              <p className="font-medium text-emerald-800">✓ Bonus sudah pernah dikirim</p>
              {bonusExisting.cloudUsername && <p className="text-emerald-700">Cloud: {bonusExisting.cloudUsername}</p>}
              {bonusExisting.coretaxUrl && <p className="text-emerald-700">Coretax: {bonusExisting.coretaxUrl}</p>}
              <p className="text-emerald-600 text-xs">Terakhir: {new Date(bonusExisting.sentAt).toLocaleString('id-ID')}</p>
              <p className="text-amber-600 text-xs mt-1">💡 Isi ulang field untuk update kredensial.</p>
            </div>
          )}

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-sm font-medium text-dark">
                <Cloud className="h-4 w-4 text-slate-500" />
                Username MAS Cloud
              </Label>
              <Input placeholder="username akun MAS Cloud" value={bonusCloudUser} onChange={(e) => setBonusCloudUser(e.target.value)} className="rounded-xl h-10" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-sm font-medium text-dark">
                <Key className="h-4 w-4 text-slate-500" />
                Password MAS Cloud
              </Label>
              <Input type="password" placeholder="password akun MAS Cloud" value={bonusCloudPass} onChange={(e) => setBonusCloudPass(e.target.value)} className="rounded-xl h-10" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-sm font-medium text-dark">
                <Link2 className="h-4 w-4 text-slate-500" />
                URL Coretax Bulk Download Extension
              </Label>
              <Input placeholder="https://..." value={bonusCoretaxUrl} onChange={(e) => setBonusCoretaxUrl(e.target.value)} className="rounded-xl h-10" />
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={bonusLoading}>Batal</AlertDialogCancel>
            <Button onClick={handleSendBonus} disabled={bonusLoading || (!bonusCloudUser && !bonusCloudPass && !bonusCoretaxUrl)} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl">
              {bonusLoading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengirim...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Send className="h-4 w-4" />
                  Kirim
                </span>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Adjust Saldo Dialog */}
      <AlertDialog open={!!saldoUser} onOpenChange={(open) => !open && setSaldoUser(null)}>
        <AlertDialogContent className="sm:max-w-[440px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-blue-700">
              <span className="font-bold">Rp</span>
              Atur Saldo Manual
            </AlertDialogTitle>
            <AlertDialogDescription>
              {saldoUser && (
                <>
                  <span className="font-semibold text-dark">{saldoUser.nama}</span> ({saldoUser.email})
                  <br />
                  <span className="text-xs text-slate-500">
                    Saldo saat ini: <span className="font-semibold text-dark">{formatRupiah(saldoUser.saldoRupiah)}</span>
                  </span>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-3 py-2">
            {/* Tipe: Tambah / Kurangi */}
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Tipe Penyesuaian</Label>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setSaldoType('add')} className={`p-2.5 rounded-xl border-2 text-center text-sm font-medium transition-all ${saldoType === 'add' ? 'border-green-400 bg-green-50 text-green-700' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                  + Tambah Saldo
                </button>
                <button type="button" onClick={() => setSaldoType('deduct')} className={`p-2.5 rounded-xl border-2 text-center text-sm font-medium transition-all ${saldoType === 'deduct' ? 'border-red-400 bg-red-50 text-red-700' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                  - Kurangi Saldo
                </button>
              </div>
            </div>

            {/* Jumlah */}
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Jumlah (Rp)</Label>
              <Input type="number" value={saldoAmount} onChange={(e) => setSaldoAmount(e.target.value)} placeholder="Contoh: 50000" min="1" className="rounded-xl h-10" />
            </div>

            {/* Alasan */}
            <div>
              <Label className="text-sm font-medium mb-1.5 block">
                Alasan <span className="text-red-500">*</span>
              </Label>
              <textarea value={saldoReason} onChange={(e) => setSaldoReason(e.target.value)} placeholder="Contoh: Koreksi pembayaran QRIS yang tidak terdeteksi webhook" rows={2} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand resize-none" />
              <p className="text-[11px] text-slate-400 mt-1">Akan tercatat di riwayat wallet user.</p>
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={saldoLoading}>Batal</AlertDialogCancel>
            <Button onClick={handleAdjustSaldo} disabled={saldoLoading || !saldoAmount || !saldoReason.trim()} className={`rounded-xl text-white ${saldoType === 'add' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
              {saldoLoading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memproses...
                </span>
              ) : (
                <span>{saldoType === 'add' ? 'Tambah' : 'Kurangi'} Saldo</span>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create User Dialog */}
      <AlertDialog
        open={showCreate}
        onOpenChange={(open) => {
          if (!open) setShowCreate(false);
        }}>
        <AlertDialogContent className="sm:max-w-[480px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-brand" />
              Buat Akun Baru
            </AlertDialogTitle>
            <AlertDialogDescription>Buat akun langsung tanpa proses pendaftaran. Token akan di-generate otomatis dan dikirim ke email user.</AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-3 py-2">
            {/* Role */}
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Role</Label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { value: 'user', label: 'User', desc: 'Pengguna biasa', icon: User, active: 'bg-slate-100 border-slate-300 text-dark' },
                    { value: 'staff', label: 'Staff', desc: 'Konverter internal', icon: HardHat, active: 'bg-sky-100 border-sky-300 text-sky-700' },
                    { value: 'super_admin', label: 'Super Admin', desc: 'Akses penuh', icon: Shield, active: 'bg-slate-800 border-slate-800 text-white' }
                  ] as const
                ).map((r) => (
                  <button key={r.value} type="button" onClick={() => setNewRole(r.value)} className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 text-center transition-all ${newRole === r.value ? r.active + ' ring-2 ring-offset-1 ring-brand/30' : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'}`}>
                    <r.icon className="h-5 w-5" />
                    <span className="text-xs font-semibold">{r.label}</span>
                    <span className="text-[10px] leading-tight opacity-70">{r.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Nama */}
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Nama Lengkap</Label>
              <Input value={newNama} onChange={(e) => setNewNama(e.target.value)} placeholder="Contoh: Ahmad Fauzi" className="rounded-xl h-10" />
            </div>

            {/* Email */}
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Email</Label>
              <Input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="contoh@email.com" className="rounded-xl h-10" />
            </div>

            {/* WhatsApp */}
            <div>
              <Label className="text-sm font-medium mb-1.5 block">WhatsApp</Label>
              <Input value={newWa} onChange={(e) => setNewWa(e.target.value)} placeholder="081234567890" className="rounded-xl h-10" />
            </div>

            {/* Tipe Akun — tersembunyi untuk role internal */}
            {!isInternalRole && (
              <div>
                <Label className="text-sm font-medium mb-1.5 block">Tipe Akun</Label>
                <div className="grid grid-cols-2 gap-2">
                  {(['individu', 'perusahaan'] as const).map((t) => (
                    <button key={t} type="button" onClick={() => setNewTipe(t)} className={`px-4 py-2 rounded-xl border-2 text-sm font-medium transition-all ${newTipe === t ? 'border-brand bg-brand/5 text-brand' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                      {t === 'individu' ? '👤 Individu' : '🏢 Perusahaan'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Nama Perusahaan & Bidang Usaha (khusus perusahaan) */}
            {newTipe === 'perusahaan' && (
              <>
                <div>
                  <Label className="text-sm font-medium mb-1.5 block">Nama Perusahaan</Label>
                  <Input value={newNamaPerusahaan} onChange={(e) => setNewNamaPerusahaan(e.target.value)} placeholder="PT. Contoh Perusahaan" className="rounded-xl h-10" />
                </div>
                <div>
                  <Label className="text-sm font-medium mb-1.5 block">Bidang Usaha</Label>
                  <select value={newBidangUsaha} onChange={(e) => setNewBidangUsaha(e.target.value)} className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <option value="">Pilih bidang usaha</option>
                    <option value="Perdagangan">Perdagangan</option>
                    <option value="Jasa Selain Konstruksi">Jasa Selain Konstruksi</option>
                    <option value="Jasa Konstruksi">Jasa Konstruksi</option>
                    <option value="Manufaktur">Manufaktur</option>
                    <option value="Pertambangan">Pertambangan</option>
                    <option value="Pengelolaan SDA">Pengelolaan SDA</option>
                    <option value="Transportasi dan Pergudangan">Transportasi dan Pergudangan</option>
                    <option value="Informasi dan Komunikasi">Informasi dan Komunikasi</option>
                  </select>
                </div>
              </>
            )}

            {(newRole === 'staff' || newRole === 'super_admin') && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700">Akun {newRole === 'super_admin' ? 'Super Admin' : 'Staff'} akan dibuat dengan akses unlimited (saldo ∞, halaman gratis ∞) dan tidak dikenakan biaya.</p>
              </div>
            )}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={creating}>Batal</AlertDialogCancel>
            <Button onClick={doCreateUser} disabled={!createFormValid || creating} className="bg-brand hover:bg-brand-dark text-white rounded-xl">
              {creating ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Membuat...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Buat Akun
                </span>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   TAB 4: Pembayaran (Top-up History)
   ═══════════════════════════════════════════════════════ */
function AdminPembayaranTab() {
  const [topups, setTopups] = useState<TopupAdmin[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const limit = 20;

  const fetchData = useCallback(async (p: number, status?: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(p), limit: String(limit) });
      if (status && status !== 'all') params.set('status', status);
      const data = await apiGet<{ items: TopupAdmin[]; total: number; page: number }>(`/api/admin/topup?${params.toString()}`);
      setTopups(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Gagal memuat riwayat pembayaran.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(1);
  }, [fetchData]);

  const handleStatusChange = (s: string) => {
    setStatusFilter(s);
    fetchData(1, s);
  };

  const statusConfig: Record<string, { label: string; className: string }> = {
    pending: { label: 'Menunggu', className: 'bg-amber-100 text-amber-700' },
    success: { label: 'Berhasil', className: 'bg-green-100 text-green-700' },
    failed: { label: 'Gagal', className: 'bg-red-100 text-red-700' },
    expired: { label: 'Kedaluwarsa', className: 'bg-slate-100 text-slate-600' }
  };

  return (
    <div>
      <h2 className="text-lg font-bold text-dark mb-4">Riwayat Pembayaran</h2>

      <div className="flex gap-2 mb-4 flex-wrap">
        {['all', 'pending', 'success', 'failed', 'expired'].map((s) => (
          <Button key={s} variant={statusFilter === s ? 'default' : 'outline'} size="sm" onClick={() => handleStatusChange(s)} className="rounded-lg text-xs h-9">
            {s === 'all' ? 'Semua' : (statusConfig[s]?.label ?? s)}
          </Button>
        ))}
      </div>

      {error && <ErrorDisplay message={error} onRetry={() => fetchData(page)} />}
      {loading && <TableSkeleton rows={5} cols={7} />}
      {!loading && !error && topups.length === 0 && <EmptyDisplay message="Tidak ada data pembayaran." />}

      {!loading && !error && topups.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <div className="min-w-[800px]">
              <div className="grid grid-cols-7 gap-2 px-4 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                <span>Tanggal</span>
                <span>User</span>
                <span>Nominal</span>
                <span>Order ID</span>
                <span>Status</span>
                <span>Dibayar</span>
                <span>Gateway</span>
              </div>
              <div className="space-y-2 mt-1 max-h-[480px] overflow-y-auto custom-scrollbar">
                {topups.map((t) => {
                  const cfg = statusConfig[t.status] || { label: t.status, className: 'bg-slate-100 text-slate-600' };
                  return (
                    <div key={t.id} className="grid grid-cols-7 gap-2 px-4 py-3 bg-slate-50 rounded-xl text-sm items-center">
                      <span className="text-xs text-slate-500">{t.createdAt}</span>
                      <span className="truncate">
                        <div className="font-medium text-sm truncate">{t.user.nama}</div>
                        <div className="text-xs text-slate-400 truncate">{t.user.email}</div>
                      </span>
                      <span className="font-semibold text-dark">{formatRupiah(t.amount)}</span>
                      <span className="font-mono text-[10px] text-slate-400">{t.gatewayOrderId}</span>
                      <span>
                        <Badge className={`text-xs rounded-md ${cfg.className}`}>{cfg.label}</Badge>
                      </span>
                      <span className="text-xs text-slate-500">{t.paidAt ?? '-'}</span>
                      <span className="text-xs text-slate-400">{t.gatewayStatus ?? '-'}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <Pagination page={page} total={total} limit={limit} onPageChange={(p) => fetchData(p, statusFilter)} />
        </>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   TAB 5: Transaksi (Convert Logs)
   ═══════════════════════════════════════════════════════ */
function AdminTransaksiTab() {
  const [logs, setLogs] = useState<ConvertLogAdmin[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refundTarget, setRefundTarget] = useState<ConvertLogAdmin | null>(null);
  const [refunding, setRefunding] = useState(false);
  const limit = 20;

  const fetchData = useCallback(async (p: number) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(p), limit: String(limit) });
      const data = await apiGet<{ logs: ConvertLogAdmin[]; total: number; page: number }>(`/api/admin/convert?${params.toString()}`);
      setLogs(data.logs);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Gagal memuat data transaksi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(1);
  }, [fetchData]);

  const handleRefund = async () => {
    if (!refundTarget) return;
    setRefunding(true);
    try {
      const result = await apiPost<{ refundAmount: number; newSaldo: number }>(`/api/admin/convert/${refundTarget.id}/refund`);
      toast({ title: 'Refund Berhasil', description: `Refund ${formatRupiah(result.refundAmount)} ke ${refundTarget.user.nama}.` });
      setRefundTarget(null);
      fetchData(page);
    } catch (e) {
      toast({ title: 'Refund Gagal', description: e instanceof ApiError ? e.message : 'Gagal melakukan refund.', variant: 'destructive' });
    } finally {
      setRefunding(false);
    }
  };

  const statusColor = (s: string) =>
    ({
      success: 'bg-green-100 text-green-700',
      failed: 'bg-red-100 text-red-700',
      refunded: 'bg-slate-100 text-slate-600',
      processing: 'bg-amber-100 text-amber-700',
      pending: 'bg-slate-100 text-slate-600'
    })[s] || 'bg-slate-100 text-slate-600';

  const statusLabel = (s: string) =>
    ({
      success: 'Berhasil',
      failed: 'Gagal',
      refunded: 'Di-refund',
      processing: 'Proses',
      pending: 'Pending'
    })[s] || s;

  return (
    <div>
      <h2 className="text-lg font-bold text-dark mb-4">Log Konversi</h2>

      {error && <ErrorDisplay message={error} onRetry={() => fetchData(page)} />}
      {loading && <TableSkeleton rows={5} cols={9} />}
      {!loading && !error && logs.length === 0 && <EmptyDisplay message="Tidak ada data konversi." />}

      {!loading && !error && logs.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <div className="min-w-[950px]">
              <div className="grid grid-cols-9 gap-2 px-4 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                <span>Tanggal</span>
                <span>User</span>
                <span>Tool</span>
                <span>File</span>
                <span>Hal</span>
                <span>Biaya</span>
                <span>IP Address</span>
                <span>Status</span>
                <span>Aksi</span>
              </div>
              <div className="space-y-2 mt-1 max-h-[480px] overflow-y-auto custom-scrollbar">
                {logs.map((log) => (
                  <div key={log.id} className="grid grid-cols-9 gap-2 px-4 py-3 bg-slate-50 rounded-xl text-sm items-center">
                    <span className="text-xs text-slate-500">{log.createdAt}</span>
                    <span className="truncate">
                      <div className="font-medium text-sm truncate">{log.user.nama}</div>
                      <div className="text-xs text-slate-400 truncate">{log.user.email}</div>
                    </span>
                    <span className="text-xs text-slate-600">{getToolLabel(log.toolSlug)}</span>
                    <span className="text-xs text-slate-600 truncate max-w-[120px]">{log.fileName || '-'}</span>
                    <span className="text-xs text-slate-600">{log.pages}</span>
                    <span className="font-medium text-dark text-xs">{log.costRupiah === 0 ? 'Gratis' : formatRupiah(log.costRupiah)}</span>
                    <span className="text-xs text-slate-500 font-mono">{log.ipAddress || '-'}</span>
                    <span>
                      <Badge className={`text-xs rounded-md ${statusColor(log.status)}`}>{statusLabel(log.status)}</Badge>
                    </span>
                    <span>
                      {log.status === 'success' && log.costRupiah > 0 && (
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => setRefundTarget(log)}>
                          <RotateCcw className="h-3.5 w-3.5 mr-1" />
                          Refund
                        </Button>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <Pagination page={page} total={total} limit={limit} onPageChange={(p) => fetchData(p)} />
        </>
      )}

      <AlertDialog open={!!refundTarget} onOpenChange={(open) => !open && setRefundTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi Refund</AlertDialogTitle>
            <AlertDialogDescription>
              {refundTarget && (
                <>
                  Refund untuk <span className="font-semibold text-dark">{refundTarget.fileName || 'file'}</span> milik <span className="font-semibold text-dark">{refundTarget.user.nama}</span>.<br />
                  <br />
                  Biaya dikembalikan: <span className="font-semibold text-dark">{formatRupiah(refundTarget.costRupiah)}</span>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={refunding}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleRefund} disabled={refunding} className="bg-red-600 hover:bg-red-700 text-white rounded-xl">
              {refunding ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memproses...
                </span>
              ) : (
                'Ya, Refund Sekarang'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   TAB 6: Pengaturan Sistem
   ═══════════════════════════════════════════════════════ */
function AdminSettingsTab() {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [toolConfigs, setToolConfigs] = useState<ToolConfigAdmin[]>([]);
  const [vouchers, setVouchers] = useState<VoucherAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [hargaPerHalaman, setHargaPerHalaman] = useState('1000');
  const [hargaRenamePerFile, setHargaRenamePerFile] = useState('100');
  const [bonusSaldo, setBonusSaldo] = useState('10000');
  const [minTopup, setMinTopup] = useState('10000');
  const [deviceLock, setDeviceLock] = useState(false);
  const [maxFileSize, setMaxFileSize] = useState('50');
  const [maxFilesPerBatch, setMaxFilesPerBatch] = useState('500');

  // ── Email Template ───────────────────────────────────
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [smtpStatus, setSmtpStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [testEmailTo, setTestEmailTo] = useState('');
  const [testEmailSending, setTestEmailSending] = useState(false);
  const [showEmailDefaults, setShowEmailDefaults] = useState(false);

  const [toolStatuses, setToolStatuses] = useState<Record<string, boolean>>({});
  const [maintenanceStatuses, setMaintenanceStatuses] = useState<Record<string, boolean>>({});
  const [toolToggling, setToolToggling] = useState<string | null>(null);

  const [voucherCode, setVoucherCode] = useState('');
  const [voucherBonus, setVoucherBonus] = useState('5000');
  const [voucherMinTopup, setVoucherMinTopup] = useState('50000');
  const [voucherMaxUses, setVoucherMaxUses] = useState('');
  const [voucherExpires, setVoucherExpires] = useState('');
  const [showVoucherForm, setShowVoucherForm] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<VoucherAdmin | null>(null);
  const [voucherSaving, setVoucherSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [settingsData, toolsData, vouchersData, emailTestData] = await Promise.all([apiGet<{ settings: SystemSettings }>('/api/admin/settings'), apiGet<ToolConfigAdmin[]>('/api/admin/tools'), apiGet<VoucherAdmin[]>('/api/admin/promos'), apiGet<{ smtpConfigured: boolean; smtp: { ok: boolean; message: string }; defaults: { subject: string; body: string } }>('/api/admin/email-test')]);

      const s = settingsData.settings;
      setSettings(s);
      setHargaPerHalaman(s.default_price_per_page ?? '1000');
      setHargaRenamePerFile(s.price_rename_per_file ?? '100');
      setBonusSaldo(s.bonus_saldo ?? '10000');
      setMinTopup(s.min_topup_amount ?? '10000');
      setDeviceLock(s.device_lock_enabled === 'true');
      setMaxFileSize(s.max_file_size_mb ?? '50');
      setMaxFilesPerBatch(s.max_files_per_batch ?? '500');
      setEmailSubject(s.email_subject ?? '');
      setEmailBody(s.email_body ?? '');

      setToolConfigs(toolsData);
      setToolStatuses(Object.fromEntries(toolsData.map((t) => [t.slug, t.isActive])));
      setMaintenanceStatuses(Object.fromEntries(toolsData.map((t) => [t.slug, t.isMaintenance])));
      setVouchers(vouchersData);
      setSmtpConfigured(emailTestData.smtpConfigured);
      setSmtpStatus(emailTestData.smtp);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Gagal memuat pengaturan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveSettings = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await apiPut('/api/admin/settings', {
        settings: {
          default_price_per_page: hargaPerHalaman,
          price_rename_per_file: hargaRenamePerFile,
          bonus_saldo: bonusSaldo,
          min_topup_amount: minTopup,
          device_lock_enabled: String(deviceLock),
          max_file_size_mb: maxFileSize,
          max_files_per_batch: maxFilesPerBatch,
          email_subject: emailSubject,
          email_body: emailBody
        }
      });
      setSaved(true);
      toast({ title: 'Berhasil', description: 'Pengaturan sistem berhasil disimpan.' });
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      toast({ title: 'Gagal', description: e instanceof ApiError ? e.message : 'Gagal menyimpan.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmailTo.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmailTo.trim())) {
      toast({ title: 'Peringatan', description: 'Masukkan alamat email yang valid.', variant: 'destructive' });
      return;
    }
    setTestEmailSending(true);
    try {
      await apiPost('/api/admin/email-test', { to: testEmailTo.trim() });
      toast({ title: 'Email Terkirim', description: `Email test berhasil dikirim ke ${testEmailTo.trim()}. Cek inbox/spam.` });
    } catch (e) {
      toast({ title: 'Gagal', description: e instanceof ApiError ? e.message : 'Gagal mengirim email.', variant: 'destructive' });
    } finally {
      setTestEmailSending(false);
    }
  };

  const handleResetToDefault = () => {
    setEmailSubject('Token Login Anda — MAS Digital Converter');
    setEmailBody('');
    toast({ title: 'Reset', description: 'Template email direset ke default. Klik Simpan untuk menerapkan.' });
  };

  const handleToolToggle = async (slug: string, field: 'isActive' | 'isMaintenance', value: boolean) => {
    const prevMap = field === 'isActive' ? toolStatuses : maintenanceStatuses;
    const setMap = field === 'isActive' ? setToolStatuses : setMaintenanceStatuses;
    setToolToggling(slug);
    try {
      await apiPut(`/api/admin/tools/${slug}`, { [field]: value });
      setMap((prev) => ({ ...prev, [slug]: value }));
      toast({ title: 'Berhasil', description: `Status tool diperbarui.` });
    } catch (e) {
      setMap((prev) => ({ ...prev, [slug]: prevMap[slug] }));
      toast({ title: 'Gagal', description: e instanceof ApiError ? e.message : 'Gagal mengubah status.', variant: 'destructive' });
    } finally {
      setToolToggling(null);
    }
  };

  const handleSaveVoucher = async () => {
    if (!voucherCode.trim()) {
      toast({ title: 'Peringatan', description: 'Kode voucher wajib diisi.', variant: 'destructive' });
      return;
    }
    setVoucherSaving(true);
    try {
      const payload: Record<string, unknown> = {
        code: voucherCode.trim().toUpperCase(),
        bonusPages: parseInt(voucherBonus) || 5,
        minTopupAmount: parseInt(voucherMinTopup) || 50000
      };
      if (voucherMaxUses) payload.maxUses = parseInt(voucherMaxUses);
      if (voucherExpires) payload.expiresAt = voucherExpires;

      if (editingVoucher) {
        await apiPut(`/api/admin/promos/${editingVoucher.id}`, payload);
        toast({ title: 'Berhasil', description: 'Voucher diperbarui.' });
      } else {
        await apiPost('/api/admin/promos', payload);
        toast({ title: 'Berhasil', description: 'Voucher dibuat.' });
      }
      setShowVoucherForm(false);
      setEditingVoucher(null);
      resetVoucherForm();
      fetchData();
    } catch (e) {
      toast({ title: 'Gagal', description: e instanceof ApiError ? e.message : 'Gagal menyimpan voucher.', variant: 'destructive' });
    } finally {
      setVoucherSaving(false);
    }
  };

  const resetVoucherForm = () => {
    setVoucherCode('');
    setVoucherBonus('5000');
    setVoucherMinTopup('50000');
    setVoucherMaxUses('');
    setVoucherExpires('');
  };

  const handleDeleteVoucher = async (id: string) => {
    try {
      await apiDelete(`/api/admin/promos/${id}`);
      toast({ title: 'Berhasil', description: 'Voucher dihapus.' });
      fetchData();
    } catch (e) {
      toast({ title: 'Gagal', description: e instanceof ApiError ? e.message : 'Gagal menghapus.', variant: 'destructive' });
    }
  };

  const openEditVoucher = (v: VoucherAdmin) => {
    setEditingVoucher(v);
    setVoucherCode(v.code);
    setVoucherBonus(String(v.bonusPages));
    setVoucherMinTopup(String(v.minTopupAmount));
    setVoucherMaxUses(v.maxUses ? String(v.maxUses) : '');
    setVoucherExpires(v.expiresAt ? v.expiresAt.split('T')[0] : '');
    setShowVoucherForm(true);
  };

  if (error) return <ErrorDisplay message={error} onRetry={fetchData} />;
  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-7 w-40" />
        {[1, 2, 3].map((i) => (
          <Card key={i} className="rounded-2xl border-slate-200">
            <CardHeader className="pb-3">
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-4">
                <Skeleton className="h-11 rounded-xl" />
                <Skeleton className="h-11 rounded-xl" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-dark">Pengaturan Sistem</h2>

      {/* Harga & Bonus */}
      <Card className="rounded-2xl border-slate-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-dark">Harga & Bonus</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Harga per Halaman (Rp)</Label>
              <Input type="number" value={hargaPerHalaman} onChange={(e) => setHargaPerHalaman(e.target.value)} className="rounded-xl h-11" />
            </div>
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Harga Rename per File (Rp)</Label>
              <Input type="number" value={hargaRenamePerFile} onChange={(e) => setHargaRenamePerFile(e.target.value)} className="rounded-xl h-11" />
            </div>
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Bonus Saldo Akun Baru (Rp)</Label>
              <Input type="number" value={bonusSaldo} onChange={(e) => setBonusSaldo(e.target.value)} className="rounded-xl h-11" />
              <p className="text-[10px] text-slate-400 mt-1">Saldo gratis yang diberikan ke akun baru saat pertama kali terdaftar.</p>
            </div>
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Minimum Top-up (Rp)</Label>
              <Input type="number" value={minTopup} onChange={(e) => setMinTopup(e.target.value)} className="rounded-xl h-11" />
            </div>
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Max Ukuran File (MB)</Label>
              <Input type="number" value={maxFileSize} onChange={(e) => setMaxFileSize(e.target.value)} className="rounded-xl h-11" />
              <p className="text-[10px] text-slate-400 mt-1">Rekomendasi: 50MB (cukup untuk PDF besar/scanned). Jika batch 500 file, total upload bisa sangat besar.</p>
            </div>
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Max File per Batch</Label>
              <Input type="number" value={maxFilesPerBatch} onChange={(e) => setMaxFilesPerBatch(e.target.value)} className="rounded-xl h-11" />
              <p className="text-[10px] text-slate-400 mt-1">Jumlah maksimal file yang bisa diupload sekaligus dalam 1 batch.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tool Status */}
      <Card className="rounded-2xl border-slate-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-dark">Status Tools</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {TOOLS.map((tool) => {
              const tc = toolConfigs.find((t) => t.slug === tool.slug);
              const isToggling = toolToggling === tool.slug;
              return (
                <div key={tool.slug} className="flex items-center justify-between py-2.5 px-3 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-dark">{tool.name}</span>
                    {tc && (
                      <span className="text-xs text-slate-400">
                        {formatRupiah(tc.pricePerUnit)}/{tc.pricingUnit === 'page' ? 'hal' : 'file'}
                      </span>
                    )}
                  </div>
                  {isToggling ? <Loader2 className="h-4 w-4 animate-spin text-slate-400" /> : <Switch checked={toolStatuses[tool.slug] ?? true} onCheckedChange={(checked) => handleToolToggle(tool.slug, 'isActive', checked)} />}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Maintenance */}
      <Card className="rounded-2xl border-slate-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-dark">Maintenance Mode</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {TOOLS.map((tool) => {
              const isToggling = toolToggling === tool.slug;
              return (
                <div key={tool.slug} className="flex items-center justify-between py-2.5 px-3 bg-amber-50/50 rounded-xl">
                  <span className="text-sm font-medium text-dark">{tool.name}</span>
                  {isToggling ? <Loader2 className="h-4 w-4 animate-spin text-slate-400" /> : <Switch checked={maintenanceStatuses[tool.slug] ?? false} onCheckedChange={(checked) => handleToolToggle(tool.slug, 'isMaintenance', checked)} />}
                </div>
              );
            })}
          </div>
          <p className="text-xs text-amber-600 mt-3">Aktifkan maintenance untuk menonaktifkan sementara tool tertentu.</p>
        </CardContent>
      </Card>

      {/* Voucher */}
      <Card className="rounded-2xl border-slate-200">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-dark">Voucher</CardTitle>
            {!showVoucherForm && (
              <Button variant="outline" size="sm" onClick={() => setShowVoucherForm(true)} className="rounded-xl text-xs h-8">
                <Plus className="h-3.5 w-3.5 mr-1" />
                Tambah Voucher
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {showVoucherForm && (
            <div className="space-y-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <Label className="text-sm font-medium mb-1.5 block">Kode Voucher</Label>
                <Input value={voucherCode} onChange={(e) => setVoucherCode(e.target.value)} className="rounded-xl h-11" placeholder="MAS-PROMO2026" />
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <Label className="text-sm font-medium mb-1.5 block">Nominal Saldo (Rp)</Label>
                  <Input type="number" value={voucherBonus} onChange={(e) => setVoucherBonus(e.target.value)} className="rounded-xl h-11" placeholder="5000" />
                </div>
                <div>
                  <Label className="text-sm font-medium mb-1.5 block">Min. Topup</Label>
                  <Input type="number" value={voucherMinTopup} onChange={(e) => setVoucherMinTopup(e.target.value)} className="rounded-xl h-11" />
                </div>
                <div>
                  <Label className="text-sm font-medium mb-1.5 block">Maks. Pakai</Label>
                  <Input type="number" value={voucherMaxUses} onChange={(e) => setVoucherMaxUses(e.target.value)} className="rounded-xl h-11" placeholder="Unlimited" />
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium mb-1.5 block">Tanggal Kadaluarsa</Label>
                <Input type="date" value={voucherExpires} onChange={(e) => setVoucherExpires(e.target.value)} className="rounded-xl h-11" />
              </div>
              <div className="flex items-center gap-2">
                <Button onClick={handleSaveVoucher} disabled={voucherSaving} className="bg-brand hover:bg-brand-dark text-white rounded-xl text-sm h-9">
                  {voucherSaving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}
                  {editingVoucher ? 'Perbarui' : 'Simpan'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowVoucherForm(false);
                    setEditingVoucher(null);
                  }}
                  className="rounded-xl h-9">
                  Batal
                </Button>
              </div>
            </div>
          )}
          {vouchers.length === 0 && !showVoucherForm ? (
            <p className="text-sm text-slate-400 text-center py-4">Belum ada voucher.</p>
          ) : (
            <div className="space-y-2">
              {vouchers.map((v) => (
                <div key={v.id} className="flex items-center justify-between py-2.5 px-3 bg-slate-50 rounded-xl">
                  <div>
                    <p className="text-sm font-mono font-bold text-dark">{v.code}</p>
                    <p className="text-xs text-slate-400">
                      +Rp{v.bonusPages.toLocaleString('id-ID')} saldo &middot; Min. Rp{v.minTopupAmount.toLocaleString('id-ID')} &middot; {v.currentUses}/{v.maxUses || '∞'} pakai{v.expiresAt ? <span> &middot; Kadaluarsa: {v.expiresAt.split('T')[0]}</span> : null}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {!v.isActive && (
                      <Badge variant="secondary" className="text-xs bg-slate-200 text-slate-600">
                        Nonaktif
                      </Badge>
                    )}
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => openEditVoucher(v)}>
                      <Pencil className="h-3.5 w-3.5 text-slate-400" />
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => handleDeleteVoucher(v.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-red-400" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Device Lock */}
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-dark">Device Lock</p>
              <p className="text-xs text-slate-400 mt-0.5">Batasi akses akun hanya dari 1 device.</p>
            </div>
            <Switch checked={deviceLock} onCheckedChange={setDeviceLock} />
          </div>
        </CardContent>
      </Card>

      {/* Email Template */}
      <Card className="rounded-2xl border-slate-200">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-dark flex items-center gap-2">📧 Template Email Token</CardTitle>
            <div className="flex items-center gap-2">
              {smtpStatus && <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${smtpStatus.ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>SMTP: {smtpStatus.ok ? 'Terhubung' : 'Tidak Terhubung'}</span>}
              {!smtpConfigured && <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">SMTP belum dikonfigurasi</span>}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* SMTP Status Detail */}
          {smtpStatus && <div className={`text-xs px-3 py-2 rounded-lg ${smtpStatus.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{smtpStatus.message}</div>}

          {/* Subject */}
          <div>
            <Label className="text-sm font-medium mb-1.5 block">Subject Email</Label>
            <Input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} placeholder="Token Login Anda — MAS Digital Converter" className="rounded-xl h-10" />
            <p className="text-[10px] text-slate-400 mt-1">
              Placeholder: {'{{nama}}'}, {'{{token}}'}, {'{{tahun}}'}
            </p>
          </div>

          {/* Body */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label className="text-sm font-medium">Body HTML Email</Label>
              <button type="button" onClick={() => setShowEmailDefaults(!showEmailDefaults)} className="text-xs text-brand hover:underline">
                {showEmailDefaults ? 'Sembunyikan default' : 'Lihat template default'}
              </button>
            </div>
            <textarea value={emailBody} onChange={(e) => setEmailBody(e.target.value)} placeholder="Kosongkan untuk menggunakan template default..." className="w-full min-h-[180px] rounded-xl border border-input bg-background px-3 py-2.5 text-sm font-mono ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y" />
            <p className="text-[10px] text-slate-400 mt-1">
              Placeholder: {'{{nama}}'}, {'{{token}}'}, {'{{tahun}}'}. Kosongkan = gunakan template default bawaan sistem.
            </p>
          </div>

          {/* Default template preview */}
          {showEmailDefaults && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-48 overflow-y-auto">
              <p className="text-xs font-medium text-slate-500 mb-2">Template Default (digunakan saat body kosong):</p>
              <pre className="text-[10px] text-slate-600 whitespace-pre-wrap break-all font-mono leading-relaxed">{'<div style="font-family: Arial, sans-serif; ...">\n  ...\n  <p>Halo <strong>{{nama}}</strong>,</p>\n  <p>Pendaftaran Anda telah berhasil!</p>\n  <p style="...font-size: 28px...">{{token}}</p>\n  ...\n</div>'}</pre>
            </div>
          )}

          {/* Reset + Test */}
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-3">
            <Button variant="outline" size="sm" onClick={handleResetToDefault} className="rounded-xl text-xs h-9">
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset ke Default
            </Button>
            <div className="flex items-end gap-2 flex-1 w-full sm:w-auto">
              <div className="flex-1">
                <Input value={testEmailTo} onChange={(e) => setTestEmailTo(e.target.value)} placeholder="email@test.com" className="rounded-xl h-9 text-xs" />
              </div>
              <Button onClick={handleTestEmail} disabled={testEmailSending || !testEmailTo.trim()} className="rounded-xl text-xs h-9 whitespace-nowrap">
                {testEmailSending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {testEmailSending ? 'Mengirim...' : 'Kirim Test Email'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save button */}
      <div className="flex items-center gap-3">
        <Button onClick={handleSaveSettings} disabled={saving} className="bg-brand hover:bg-brand-dark text-white rounded-xl font-semibold">
          {saving ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Menyimpan...
            </span>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Simpan Pengaturan
            </>
          )}
        </Button>
        {saved && <span className="text-sm text-green-600 font-medium">Pengaturan tersimpan!</span>}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   Super Admin Dashboard (Main Layout)
   ═══════════════════════════════════════════════════════ */
export default function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const tabs: Record<string, React.ComponentType> = {
    dashboard: AdminDashboardTab,
    pendaftaran: AdminPendaftaranTab,
    token: AdminTokenTab,
    pembayaran: AdminPembayaranTab,
    transaksi: AdminTransaksiTab,
    settings: AdminSettingsTab
  };

  const ActiveTabComponent = tabs[activeTab];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar — Desktop */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 bg-dark text-white z-40">
        <div className="p-4 border-b border-white/10">
          <Link href="/">
            <img src="https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/mas-digital-converter.webp" alt="Super Admin" className="h-7 w-auto brightness-0 invert" />
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${activeTab === item.id ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
                <Icon className="h-4.5 w-4.5" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="p-4 border-t border-white/10 space-y-2">
          <Link href="/" className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke User
          </Link>
          <button onClick={onLogout} className="flex items-center gap-2 text-sm text-slate-400 hover:text-red-400 transition-colors w-full">
            <LogOut className="h-4 w-4" />
            Logout Super Admin
          </button>
        </div>
      </aside>

      {/* Sidebar — Mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-60 bg-dark text-white h-full">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <img src="https://cdn.masconsulting.co.id/buraq/assets/img/app-tools/mas-digital-converter.webp" alt="Super Admin" className="h-7 w-auto brightness-0 invert" />
              <button onClick={() => setSidebarOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <nav className="p-3 space-y-1">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${activeTab === item.id ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
                    <Icon className="h-4.5 w-4.5" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 md:ml-60">
        <header className="md:hidden sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
          <div className="flex items-center justify-between h-14 px-4">
            <button onClick={() => setSidebarOpen(true)} className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
              <Menu className="h-5 w-5 text-slate-600" />
            </button>
            <span className="text-sm font-bold text-dark">Super Admin Panel</span>
            <div className="w-8" />
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8">{ActiveTabComponent && <ActiveTabComponent />}</div>
      </div>
    </div>
  );
}
