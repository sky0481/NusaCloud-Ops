import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import {
  TrendingUp,
  ShoppingBag,
  Store,
  AlertTriangle,
  FileDown,
  FileSpreadsheet,
  ArrowRight,
  Award,
  ShieldCheck,
} from 'lucide-react';
import { ActiveTab, ActivityLog, Branch, InventoryItem, SalesRecord, UserSession } from '../types';
import {
  exportExecutiveSummaryPDF,
  exportSalesToExcel,
  formatRupiah,
} from '../lib/exportUtils';

interface DashboardViewProps {
  session: UserSession;
  branches: Branch[];
  inventory: InventoryItem[];
  sales: SalesRecord[];
  logs: ActivityLog[];
  onNavigate: (tab: ActiveTab) => void;
  onExportLogged: (details: string) => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  session,
  branches,
  inventory,
  sales,
  logs,
  onNavigate,
  onExportLogged,
}) => {
  const scopedBranches = useMemo(
    () =>
      session.role === 'kepala_cabang' && session.branchId
        ? branches.filter((b) => b.id === session.branchId)
        : branches,
    [branches, session]
  );

  const scopedInventory = useMemo(
    () =>
      session.role === 'kepala_cabang' && session.branchId
        ? inventory.filter((i) => i.branch_id === session.branchId)
        : inventory,
    [inventory, session]
  );

  const scopedSales = useMemo(
    () =>
      session.role === 'kepala_cabang' && session.branchId
        ? sales.filter((s) => s.branch_id === session.branchId)
        : sales,
    [sales, session]
  );

  const totalRevenue = useMemo(
    () => scopedSales.reduce((sum, s) => sum + Number(s.total_revenue), 0),
    [scopedSales]
  );

  const totalOrders = useMemo(
    () => scopedSales.reduce((sum, s) => sum + Number(s.total_orders), 0),
    [scopedSales]
  );

  const activeBranches = useMemo(
    () => scopedBranches.filter((b) => b.status === 'active').length,
    [scopedBranches]
  );

  const criticalItems = useMemo(
    () => scopedInventory.filter((item) => item.stock <= item.min_stock),
    [scopedInventory]
  );

  const revenueByBranch = useMemo(() => {
    return scopedBranches.map((b) => {
      const branchSales = scopedSales.filter((s) => s.branch_id === b.id);
      const omzet = branchSales.reduce((sum, s) => sum + Number(s.total_revenue), 0);
      return {
        name: b.code,
        fullName: b.name,
        omzet,
        omzetJuta: Number((omzet / 1_000_000).toFixed(2)),
      };
    });
  }, [scopedBranches, scopedSales]);

  const topBranch = useMemo(() => {
    if (revenueByBranch.length === 0) return null;
    return [...revenueByBranch].sort((a, b) => b.omzet - a.omzet)[0];
  }, [revenueByBranch]);

  const dailyTrend = useMemo(() => {
    const grouped: Record<string, number> = {};
    for (const s of scopedSales) {
      grouped[s.sale_date] = (grouped[s.sale_date] || 0) + Number(s.total_revenue);
    }
    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, total]) => ({
        tanggal: date.slice(5),
        omzetJuta: Number((total / 1_000_000).toFixed(2)),
      }));
  }, [scopedSales]);

  const branchName = (branchId: string) =>
    branches.find((b) => b.id === branchId)?.name ?? 'Cabang';

  const handleExportPdf = async () => {
    exportExecutiveSummaryPDF(scopedBranches, scopedInventory, scopedSales);
    await onExportLogged('Export Executive Summary PDF dari Dashboard');
  };

  const handleExportExcel = async () => {
    exportSalesToExcel(scopedSales, scopedBranches);
    await onExportLogged('Export Rekap Penjualan Excel (.xlsx) dari Dashboard');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Executive Cloud Dashboard</h2>
          <p className="text-sm text-slate-500">
            {session.role === 'kepala_cabang'
              ? `Monitoring operasional real-time — ${scopedBranches[0]?.name ?? 'Cabang Anda'}.`
              : 'Ringkasan omzet & status stok real-time seluruh cabang PT Kopi Nusantara Jaya.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 rounded-xl bg-coffee-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-coffee-700 transition"
          >
            <FileDown className="h-4 w-4" />
            <span>Export Executive PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Omzet Tercatat</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">{formatRupiah(totalRevenue)}</div>
          <p className="mt-1 text-xs text-slate-400">
            Rata-rata {totalOrders > 0 ? formatRupiah(Math.round(totalRevenue / totalOrders)) : 'Rp 0'}/order
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Transaksi</span>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <ShoppingBag className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">
            {totalOrders.toLocaleString('id-ID')} Order
          </div>
          <p className="mt-1 text-xs text-slate-400">Dari {scopedSales.length} laporan harian</p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {topBranch ? 'Outlet Performa Tertinggi' : 'Cabang Aktif'}
            </span>
            <div className="rounded-lg bg-coffee-50 p-2 text-coffee-600">
              {topBranch ? <Award className="h-4 w-4" /> : <Store className="h-4 w-4" />}
            </div>
          </div>
          <div className="mt-3 text-xl font-bold text-slate-900 truncate">
            {topBranch ? topBranch.fullName : `${activeBranches} Outlet`}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {topBranch
              ? `${formatRupiah(topBranch.omzet)} (${activeBranches}/${scopedBranches.length} aktif)`
              : 'Tersinkronisasi ke cloud'}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Alert Stok Kritis</span>
            <div
              className={`rounded-lg p-2 ${
                criticalItems.length > 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">
            {criticalItems.length} Item
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {criticalItems.length > 0 ? 'Perlu segera di-restock' : 'Semua stok aman'}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              Perbandingan Omzet per Cabang (Juta Rp)
            </h3>
            <p className="text-xs text-slate-500">Performa kontribusi pendapatan tiap outlet</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueByBranch}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value: number | string) => [`Rp ${value} Juta`, 'Omzet']} />
                <Bar dataKey="omzetJuta" fill="#98501f" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              Tren Omzet Harian Gabungan (Juta Rp)
            </h3>
            <p className="text-xs text-slate-500">Pergerakan pendapatan harian perusahaan</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="tanggal" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: number | string) => [`Rp ${value} Juta`, 'Total Omzet']}
                />
                <Area
                  type="monotone"
                  dataKey="omzetJuta"
                  stroke="#b4692b"
                  fill="#f2d7b1"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Critical Stock + Recent Audit Logs */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Peringatan Stok Kritis Cabang
              </h3>
              <p className="text-xs text-slate-500">
                Bahan baku dengan jumlah di bawah batas aman minimum
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-coffee-600 hover:text-coffee-700"
            >
              <span>Kelola Stok</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {criticalItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Seluruh stok bahan baku berada di atas batas aman.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Nama Bahan</th>
                    <th className="px-6 py-3">Cabang</th>
                    <th className="px-6 py-3">Sisa / Min.</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {criticalItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3">
                        <div className="font-medium text-slate-900">{item.name}</div>
                        <div className="font-mono text-xs text-slate-400">{item.sku}</div>
                      </td>
                      <td className="px-6 py-3 text-slate-600">{branchName(item.branch_id)}</td>
                      <td className="px-6 py-3 font-semibold text-red-600">
                        {item.stock} / {item.min_stock} {item.unit}
                      </td>
                      <td className="px-6 py-3">
                        <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                          Perlu Restock
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Audit Trail */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <h3 className="text-base font-semibold text-slate-900">Aktivitas Terbaru</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="text-xs font-semibold text-coffee-600 hover:text-coffee-700"
            >
              Semua Log
            </button>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {logs.slice(0, 5).map((log) => (
              <div key={log.id} className="px-5 py-3.5 text-xs">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-semibold text-slate-800">{log.module}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                    {log.action}
                  </span>
                </div>
                <p className="text-slate-600 line-clamp-2">{log.details}</p>
                <div className="mt-1 text-[11px] text-slate-400">
                  {log.actor_role} • {new Date(log.created_at).toLocaleTimeString('id-ID')}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
