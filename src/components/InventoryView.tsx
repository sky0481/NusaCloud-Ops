import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Minus,
  FileDown,
  FileSpreadsheet,
  RefreshCw,
} from 'lucide-react';
import { AuditAction, Branch, InventoryItem, UserSession } from '../types';
import { dataService } from '../lib/dataService';
import { exportInventoryToExcel, exportInventoryToPDF } from '../lib/exportUtils';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';

interface InventoryViewProps {
  session: UserSession;
  branches: Branch[];
  inventory: InventoryItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
  onLog: (action: AuditAction, module: string, details: string) => Promise<void>;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  session,
  branches,
  inventory,
  onRefresh,
  onNotify,
  onLog,
}) => {
  const isScopedBranch = session.role === 'kepala_cabang' && Boolean(session.branchId);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState(
    isScopedBranch && session.branchId ? session.branchId : 'all'
  );
  const [stockFilter, setStockFilter] = useState<'all' | 'critical' | 'safe'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);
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
    sku: '',
    name: '',
    category: 'Bahan Baku',
    stock: 10,
    min_stock: 5,
    unit: 'kg',
  });

  const filtered = useMemo(() => {
    return inventory.filter((item) => {
      if (isScopedBranch && session.branchId && item.branch_id !== session.branchId) {
        return false;
      }
      const q = search.toLowerCase();
      const matchSearch =
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchBranch = branchFilter === 'all' || item.branch_id === branchFilter;
      const isCritical = item.stock <= item.min_stock;
      const matchStock =
        stockFilter === 'all' ||
        (stockFilter === 'critical' && isCritical) ||
        (stockFilter === 'safe' && !isCritical);
      return matchSearch && matchBranch && matchStock;
    });
  }, [inventory, search, branchFilter, stockFilter, isScopedBranch, session.branchId]);

  const branchName = (branchId: string) =>
    branches.find((b) => b.id === branchId)?.name ?? '-';

  const openCreate = () => {
    setEditing(null);
    setForm({
      branch_id: availableBranches[0]?.id ?? '',
      sku: '',
      name: '',
      category: 'Bahan Baku',
      stock: 10,
      min_stock: 5,
      unit: 'kg',
    });
    setModalOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditing(item);
    setForm({
      branch_id: item.branch_id,
      sku: item.sku,
      name: item.name,
      category: item.category,
      stock: item.stock,
      min_stock: item.min_stock,
      unit: item.unit,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await dataService.updateInventory(editing.id, form);
        await onLog('UPDATE', 'Stok & Gudang', `Edit stok ${form.name} (${form.stock} ${form.unit})`);
        onNotify('success', `Stok "${form.name}" berhasil diperbarui.`);
      } else {
        await dataService.createInventory(form);
        await onLog('CREATE', 'Stok & Gudang', `Tambah item ${form.sku} - ${form.name}`);
        onNotify('success', `Item "${form.name}" berhasil ditambahkan.`);
      }
      await onRefresh();
      setModalOpen(false);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal menyimpan item stok.');
    } finally {
      setSaving(false);
    }
  };

  const adjustStock = async (item: InventoryItem, delta: number) => {
    const nextStock = Math.max(0, item.stock + delta);
    await dataService.updateInventory(item.id, { stock: nextStock });
    await onLog(
      'UPDATE',
      'Stok & Gudang',
      `Penyesuaian stok ${item.name} di ${branchName(item.branch_id)} menjadi ${nextStock} ${item.unit}`
    );
    await onRefresh();
    onNotify('info', `Stok ${item.name}: ${nextStock} ${item.unit}`);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dataService.deleteInventory(deleteTarget.id);
      await onLog('DELETE', 'Stok & Gudang', `Hapus item ${deleteTarget.sku} - ${deleteTarget.name}`);
      await onRefresh();
      onNotify('success', `Item "${deleteTarget.name}" telah dihapus.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal menghapus item.');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Stok Bahan Baku & Gudang</h2>
          <p className="text-sm text-slate-500">
            Pantau stok real-time dan lakukan restock cepat sebelum bahan habis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              exportInventoryToPDF(filtered, branches);
              await onLog('EXPORT', 'Stok & Gudang', `Export PDF status stok (${filtered.length} item)`);
              onNotify('success', 'Laporan PDF stok berhasil diunduh.');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileDown className="h-4 w-4 text-coffee-600" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              exportInventoryToExcel(filtered, branches);
              await onLog('EXPORT', 'Stok & Gudang', `Export Excel status stok (${filtered.length} item)`);
              onNotify('success', 'Laporan Excel stok berhasil diunduh.');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-coffee-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-coffee-700"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Item</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari SKU, nama bahan, atau kategori..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm focus:border-coffee-500 focus:outline-none"
          />
        </div>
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
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as 'all' | 'critical' | 'safe')}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-coffee-500 focus:outline-none"
        >
          <option value="all">Semua Status Stok</option>
          <option value="critical">Stok Kritis</option>
          <option value="safe">Stok Aman</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3.5">SKU & Item</th>
                <th className="px-6 py-3.5">Cabang</th>
                <th className="px-6 py-3.5">Kategori</th>
                <th className="px-6 py-3.5">Stok Saat Ini</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    Tidak ada item stok ditemukan.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const isCritical = item.stock <= item.min_stock;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="font-mono text-xs text-slate-400">{item.sku}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">{branchName(item.branch_id)}</td>
                      <td className="px-6 py-4">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          {item.category}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => adjustStock(item, -1)}
                            className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                            title="Kurangi 1"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[68px] text-center font-semibold text-slate-900">
                            {item.stock} {item.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustStock(item, 1)}
                            className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                            title="Tambah 1"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Min: {item.min_stock} {item.unit}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isCritical
                              ? 'bg-red-100 text-red-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {isCritical ? 'Kritis' : 'Aman'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        {isCritical && (
                          <button
                            type="button"
                            onClick={() => adjustStock(item, 10)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <RefreshCw className="h-3 w-3" />
                            +10 Restock
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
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
        title={editing ? 'Edit Item Stok' : 'Tambah Item Stok Baru'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kode SKU</label>
              <input
                type="text"
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                placeholder="BJI-ARB-02"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none"
              >
                <option value="Bahan Baku">Bahan Baku</option>
                <option value="Packaging">Packaging</option>
                <option value="Minuman">Minuman</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Bahan / Produk</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Misal: Sirup Caramel Premium"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Stok</label>
              <input
                type="number"
                min={0}
                required
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: Math.max(0, Number(e.target.value)) })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-coffee-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Min. Stok</label>
              <input
                type="number"
                min={0}
                required
                value={form.min_stock}
                onChange={(e) =>
                  setForm({ ...form, min_stock: Math.max(0, Number(e.target.value)) })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-coffee-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Satuan</label>
              <input
                type="text"
                required
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="kg / pcs"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-coffee-500 focus:outline-none"
              />
            </div>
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
              {saving ? 'Menyimpan...' : 'Simpan Item'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Item Stok?"
        message={`Item "${deleteTarget?.name}" (${deleteTarget?.sku}) akan dihapus dari daftar stok cabang.`}
        confirmLabel="Hapus Item"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
