"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Users, Package, Activity, CheckCircle2, ArrowRight, LogOut } from "lucide-react";

const topMenus = [
  {
    title: "Umum",
    items: [
      "Administrasi Desa",
      "Pelayanan Desa",
      "Perpajakan (PBB-P2)",
      "Bantuan Sosial",
      "Website Profil",
      "Gampong Digital Mobile App",
      "Andi Smart",
      "Absensi & Buku Tamu",
      "Siskeudes Online",
      "WebGIS Gampong Digital",
      "PENDEKAR",
      "AI News Generator",
      "Komitmen A.M.A.N",
    ],
  },
  {
    title: "Penduduk",
    items: ["Data Keluarga", "Mutasi Penduduk", "Statistik Demografi", "Verifikasi Dokumen"],
  },
  {
    title: "Keuangan",
    items: ["APBDes", "Realisasi Anggaran", "Laporan Kas", "Aset Desa"],
  },
  {
    title: "Pembangunan",
    items: ["RKP Desa", "Progres Proyek", "Monitoring Infrastruktur", "Dokumentasi Lapangan"],
  },
  {
    title: "Kelembagaan",
    items: ["Perangkat Desa", "LPM", "PKK", "Karang Taruna"],
  },
];

const cards = [
  { value: "36", label: "Desa Aktif", icon: Users },
  { value: "13", label: "Fitur Platform", icon: Package },
  { value: "4", label: "Paket Langganan", icon: BarChart3 },
  { value: "99.9%", label: "Uptime Bulanan", icon: Activity },
  { value: "1.286", label: "User Aktif", icon: Users },
  { value: "312", label: "Tiket Terselesaikan", icon: CheckCircle2 },
];

const featureUsage = [
  { name: "Administrasi Desa", villages: 36, package: "Basic - Enterprise" },
  { name: "Pelayanan Desa", villages: 35, package: "Basic - Enterprise" },
  { name: "Perpajakan (PBB-P2)", villages: 22, package: "Pro - Enterprise" },
  { name: "Bantuan Sosial", villages: 19, package: "Pro - Enterprise" },
  { name: "Siskeudes Online", villages: 15, package: "Enterprise" },
  { name: "WebGIS Gampong Digital", villages: 11, package: "Enterprise + Addon" },
  { name: "AI News Generator", villages: 8, package: "Addon AI" },
];

export default function AdministratorPage() {
  const router = useRouter();
  return (
    <main className="w-full bg-white">
      {/* Quick Stats / Title */}
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
              <BarChart3 size={24} className="text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white/80 uppercase tracking-[0.15em]">Control Center</p>
              <h1 className="text-3xl font-bold text-white sm:text-4xl">Administrator Penyedia</h1>
            </div>
          </div>
          <p className="text-white/90 max-w-2xl">Monitoring dan manajemen 36 desa aktif, semua fitur platform, dan performa sistem Gampong Digital.</p>
        </div>
      </div>

      {/* Main Content */}
      <section className="px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-6xl">
          {/* Title Section */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Dashboard Platform</h2>
            <p className="text-gray-600">Ringkasan performa dan statistik penggunaan sistem Gampong Digital secara keseluruhan</p>
          </div>

          {/* Stats Grid */}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-12">
            {cards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <div key={idx} className="rounded-xl bg-gradient-to-br from-[#0f766e] to-[#1a8e88] text-white p-8 shadow-lg">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-4xl font-bold">{card.value}</p>
                      <p className="mt-2 text-white/90">{card.label}</p>
                    </div>
                    <Icon size={24} className="text-white/40" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Content Grid */}
          <div className="grid gap-8 lg:grid-cols-3 mb-12">
            {/* Feature Usage */}
            <div className="lg:col-span-2 rounded-xl border border-gray-200 bg-white p-8">
              <h3 className="text-xl font-bold text-gray-900 mb-2">Penggunaan Fitur per Desa</h3>
              <p className="text-sm text-gray-600 mb-6">Monitoring adopsi fitur seluruh tenant desa untuk menentukan strategi onboarding dan upgrade</p>
              
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-sm text-gray-900">Fitur</th>
                      <th className="text-left py-3 px-4 font-semibold text-sm text-gray-900">Pengguna</th>
                      <th className="text-left py-3 px-4 font-semibold text-sm text-gray-900">Paket</th>
                    </tr>
                  </thead>
                  <tbody>
                    {featureUsage.map((item) => (
                      <tr key={item.name} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm font-semibold text-gray-900">{item.name}</td>
                        <td className="py-3 px-4 text-sm text-gray-700">{item.villages} desa</td>
                        <td className="py-3 px-4 text-sm text-gray-700">{item.package}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Actions Sidebar */}
            <div className="space-y-6">
              <div className="rounded-xl border border-gray-200 bg-white p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Aksi Cepat</h3>
                <div className="space-y-3">
                  <Link href="/monitoring" className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-gray-200 transition-colors">
                    <span className="text-sm font-semibold text-gray-900">Monitoring Multi-Desa</span>
                    <ArrowRight size={16} className="text-gray-400" />
                  </Link>
                  <Link href="/operator" className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-gray-200 transition-colors">
                    <span className="text-sm font-semibold text-gray-900">Lihat Operator</span>
                    <ArrowRight size={16} className="text-gray-400" />
                  </Link>
                  <Link href="/login" className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-gray-200 transition-colors">
                    <span className="text-sm font-semibold text-gray-900">Ganti Role</span>
                    <ArrowRight size={16} className="text-gray-400" />
                  </Link>
                </div>
              </div>

              <div className="rounded-xl bg-blue-50 border border-blue-200 p-6">
                <h3 className="text-sm font-bold text-blue-900 mb-3">Catatan Admin</h3>
                <ul className="space-y-2 text-xs text-blue-800">
                  <li className="flex gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>Aktivasi desa baru dan paket awal</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>Audit role pengguna desa</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>Monitoring performa fitur</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>Evaluasi peluang upsell</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
