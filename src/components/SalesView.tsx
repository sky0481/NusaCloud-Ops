import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  FileDown,
  FileSpreadsheet,
  Calendar,
  X,
} from 'lucide-react';
import { AuditAction, Branch, SalesRecord, UserSession } from '../types';
import { dataService } from '../lib/dataService';
import {
  exportSalesToExcel,
  exportSalesToPDF,
  formatRupiah,
} from '../lib/exportUtils';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';

interface SalesViewProps {
  session: UserSession;
  branches: Branch[];
  sales: SalesRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
  onLog: (action: AuditAction, module: string, details: string) => Promise<void>;
}

export const SalesView: React.FC<SalesViewProps> = ({
  session,
  branches,
  sales,
  onRefresh,
  onNotify,
  onLog,
}) => {
  const isScopedBranch = session.role === 'kepala_cabang' && Boolean(session.branchId);
  const [branchFilter, setBranchFilter] = useState(
    isScopedBranch && session.branchId ? session.branchId : 'all'
  );
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SalesRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SalesRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const availableBranches = useMemo(
    () =>
      isScopedBranch && session.branchId
        ? branches.filter((b) => b.id === session.branchId)
        : branches,
    [branches, isScopedBranch, session.branchId]
  );

  const [form, setForm] = useState({
    branch_id: availableBranches[0]?.id ?? '',
    sale_date: new Date().toISOString().slice(0, 10),
    total_orders: 100,
    total_revenue: 4500000,
    notes: '',
  });

  const filtered = useMemo(() => {
    return sales.filter((s) => {
      if (isScopedBranch && session.branchId && s.branch_id !== session.branchId) {
        return false;
      }
      const matchBranch = branchFilter === 'all' || s.branch_id === branchFilter;
      const matchStart = !startDate || s.sale_date >= startDate;
      const matchEnd = !endDate || s.sale_date <= endDate;
      return matchBranch && matchStart && matchEnd;
    });
  }, [sales, branchFilter, startDate, endDate, isScopedBranch, session.branchId]);

  const totalFilteredRevenue = useMemo(
    () => filtered.reduce((sum, s) => sum + Number(s.total_revenue), 0),
    [filtered]
  );

  const totalFilteredOrders = useMemo(
    () => filtered.reduce((sum, s) => sum + Number(s.total_orders), 0),
    [filtered]
  );

  const branchName = (branchId: string) =>
    branches.find((b) => b.id === branchId)?.name ?? '-';

  const openCreate = () => {
    setEditing(null);
    setForm({
      branch_id: availableBranches[0]?.id ?? '',
      sale_date: new Date().toISOString().slice(0, 10),
      total_orders: 120,
      total_revenue: 4800000,
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (record: SalesRecord) => {
    setEditing(record);
    setForm({
      branch_id: record.branch_id,
      sale_date: record.sale_date,
      total_orders: record.total_orders,
      total_revenue: record.total_revenue,
      notes: record.notes,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await dataService.updateSales(editing.id, form);
        await onLog(
          'UPDATE',
          'Penjualan',
          `Edit laporan ${form.sale_date} (${branchName(form.branch_id)}): ${formatRupiah(form.total_revenue)}`
        );
        onNotify('success', 'Laporan penjualan berhasil diperbarui.');
      } else {
        await dataService.createSales(form);
        await onLog(
          'CREATE',
          'Penjualan',
          `Input laporan ${form.sale_date} (${branchName(form.branch_id)}): ${formatRupiah(form.total_revenue)}`
        );
        onNotify('success', 'Laporan penjualan harian berhasil disimpan.');
      }
      await onRefresh();
      setModalOpen(false);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal menyimpan laporan.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dataService.deleteSales(deleteTarget.id);
      await onLog(
        'DELETE',
        'Penjualan',
        `Hapus laporan ${deleteTarget.sale_date} (${branchName(deleteTarget.branch_id)})`
      );
      await onRefresh();
      onNotify('success', 'Laporan penjualan telah dihapus.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal menghapus laporan.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const hasDateFilter = Boolean(startDate || endDate || (!isScopedBranch && branchFilter !== 'all'));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Laporan Penjualan & Export</h2>
          <p className="text-sm text-slate-500">
            Rekap omzet harian cabang terintegrasi cloud dengan ekspor instan PDF & Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              exportSalesToPDF(filtered, branches);
              await onLog('EXPORT', 'Penjualan', `Export PDF laporan penjualan (${filtered.length} baris)`);
              onNotify('success', 'Laporan PDF penjualan berhasil diunduh.');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileDown className="h-4 w-4 text-coffee-600" />
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              exportSalesToExcel(filtered, branches);
              await onLog('EXPORT', 'Penjualan', `Export Excel laporan penjualan (${filtered.length} baris)`);
              onNotify('success', 'Laporan Excel (.xlsx) berhasil diunduh.');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-coffee-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-coffee-700"
          >
            <Plus className="h-4 w-4" />
            <span>Input Penjualan</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <select
          value={branchFilter}
          disabled={isScopedBranch}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-coffee-500 focus:outline-none disabled:bg-slate-100"
        >
          {!isScopedBranch && <option value="all">Semua Cabang</option>}
          {availableBranches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.code} — {b.name}
            </option>
          ))}
        </select>

        <div className="relative">
          <Calendar className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 py-2.5 text-sm focus:border-coffee-500 focus:outline-none"
            aria-label="Dari tanggal"
          />
        </div>

        <div className="relative">
          <Calendar className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 py-2.5 text-sm focus:border-coffee-500 focus:outline-none"
            aria-label="Sampai tanggal"
          />
        </div>

        <button
          type="button"
          disabled={!hasDateFilter}
          onClick={() => {
            if (!isScopedBranch) setBranchFilter('all');
            setStartDate('');
            setEndDate('');
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <X className="h-3.5 w-3.5" />
          <span>Reset Filter</span>
        </button>
      </div>

      {/* Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl bg-coffee-50 border border-coffee-200 p-4">
        <div>
          <div className="text-xs font-medium text-coffee-700">Jumlah Rekap Ditampilkan</div>
          <div className="text-lg font-bold text-coffee-900">{filtered.length} Laporan</div>
        </div>
        <div>
          <div className="text-xs font-medium text-coffee-700">Total Transaksi (Order)</div>
          <div className="text-lg font-bold text-coffee-900">
            {totalFilteredOrders.toLocaleString('id-ID')} Order
          </div>
        </div>
        <div>
          <div className="text-xs font-medium text-coffee-700">Total Omzet Terfilter</div>
          <div className="text-lg font-bold text-coffee-900">
            {formatRupiah(totalFilteredRevenue)}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Tanggal</th>
                <th className="px-6 py-3.5">Cabang</th>
                <th className="px-6 py-3.5">Total Order</th>
                <th className="px-6 py-3.5">Total Omzet</th>
                <th className="px-6 py-3.5">Rata-rata/Order</th>
                <th className="px-6 py-3.5">Catatan</th>
                <th className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-500">
                    Tidak ada laporan penjualan pada filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((record) => {
                  const avg =
                    record.total_orders > 0
                      ? Math.round(record.total_revenue / record.total_orders)
                      : 0;
                  return (
                    <tr key={record.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4 font-mono text-xs font-medium text-slate-700">
                        {record.sale_date}
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-900">
                        {branchName(record.branch_id)}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {record.total_orders.toLocaleString('id-ID')} order
                      </td>
                      <td className="px-6 py-4 font-semibold text-emerald-700">
                        {formatRupiah(record.total_revenue)}
                      </td>
                      <td className="px-6 py-4 text-slate-600">{formatRupiah(avg)}</td>
                      <td className="px-6 py-4 text-slate-500 max-w-xs truncate">
                        {record.notes || '-'}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(record)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(record)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Laporan Penjualan' : 'Input Penjualan Harian'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cabang</label>
              <select
                required
                disabled={isScopedBranch}
                value={form.branch_id}
                onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none disabled:bg-slate-100"
              >
                {availableBranches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                required
                value={form.sale_date}
                onChange={(e) => setForm({ ...form, sale_date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jumlah Order (Struk)
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.total_orders}
                onChange={(e) =>
                  setForm({ ...form, total_orders: Math.max(0, Number(e.target.value)) })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Total Omzet (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                required
                value={form.total_revenue}
                onChange={(e) =>
                  setForm({ ...form, total_revenue: Math.max(0, Number(e.target.value)) })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Misal: Promo weekend, event kampus..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-coffee-600 px-4 py-2 text-sm font-semibold text-white hover:bg-coffee-700 disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Laporan'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Laporan Penjualan?"
        message={`Laporan tanggal ${deleteTarget?.sale_date} untuk cabang ${
          deleteTarget ? branchName(deleteTarget.branch_id) : ''
        } akan dihapus permanen.`}
        confirmLabel="Hapus Laporan"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
