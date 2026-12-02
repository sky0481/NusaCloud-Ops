import React from 'react';
import {
  LayoutDashboard,
  Store,
  Package,
  Receipt,
  Cloud,
  LogOut,
  Coffee,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { ActiveTab, UserSession } from '../types';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  session: UserSession;
  isCloudConnected: boolean;
  onResetDemo: () => void;
  onLogout: () => void;
  criticalCount: number;
}

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'branches', label: 'Cabang Outlet', icon: Store },
  { id: 'inventory', label: 'Stok & Gudang', icon: Package },
  { id: 'sales', label: 'Penjualan & Export', icon: Receipt },
  { id: 'audit', label: 'Audit Log', icon: ShieldCheck },
  { id: 'cloud', label: 'Arsitektur Cloud', icon: Cloud },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  session,
  isCloudConnected,
  onResetDemo,
  onLogout,
  criticalCount,
}) => {
  return (
    <aside className="flex flex-col w-full lg:w-64 bg-slate-900 text-slate-100 lg:min-h-screen shrink-0">
      <div className="flex items-center justify-between px-5 py-4 lg:px-6 lg:py-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-coffee-500 text-white">
            <Coffee className="h-5 w-5" />
          </div>
          <div>
            <div className="font-bold text-base tracking-tight text-white">NusaCloud Ops</div>
            <div className="text-[11px] text-slate-400">PT Kopi Nusantara Jaya</div>
          </div>
        </div>

        {/* Mobile Quick Actions */}
        <div className="flex lg:hidden items-center gap-2">
          {!isCloudConnected && (
            <button
              type="button"
              onClick={onResetDemo}
              className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800"
              title="Reset Data Demo"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="rounded-lg bg-slate-800 p-2 text-slate-200 hover:bg-red-600"
            title="Keluar"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 rounded-lg bg-slate-800/80 px-3 py-1.5 text-xs flex-1">
          <span
            className={`h-2.5 w-2.5 rounded-full shrink-0 ${
              isCloudConnected ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          <span className="font-medium text-slate-200 truncate">
            {isCloudConnected ? 'Supabase Cloud DB' : 'Demo Cloud Mode'}
          </span>
        </div>
        <span className="rounded-lg bg-coffee-600/30 border border-coffee-500/40 px-2 py-1 text-[10px] font-semibold text-coffee-200">
          {session.roleLabel}
        </span>
      </div>

      <nav className="flex-1 px-3 py-3 lg:py-4 flex lg:flex-col gap-1 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition whitespace-nowrap ${
                active
                  ? 'bg-coffee-600 text-white shadow-md shadow-coffee-600/20'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.id === 'inventory' && criticalCount > 0 && (
                <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">
                  {criticalCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="hidden lg:block p-4 border-t border-slate-800 space-y-3">
        <div className="px-2">
          <div className="text-xs font-semibold text-white truncate">{session.fullName}</div>
          <div className="text-[11px] text-slate-400 truncate">{session.email}</div>
        </div>

        {!isCloudConnected && (
          <button
            type="button"
            onClick={onResetDemo}
            className="w-full flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Data Demo</span>
          </button>
        )}

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-red-600/90 hover:text-white transition"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Keluar</span>
        </button>
      </div>
    </aside>
  );
};
