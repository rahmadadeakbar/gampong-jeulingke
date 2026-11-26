"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, BarChart3, FileText, Layers, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { getStatistikFrontpageAction } from "@/actions/statistik.action";

interface FrontpageStats {
  totalSuratDiproses?: number | string;
  totalWarga?: number | string;
  totalKK?: number | string;
  totalLaki?: number;
  totalPerempuan?: number;
  byDusun?: Record<string, number>;
}

export default function OperatorPage() {
  const [data, setData] = useState<FrontpageStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await getStatistikFrontpageAction();
        if (res.success && res.data) {
          setData(res.data);
        }
      } catch (error) {
        console.error("Gagal memuat statistik", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const statsCards = [
    { label: "Surat Diproses", value: data?.totalSuratDiproses || "0", icon: <TrendingUp size={20} />, color: "from-emerald-600 to-emerald-700" },
    { label: "Total Warga", value: data?.totalWarga || "0", icon: <Users size={20} />, color: "from-blue-600 to-blue-700" },
    { label: "Kepala Keluarga", value: data?.totalKK || "0", icon: <Layers size={20} />, color: "from-purple-600 to-purple-700" },
  ];

  const byDusun = data?.byDusun;
  const pendudukData = byDusun 
    ? Object.keys(byDusun).map(k => ({ name: k, total: byDusun[k] }))
    : [];
    
  const genderData = [
    { name: 'Laki-laki', value: data?.totalLaki || 0 },
    { name: 'Perempuan', value: data?.totalPerempuan || 0 },
  ];
  
  const COLORS = ['#0f766e', '#14b8a6', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#f43f5e'];
  return (
    <main className="w-full">
      {/* Quick Stats */}
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">Dashboard Operator</h2>
          <p className="text-white/80 mb-8">Pantau statistik desa dan tren pelayanan publik Gampong</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {statsCards.map((stat, idx) => (
              <div 
                key={idx} 
                className="p-5 rounded-2xl bg-white border border-gray-100 shadow-xl flex items-center justify-between transition-all hover:shadow-2xl"
              >
                <div>
                  <p className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">{stat.label}</p>
                  <div className="text-3xl font-black text-gray-900 tracking-tight">
                    {loading ? (
                      <div className="h-8 w-20 bg-gray-200 animate-pulse rounded-md" />
                    ) : (
                      Number(stat.value).toLocaleString('id-ID')
                    )}
                  </div>
                </div>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                  idx === 0 
                    ? 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200' 
                    : idx === 1 
                    ? 'bg-blue-50 text-blue-600 ring-1 ring-blue-200' 
                    : 'bg-purple-50 text-purple-600 ring-1 ring-purple-200'
                }`}>
                  {stat.icon}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <section className="px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-6xl">
          {/* Title Section */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Statistik Gampong</h2>
            <p className="text-gray-600">Ringkasan data kependudukan dan aktivitas pelayanan surat</p>
          </div>

          {/* Content Grid */}
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Charts Section - Main */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* Statistik Penduduk */}
              <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-md">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 rounded-lg bg-[#0f766e]/10">
                    <Users size={20} className="text-[#0f766e]" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Sebaran Penduduk per Dusun</h3>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={pendudukData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        cursor={{ fill: '#f3f4f6' }}
                      />
                      <Bar dataKey="total" name="Total Jiwa" fill="#0f766e" radius={[4, 4, 0, 0]}>
                        {pendudukData.map((_, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Statistik Gender */}
              <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-md">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 rounded-lg bg-[#0f766e]/10">
                    <FileText size={20} className="text-[#0f766e]" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Demografi Gender</h3>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={genderData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        fill="#8884d8"
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {genderData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>

            {/* Sidebar - Right */}
            <div className="space-y-6">
              {/* Info Box: Dashboard Monitoring */}
              <div className="rounded-2xl bg-white border border-teal-200/80 p-6 shadow-md relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-teal-500 to-emerald-500" />
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0 ring-1 ring-teal-200/50">
                    <BarChart3 size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-base leading-tight">Dashboard Monitoring</h3>
                    <p className="text-xs text-teal-700 font-semibold leading-tight mt-0.5">Sistem Informasi Operator</p>
                  </div>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Tampilan ini dirancang khusus untuk operator agar memudahkan pemantauan statistik kependudukan dan aktivitas pengajuan layanan surat secara terpadu.
                </p>
                <div className="mt-5 pt-4 border-t border-gray-100 flex flex-col gap-2">
                  <Link 
                    href="/operator/data-penduduk" 
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200/60 transition-colors"
                  >
                    <span>Kelola Data Penduduk</span>
                    <span>→</span>
                  </Link>
                  <Link 
                    href="/layanan/surat-keterangan/status" 
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200/60 transition-colors"
                  >
                    <span>Tracking Pengajuan Surat</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
