import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, MapPin, User, Lock } from 'lucide-react';
import { AuditAction, Branch, BranchStatus, UserSession } from '../types';
import { dataService } from '../lib/dataService';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';

interface BranchesViewProps {
  session: UserSession;
  branches: Branch[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
  onLog: (action: AuditAction, module: string, details: string) => Promise<void>;
}

const EMPTY_FORM = {
  code: '',
  name: '',
  city: '',
  manager_name: '',
  status: 'active' as BranchStatus,
};

export const BranchesView: React.FC<BranchesViewProps> = ({
  session,
  branches,
  onRefresh,
  onNotify,
  onLog,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BranchStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Branch | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Branch | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const isAdmin = session.role === 'admin_pusat';

  const filtered = useMemo(() => {
    return branches.filter((b) => {
      const q = search.toLowerCase();
      const matchesSearch =
        b.code.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.manager_name.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [branches, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (branch: Branch) => {
    setEditing(branch);
    setForm({
      code: branch.code,
      name: branch.name,
      city: branch.city,
      manager_name: branch.manager_name,
      status: branch.status,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editing) {
        await dataService.updateBranch(editing.id, form);
        await onLog('UPDATE', 'Cabang Outlet', `Memperbarui data cabang ${form.code} (${form.name})`);
        onNotify('success', `Cabang ${form.name} berhasil diperbarui.`);
      } else {
        await dataService.createBranch(form);
        await onLog('CREATE', 'Cabang Outlet', `Menambahkan cabang baru ${form.code} (${form.name})`);
        onNotify('success', `Cabang ${form.name} berhasil ditambahkan.`);
      }
      await onRefresh();
      setModalOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan data cabang.';
      setFormError(msg);
      onNotify('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dataService.deleteBranch(deleteTarget.id);
      await onLog(
        'DELETE',
        'Cabang Outlet',
        `Menghapus cabang ${deleteTarget.code} (${deleteTarget.name})`
      );
      await onRefresh();
      onNotify('success', `Cabang ${deleteTarget.name} telah dihapus.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal menghapus cabang.');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Manajemen Cabang Outlet</h2>
          <p className="text-sm text-slate-500">
            Kelola master data gerai PT Kopi Nusantara Jaya secara terpusat.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-coffee-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-coffee-700 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Cabang</span>
          </button>
        )}
      </div>

      {!isAdmin && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center gap-2.5 text-xs text-amber-800">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            Mode <strong>Kepala Cabang (RBAC)</strong>: penambahan, pengubahan, dan penghapusan master cabang hanya tersedia untuk <strong>Admin Pusat</strong>.
          </span>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode cabang, nama gerai, kota, atau manager..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm focus:border-coffee-500 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | BranchStatus)}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm focus:border-coffee-500 focus:outline-none"
        >
          <option value="all">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Kode</th>
                <th className="px-6 py-3.5">Nama Outlet</th>
                <th className="px-6 py-3.5">Kota</th>
                <th className="px-6 py-3.5">Kepala Cabang</th>
                <th className="px-6 py-3.5">Status</th>
                {isAdmin && <th className="px-6 py-3.5 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="px-6 py-10 text-center text-slate-500">
                    Tidak ada cabang yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((branch) => (
                  <tr key={branch.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-coffee-700">
                      {branch.code}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900">{branch.name}</td>
                    <td className="px-6 py-4 text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {branch.city}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        {branch.manager_name}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          branch.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {branch.status === 'active' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(branch)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(branch)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Data Cabang' : 'Tambah Cabang Baru'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Cabang</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="Misal: YGY-01"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as BranchStatus })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none"
              >
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Outlet</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Misal: Nusantara Malioboro"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kota</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Yogyakarta"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kepala Cabang</label>
              <input
                type="text"
                required
                value={form.manager_name}
                onChange={(e) => setForm({ ...form, manager_name: e.target.value })}
                placeholder="Nama Manager"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-coffee-500 focus:outline-none"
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
              {saving ? 'Menyimpan...' : 'Simpan Cabang'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Cabang Outlet?"
        message={`Cabang "${deleteTarget?.name}" beserta seluruh riwayat stok dan penjualannya akan dihapus permanen.`}
        confirmLabel="Hapus Cabang"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
