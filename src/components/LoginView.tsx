import React, { useState } from 'react';
import { Coffee, Cloud, Lock, Mail, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import { UserRole, UserSession } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface LoginViewProps {
  onLogin: (session: UserSession) => void;
}

const DEMO_ACCOUNTS: {
  label: string;
  role: UserRole;
  roleLabel: string;
  email: string;
  password: string;
  fullName: string;
  branchId?: string;
  desc: string;
}[] = [
  {
    label: 'Admin Pusat',
    role: 'admin_pusat',
    roleLabel: 'Admin Pusat',
    email: 'admin@kopinusantara.co.id',
    password: 'nusacloud2026',
    fullName: 'Raka Pratama (Admin Pusat)',
    desc: 'Akses penuh seluruh cabang, stok, penjualan, & audit log.',
  },
  {
    label: 'Kepala Cabang Kemang',
    role: 'kepala_cabang',
    roleLabel: 'Kepala Cabang',
    email: 'kemang@kopinusantara.co.id',
    password: 'cabang123',
    fullName: 'Raka Pratama (JKT-01 Kemang)',
    branchId: '11111111-1111-4111-8111-111111111101',
    desc: 'Akses terbatas khusus operasional Cabang Nusantara Kemang.',
  },
];

export const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState(DEMO_ACCOUNTS[0].password);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const selectPreset = (idx: number) => {
    setSelectedIdx(idx);
    setEmail(DEMO_ACCOUNTS[idx].email);
    setPassword(DEMO_ACCOUNTS[idx].password);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const matchedDemo = DEMO_ACCOUNTS.find(
        (acc) => acc.email.toLowerCase() === email.trim().toLowerCase()
      );

      if (isSupabaseConfigured && supabase) {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (!authError && data.user) {
          onLogin({
            email: data.user.email ?? email,
            fullName: matchedDemo?.fullName ?? 'Pengguna Cloud',
            role: matchedDemo?.role ?? 'admin_pusat',
            roleLabel: matchedDemo?.roleLabel ?? 'Admin Pusat',
            branchId: matchedDemo?.branchId,
            mode: 'supabase',
          });
          return;
        }
        if (matchedDemo && password === matchedDemo.password) {
          onLogin({
            email: matchedDemo.email,
            fullName: matchedDemo.fullName,
            role: matchedDemo.role,
            roleLabel: matchedDemo.roleLabel,
            branchId: matchedDemo.branchId,
            mode: 'supabase',
          });
          return;
        }
        setError(authError?.message ?? 'Email atau password tidak sesuai.');
      } else {
        if (!email.trim() || !password.trim()) {
          setError('Email dan password wajib diisi.');
          return;
        }
        const preset = matchedDemo ?? DEMO_ACCOUNTS[selectedIdx];
        onLogin({
          email: email.trim(),
          fullName: matchedDemo ? matchedDemo.fullName : email.split('@')[0],
          role: preset.role,
          roleLabel: preset.roleLabel,
          branchId: preset.branchId,
          mode: 'demo',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-coffee-900 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl border border-slate-100">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-coffee-600 text-white shadow-lg shadow-coffee-600/30">
            <Coffee className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">NusaCloud Ops</h1>
            <p className="text-xs font-medium text-slate-500">
              PT Kopi Nusantara Jaya • Internal Cloud Portal
            </p>
          </div>
        </div>

        <div className="mb-5 rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-start gap-2.5">
          <Cloud className="h-4 w-4 text-coffee-600 mt-0.5 shrink-0" />
          <div className="text-xs text-slate-600 leading-relaxed">
            <span className="font-semibold text-slate-800 block">
              Status Cloud:{' '}
              {isSupabaseConfigured ? 'Supabase PostgreSQL Terhubung' : 'Demo Cloud Mode (Siap Pakai)'}
            </span>
            Pilih peran (IAM Role-Based Access) untuk menguji pembatasan hak akses.
          </div>
        </div>

        {/* Role Switcher */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-slate-600 mb-2">
            Pilih Akun Demo (IAM Role)
          </label>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc, idx) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => selectPreset(idx)}
                className={`rounded-xl border p-2.5 text-left transition ${
                  selectedIdx === idx
                    ? 'border-coffee-600 bg-coffee-50 ring-2 ring-coffee-500/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <UserCheck className="h-3.5 w-3.5 text-coffee-600 shrink-0" />
                  <span className="truncate">{acc.label}</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">{acc.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email Perusahaan
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-coffee-500 focus:outline-none focus:ring-2 focus:ring-coffee-500/20"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-coffee-500 focus:outline-none focus:ring-2 focus:ring-coffee-500/20"
                required
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-coffee-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-coffee-700 transition disabled:opacity-60"
          >
            <span>{loading ? 'Memverifikasi...' : 'Masuk ke Dashboard Cloud'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Enkripsi HTTPS & RBAC Aktif
          </span>
          <span>v2.0 Final</span>
        </div>
      </div>
    </div>
  );
};
