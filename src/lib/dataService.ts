import { ActivityLog, AuditAction, Branch, InventoryItem, SalesRecord, UserSession } from '../types';
import { isSupabaseConfigured, supabase } from './supabase';
import { SEED_BRANCHES, SEED_INVENTORY, SEED_LOGS, SEED_SALES } from './seedData';

const STORAGE_KEYS = {
  branches: 'nusacloud_branches_v1',
  inventory: 'nusacloud_inventory_v1',
  sales: 'nusacloud_sales_v1',
  logs: 'nusacloud_logs_v1',
};

function readLocal<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T[];
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export const dataService = {
  isCloudConnected(): boolean {
    return isSupabaseConfigured && supabase !== null;
  },

  resetDemoData(): void {
    writeLocal(STORAGE_KEYS.branches, SEED_BRANCHES);
    writeLocal(STORAGE_KEYS.inventory, SEED_INVENTORY);
    writeLocal(STORAGE_KEYS.sales, SEED_SALES);
    writeLocal(STORAGE_KEYS.logs, SEED_LOGS);
  },

  // ==================== AUDIT LOGS ====================
  async listLogs(): Promise<ActivityLog[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) {
        // Fallback gracefully if user has older schema without activity_logs
        return readLocal<ActivityLog>(STORAGE_KEYS.logs, SEED_LOGS);
      }
      return (data ?? []) as ActivityLog[];
    }
    const logs = readLocal<ActivityLog>(STORAGE_KEYS.logs, SEED_LOGS);
    return [...logs].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async appendLog(
    session: Pick<UserSession, 'email' | 'roleLabel'> | null,
    action: AuditAction,
    module: string,
    details: string
  ): Promise<void> {
    const entry = {
      actor_email: session?.email ?? 'system@kopinusantara.co.id',
      actor_role: session?.roleLabel ?? 'System',
      action,
      module,
      details,
    };

    if (supabase) {
      await supabase.from('activity_logs').insert(entry);
      return;
    }

    const current = readLocal<ActivityLog>(STORAGE_KEYS.logs, SEED_LOGS);
    const created: ActivityLog = {
      ...entry,
      id: createId(),
      created_at: new Date().toISOString(),
    };
    writeLocal(STORAGE_KEYS.logs, [created, ...current].slice(0, 100));
  },

  // ==================== BRANCHES CRUD ====================
  async listBranches(): Promise<Branch[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from('branches')
        .select('*')
        .order('code', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []) as Branch[];
    }
    return readLocal<Branch>(STORAGE_KEYS.branches, SEED_BRANCHES);
  },

  async createBranch(payload: Omit<Branch, 'id' | 'created_at'>): Promise<Branch> {
    if (supabase) {
      const { data, error } = await supabase
        .from('branches')
        .insert(payload)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Branch;
    }
    const items = readLocal<Branch>(STORAGE_KEYS.branches, SEED_BRANCHES);
    if (items.some((b) => b.code.toLowerCase() === payload.code.toLowerCase())) {
      throw new Error(`Kode cabang "${payload.code}" sudah digunakan.`);
    }
    const created: Branch = {
      ...payload,
      id: createId(),
      created_at: new Date().toISOString(),
    };
    writeLocal(STORAGE_KEYS.branches, [...items, created]);
    return created;
  },

  async updateBranch(id: string, payload: Partial<Omit<Branch, 'id' | 'created_at'>>): Promise<Branch> {
    if (supabase) {
      const { data, error } = await supabase
        .from('branches')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Branch;
    }
    const items = readLocal<Branch>(STORAGE_KEYS.branches, SEED_BRANCHES);
    let updatedItem: Branch | null = null;
    const next = items.map((item) => {
      if (item.id === id) {
        updatedItem = { ...item, ...payload };
        return updatedItem;
      }
      return item;
    });
    if (!updatedItem) throw new Error('Cabang tidak ditemukan');
    writeLocal(STORAGE_KEYS.branches, next);
    return updatedItem;
  },

  async deleteBranch(id: string): Promise<void> {
    if (supabase) {
      const { error } = await supabase.from('branches').delete().eq('id', id);
      if (error) throw new Error(error.message);
      return;
    }
    const branches = readLocal<Branch>(STORAGE_KEYS.branches, SEED_BRANCHES);
    writeLocal(
      STORAGE_KEYS.branches,
      branches.filter((b) => b.id !== id)
    );
    const inv = readLocal<InventoryItem>(STORAGE_KEYS.inventory, SEED_INVENTORY);
    writeLocal(
      STORAGE_KEYS.inventory,
      inv.filter((i) => i.branch_id !== id)
    );
    const sales = readLocal<SalesRecord>(STORAGE_KEYS.sales, SEED_SALES);
    writeLocal(
      STORAGE_KEYS.sales,
      sales.filter((s) => s.branch_id !== id)
    );
  },

  // ==================== INVENTORY CRUD ====================
  async listInventory(): Promise<InventoryItem[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .order('updated_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as InventoryItem[];
    }
    return readLocal<InventoryItem>(STORAGE_KEYS.inventory, SEED_INVENTORY);
  },

  async createInventory(
    payload: Omit<InventoryItem, 'id' | 'updated_at'>
  ): Promise<InventoryItem> {
    if (supabase) {
      const { data, error } = await supabase
        .from('inventory_items')
        .insert({ ...payload, updated_at: new Date().toISOString() })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as InventoryItem;
    }
    const items = readLocal<InventoryItem>(STORAGE_KEYS.inventory, SEED_INVENTORY);
    const created: InventoryItem = {
      ...payload,
      id: createId(),
      updated_at: new Date().toISOString(),
    };
    writeLocal(STORAGE_KEYS.inventory, [created, ...items]);
    return created;
  },

  async updateInventory(
    id: string,
    payload: Partial<Omit<InventoryItem, 'id' | 'updated_at'>>
  ): Promise<InventoryItem> {
    const now = new Date().toISOString();
    if (supabase) {
      const { data, error } = await supabase
        .from('inventory_items')
        .update({ ...payload, updated_at: now })
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as InventoryItem;
    }
    const items = readLocal<InventoryItem>(STORAGE_KEYS.inventory, SEED_INVENTORY);
    let updatedItem: InventoryItem | null = null;
    const next = items.map((item) => {
      if (item.id === id) {
        updatedItem = { ...item, ...payload, updated_at: now };
        return updatedItem;
      }
      return item;
    });
    if (!updatedItem) throw new Error('Item stok tidak ditemukan');
    writeLocal(STORAGE_KEYS.inventory, next);
    return updatedItem;
  },

  async deleteInventory(id: string): Promise<void> {
    if (supabase) {
      const { error } = await supabase.from('inventory_items').delete().eq('id', id);
      if (error) throw new Error(error.message);
      return;
    }
    const items = readLocal<InventoryItem>(STORAGE_KEYS.inventory, SEED_INVENTORY);
    writeLocal(
      STORAGE_KEYS.inventory,
      items.filter((i) => i.id !== id)
    );
  },

  // ==================== SALES CRUD ====================
  async listSales(): Promise<SalesRecord[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from('sales_records')
        .select('*')
        .order('sale_date', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as SalesRecord[];
    }
    const sales = readLocal<SalesRecord>(STORAGE_KEYS.sales, SEED_SALES);
    return [...sales].sort((a, b) => b.sale_date.localeCompare(a.sale_date));
  },

  async createSales(payload: Omit<SalesRecord, 'id' | 'created_at'>): Promise<SalesRecord> {
    if (supabase) {
      const { data, error } = await supabase
        .from('sales_records')
        .insert(payload)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as SalesRecord;
    }
    const items = readLocal<SalesRecord>(STORAGE_KEYS.sales, SEED_SALES);
    const created: SalesRecord = {
      ...payload,
      id: createId(),
      created_at: new Date().toISOString(),
    };
    writeLocal(STORAGE_KEYS.sales, [created, ...items]);
    return created;
  },

  async updateSales(
    id: string,
    payload: Partial<Omit<SalesRecord, 'id' | 'created_at'>>
  ): Promise<SalesRecord> {
    if (supabase) {
      const { data, error } = await supabase
        .from('sales_records')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as SalesRecord;
    }
    const items = readLocal<SalesRecord>(STORAGE_KEYS.sales, SEED_SALES);
    let updatedItem: SalesRecord | null = null;
    const next = items.map((item) => {
      if (item.id === id) {
        updatedItem = { ...item, ...payload };
        return updatedItem;
      }
      return item;
    });
    if (!updatedItem) throw new Error('Laporan penjualan tidak ditemukan');
    writeLocal(STORAGE_KEYS.sales, next);
    return updatedItem;
  },

  async deleteSales(id: string): Promise<void> {
    if (supabase) {
      const { error } = await supabase.from('sales_records').delete().eq('id', id);
      if (error) throw new Error(error.message);
      return;
    }
    const items = readLocal<SalesRecord>(STORAGE_KEYS.sales, SEED_SALES);
    writeLocal(
      STORAGE_KEYS.sales,
      items.filter((s) => s.id !== id)
    );
  },
};
