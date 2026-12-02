import React, { useMemo, useState } from 'react';
import { ShieldAlert, Search } from 'lucide-react';
import { ActivityLog, AuditAction } from '../types';

interface AuditLogViewProps {
  logs: ActivityLog[];
}

const ACTION_COLORS: Record<AuditAction, string> = {
  LOGIN: 'bg-blue-100 text-blue-700',
  CREATE: 'bg-emerald-100 text-emerald-700',
  UPDATE: 'bg-amber-100 text-amber-800',
  DELETE: 'bg-red-100 text-red-700',
  EXPORT: 'bg-purple-100 text-purple-700',
  SYSTEM: 'bg-slate-100 text-slate-700',
};

export const AuditLogView: React.FC<AuditLogViewProps> = ({ logs }) => {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<'ALL' | AuditAction>('ALL');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return logs.filter((log) => {
      const matchSearch =
        log.actor_email.toLowerCase().includes(q) ||
        log.module.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q);
      const matchAction = actionFilter === 'ALL' || log.action === actionFilter;
      return matchSearch && matchAction;
    });
  }, [logs, search, actionFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Audit Log Aktivitas</h2>
          <p className="text-sm text-slate-500">
            Rekam jejak keamanan & perubahan data terpusat (kepatuhan UU PDP & ISO 27001).
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-emerald-800">
          <ShieldAlert className="h-4 w-4" />
          <span>{logs.length} Aktivitas Tercatat</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari pengguna, modul, atau detail aktivitas..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm focus:border-coffee-500 focus:outline-none"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value as 'ALL' | AuditAction)}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm focus:border-coffee-500 focus:outline-none"
        >
          <option value="ALL">Semua Aksi</option>
          <option value="LOGIN">LOGIN</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="DELETE">DELETE</option>
          <option value="EXPORT">EXPORT</option>
          <option value="SYSTEM">SYSTEM</option>
        </select>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Waktu</th>
                <th className="px-6 py-3.5">Pengguna</th>
                <th className="px-6 py-3.5">Aksi</th>
                <th className="px-6 py-3.5">Modul</th>
                <th className="px-6 py-3.5">Detail Aktivitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                    Belum ada aktivitas yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('id-ID')}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="font-medium text-slate-900">{log.actor_email}</div>
                      <div className="text-xs text-slate-400">{log.actor_role}</div>
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          ACTION_COLORS[log.action] ?? 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-700">{log.module}</td>
                    <td className="px-6 py-3.5 text-slate-600">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
