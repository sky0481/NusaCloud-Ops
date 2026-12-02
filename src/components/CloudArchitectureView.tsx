import React from 'react';
import { Cloud, Database, Globe, ShieldCheck, Server, ArrowRight } from 'lucide-react';

interface CloudArchitectureViewProps {
  isCloudConnected: boolean;
}

export const CloudArchitectureView: React.FC<CloudArchitectureViewProps> = ({
  isCloudConnected,
}) => {
  const layers = [
    {
      title: '1. Pengguna & Cabang',
      desc: 'Admin Pusat & Kepala Cabang dari 10+ outlet mengakses lewat browser/mobile.',
      icon: Globe,
      badge: 'HTTPS / TLS 1.3',
    },
    {
      title: '2. Edge CDN & PaaS Hosting',
      desc: 'Vercel Edge Network mendistribusikan aplikasi React + Vite dengan Auto-Scaling.',
      icon: Server,
      badge: 'PaaS / Serverless',
    },
    {
      title: '3. Managed Cloud Database',
      desc: 'Supabase Managed PostgreSQL menyimpan tabel branches, inventory_items, & sales_records.',
      icon: Database,
      badge: isCloudConnected ? 'Connected Live' : 'Demo Mode Ready',
    },
    {
      title: '4. Keamanan & Backup',
      desc: 'Row Level Security (RLS), IAM Auth, serta automated daily backup di cloud.',
      icon: ShieldCheck,
      badge: 'UU PDP & ISO 27001',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Arsitektur Cloud Computing</h2>
        <p className="text-sm text-slate-500">
          Pemetaan teknis sistem NusaCloud Ops yang selaras dengan Slide 6 Proposal PT Kopi Nusantara Jaya.
        </p>
      </div>

      <div
        className={`rounded-2xl border p-5 flex items-start gap-4 ${
          isCloudConnected
            ? 'bg-emerald-50 border-emerald-200'
            : 'bg-amber-50 border-amber-200'
        }`}
      >
        <Cloud
          className={`h-6 w-6 mt-0.5 shrink-0 ${
            isCloudConnected ? 'text-emerald-600' : 'text-amber-600'
          }`}
        />
        <div className="text-sm">
          <div className="font-bold text-slate-900">
            {isCloudConnected
              ? 'Mode Aktif: Supabase Cloud PostgreSQL Terhubung'
              : 'Mode Aktif: Demo Cloud Mode (Local Persistence)'}
          </div>
          <p className="text-slate-600 mt-1">
            {isCloudConnected
              ? 'Seluruh operasi CRUD saat ini langsung membaca dan menulis ke database cloud PostgreSQL di Supabase.'
              : 'Aplikasi sedang berjalan dalam mode simulasi lokal agar siap didemokan langsung. Untuk mengaktifkan Cloud PostgreSQL Supabase secara live, isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di environment Vercel / file .env lalu jalankan skrip supabase/schema.sql.'}
          </p>
        </div>
      </div>

      {/* Architecture Layers */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {layers.map((layer, index) => {
          const Icon = layer.icon;
          return (
            <div
              key={layer.title}
              className="relative rounded-2xl bg-white p-5 border border-slate-200 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="rounded-xl bg-coffee-50 p-2.5 text-coffee-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    {layer.badge}
                  </span>
                </div>
                <h3 className="font-semibold text-slate-900 text-sm mb-1.5">{layer.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{layer.desc}</p>
              </div>
              {index < layers.length - 1 && (
                <div className="hidden xl:flex items-center justify-end mt-4 text-slate-300">
                  <ArrowRight className="h-4 w-4" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Deployment Summary */}
      <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-3">
        <h3 className="text-base font-semibold text-slate-900">
          Checklist Deploy Gratis ke Cloud (Supabase + Vercel)
        </h3>
        <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600">
          <li>
            Buat project baru di <span className="font-semibold text-slate-800">Supabase</span>,
            buka menu <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">SQL Editor</span>,
            lalu paste dan jalankan isi file <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">supabase/schema.sql</span>.
          </li>
          <li>
            Salin <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">Project URL</span> dan{' '}
            <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">anon public key</span> dari Project Settings → API.
          </li>
          <li>
            Push folder project ini ke <span className="font-semibold text-slate-800">GitHub</span>, import ke{' '}
            <span className="font-semibold text-slate-800">Vercel</span>, lalu tambahkan Environment Variables{' '}
            <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">VITE_SUPABASE_URL</span> dan{' '}
            <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">VITE_SUPABASE_ANON_KEY</span>.
          </li>
          <li>Klik Deploy — link URL live HTTPS langsung aktif dan siap dipresentasikan bersama proposal!</li>
        </ol>
      </div>
    </div>
  );
};
