"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, BarChart3, FileText, Zap, AlertCircle, Layers, TrendingUp, Loader2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { getStatistikFrontpageAction } from "@/actions/statistik.action";

export default function OperatorPage() {
  const [data, setData] = useState<any>(null);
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

  const pendudukData = data?.byDusun 
    ? Object.keys(data.byDusun).map(k => ({ name: k, total: data.byDusun[k] }))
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
              <div key={idx} className="p-4 rounded-lg bg-white/10 backdrop-blur-lg border border-white/20">
                <p className="text-white/80 text-xs font-semibold uppercase tracking-wide mb-2">{stat.label}</p>
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-bold text-white">{stat.value}</p>
                  <div className="text-white/60">{stat.icon}</div>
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
                        {pendudukData.map((entry: any, index: number) => (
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
              {/* Info Box */}
              <div className="rounded-2xl bg-gradient-to-br from-[#0f766e]/10 to-[#1a8e88]/5 border border-[#0f766e]/20 p-6 shadow-md">
                <div className="flex gap-3 mb-3">
                  <BarChart3 size={20} className="text-[#0f766e] flex-shrink-0" />
                  <h3 className="font-bold text-[#0f766e] text-sm">Dashboard Monitoring</h3>
                </div>
                <p className="text-xs text-[#0f766e]/80 leading-5">
                  Tampilan ini dirancang khusus untuk operator agar memudahkan pemantauan statistik kependudukan dan aktivitas pengajuan layanan surat.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
