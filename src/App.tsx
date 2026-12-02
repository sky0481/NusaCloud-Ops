import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActiveTab,
  ActivityLog,
  AuditAction,
  Branch,
  InventoryItem,
  SalesRecord,
  UserSession,
} from './types';
import { dataService } from './lib/dataService';
import { LoginView } from './components/LoginView';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { BranchesView } from './components/BranchesView';
import { InventoryView } from './components/InventoryView';
import { SalesView } from './components/SalesView';
import { AuditLogView } from './components/AuditLogView';
import { CloudArchitectureView } from './components/CloudArchitectureView';
import { ToastContainer, ToastItem } from './components/Toast';

const SESSION_KEY = 'nusacloud_session_v2';

export function App() {
  const [session, setSession] = useState<UserSession | null>(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      return saved ? (JSON.parse(saved) as UserSession) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [branches, setBranches] = useState<Branch[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [sales, setSales] = useState<SalesRecord[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isCloudConnected = dataService.isCloudConnected();

  const notify = useCallback((type: ToastItem['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [b, inv, sal, logItems] = await Promise.all([
        dataService.listBranches(),
        dataService.listInventory(),
        dataService.listSales(),
        dataService.listLogs(),
      ]);
      setBranches(b);
      setInventory(inv);
      setSales(sal);
      setLogs(logItems);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data cloud.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void loadAllData();
    }
  }, [session, loadAllData]);

  const handleLog = useCallback(
    async (action: AuditAction, module: string, details: string) => {
      await dataService.appendLog(session, action, module, details);
    },
    [session]
  );

  const handleLogin = async (newSession: UserSession) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
    setSession(newSession);
    setActiveTab('dashboard');
    await dataService.appendLog(
      newSession,
      'LOGIN',
      'Autentikasi IAM',
      `Login berhasil sebagai ${newSession.roleLabel}`
    );
    notify('success', `Selamat datang, ${newSession.fullName}`);
  };

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
  };

  const handleResetDemo = async () => {
    dataService.resetDemoData();
    await loadAllData();
    notify('info', 'Data demo dikembalikan ke kondisi awal.');
  };

  const criticalCount = useMemo(() => {
    const scoped =
      session?.role === 'kepala_cabang' && session.branchId
        ? inventory.filter((i) => i.branch_id === session.branchId)
        : inventory;
    return scoped.filter((item) => item.stock <= item.min_stock).length;
  }, [inventory, session]);

  if (!session) {
    return <LoginView onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        session={session}
        isCloudConnected={isCloudConnected}
        onResetDemo={handleResetDemo}
        onLogout={handleLogout}
        criticalCount={criticalCount}
      />

      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
        {error && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && branches.length === 0 ? (
          <div className="flex items-center justify-center h-64 text-sm text-slate-500">
            Menyinkronkan data dari cloud...
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView
                session={session}
                branches={branches}
                inventory={inventory}
                sales={sales}
                logs={logs}
                onNavigate={setActiveTab}
                onExportLogged={async (details) => {
                  await handleLog('EXPORT', 'Dashboard', details);
                  await loadAllData();
                  notify('success', 'File laporan berhasil diunduh.');
                }}
              />
            )}
            {activeTab === 'branches' && (
              <BranchesView
                session={session}
                branches={branches}
                onRefresh={loadAllData}
                onNotify={notify}
                onLog={handleLog}
              />
            )}
            {activeTab === 'inventory' && (
              <InventoryView
                session={session}
                branches={branches}
                inventory={inventory}
                onRefresh={loadAllData}
                onNotify={notify}
                onLog={handleLog}
              />
            )}
            {activeTab === 'sales' && (
              <SalesView
                session={session}
                branches={branches}
                sales={sales}
                onRefresh={loadAllData}
                onNotify={notify}
                onLog={handleLog}
              />
            )}
            {activeTab === 'audit' && <AuditLogView logs={logs} />}
            {activeTab === 'cloud' && (
              <CloudArchitectureView isCloudConnected={isCloudConnected} />
            )}
          </>
        )}
      </main>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export default App;
