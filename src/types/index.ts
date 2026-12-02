export type BranchStatus = 'active' | 'inactive';

export type UserRole = 'admin_pusat' | 'kepala_cabang';

export type AuditAction = 'LOGIN' | 'CREATE' | 'UPDATE' | 'DELETE' | 'EXPORT' | 'SYSTEM';

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  manager_name: string;
  status: BranchStatus;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  branch_id: string;
  sku: string;
  name: string;
  category: string;
  stock: number;
  min_stock: number;
  unit: string;
  updated_at: string;
}

export interface SalesRecord {
  id: string;
  branch_id: string;
  sale_date: string; // YYYY-MM-DD
  total_orders: number;
  total_revenue: number;
  notes: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  actor_email: string;
  actor_role: string;
  action: AuditAction;
  module: string;
  details: string;
  created_at: string;
}

export interface UserSession {
  email: string;
  fullName: string;
  role: UserRole;
  roleLabel: string;
  branchId?: string;
  mode: 'supabase' | 'demo';
}

export type ActiveTab = 'dashboard' | 'branches' | 'inventory' | 'sales' | 'audit' | 'cloud';
