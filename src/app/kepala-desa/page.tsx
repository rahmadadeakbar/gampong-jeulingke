"use client";

import { Crown, Users, FileText, Calendar, LogOut, BarChart3, TrendingUp, CheckCircle2, AlertCircle, CheckCircle, Eye, FileCheck, UserCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

interface RequestData {
  id: string;
  name: string;
  nik: string;
  kk: string;
  phone: string;
  ktp: string | null;
  doc1: string | null;
  doc2: string | null;
  status: 'Masuk' | 'Diterima' | 'Ditolak' | 'Approved' | 'Selesai';
  date: string;
}

export default function KepalaDesaPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<RequestData[]>([]);

  useEffect(() => {
    // Initialize from localStorage on mount
    const saved = localStorage.getItem('gampong_requests');
    if (saved) {
      try {
        setRequests(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse requests:', e);
      }
    }
    
    const handleStorageChange = () => {
      const updated = localStorage.getItem('gampong_requests');
      if (updated) {
        try {
          setRequests(JSON.parse(updated));
        } catch (e) {
          console.error('Failed to parse requests:', e);
        }
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleApprove = (id: string) => {
    const updated = requests.map(req => 
      req.id === id ? { ...req, status: 'Approved' as const } : req
    );
    setRequests(updated);
    localStorage.setItem('gampong_requests', JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));
    alert('Surat berhasil disetujui oleh Kepala Desa!');
  };

  const pendingApproval = requests.filter(req => req.status === 'Diterima');

  const reports = [
    { title: "Laporan Keuangan Bulan Ini", value: "Rp. 245.5 Juta", icon: TrendingUp, status: "completed" },
    { title: "Surat dalam Proses (Approval)", value: pendingApproval.length + " Permohonan", icon: FileText, status: "pending" },
    { title: "Event Terjadwal", value: "8 Kegiatan", icon: Calendar, status: "active" },
    { title: "Warga Terdata", value: "2,450 KK", icon: Users, status: "completed" },
  ];

  const importantData = [
    { label: "Keuangan Desa", amount: "Rp. 1.2 M", trend: "+5%" },
    { label: "Pengeluaran Bulan Ini", amount: "Rp. 245.5 Juta", trend: "-2%" },
    { label: "Pelayanan Terselesaikan", amount: "156 Surat", trend: "+12%" },
  ];

  return (
    <main className="w-full bg-gray-50 min-h-screen">
      {/* Page Title */}
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
              <Crown size={24} className="text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white/80 uppercase tracking-[0.15em]">Kepemimpinan Desa</p>
              <h1 className="text-3xl font-bold text-white sm:text-4xl">Kepala Desa</h1>
            </div>
          </div>
          <p className="text-white/90 max-w-2xl">Monitor semua aspek penting desa dan dapatkan laporan ringkas</p>
        </div>
      </div>



      {/* Main Content */}
      <section className="px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-7xl">
          {/* Key Reports */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Laporan Utama</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {reports.map((report, idx) => {
                const Icon = report.icon;
                const bgColor = 'from-[#0f766e] to-[#1a8e88]';
                return (
                  <div key={idx} className={`rounded-xl bg-gradient-to-br ${bgColor} text-white p-6 shadow-lg hover:shadow-xl transition-all`}>
                    <div className="flex items-start justify-between mb-4">
                      <Icon size={28} className="opacity-80" />
                    </div>
                    <p className="text-white/80 text-sm font-medium">{report.title}</p>
                    <p className="text-3xl font-bold mt-2">{report.value}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Daftar Verifikasi Masuk */}
          <div className="mb-12">
            <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-md">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <UserCheck size={24} className="text-[#0f766e]" />
                  Daftar Verifikasi Masuk
                </h3>
                <Link href="/monitoring/surat-keterangan" className="text-[#0f766e] hover:text-[#084d48] font-semibold text-sm">
                  Lihat Semua Verifikasi →
                </Link>
              </div>
              
              <div className="grid gap-4">
                {pendingApproval.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-200 p-12 text-center">
                    <FileCheck size={48} className="mx-auto mb-3 text-gray-300" />
                    <h3 className="text-gray-500 font-medium">Tidak ada surat yang butuh persetujuan saat ini.</h3>
                  </div>
                ) : (
                  pendingApproval.map((req) => (
                    <div key={req.id} className="group rounded-xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-all">
                      <div className="flex flex-col md:flex-row justify-between gap-6">
                        <div className="space-y-3">
                          <div>
                            <span className="text-[10px] font-bold text-[#0f766e] bg-[#0f766e]/10 px-2 py-1 rounded mb-2 inline-block">
                              DIVERIFIKASI OPERATOR
                            </span>
                            <h3 className="text-xl font-bold text-gray-900">{req.name}</h3>
                            <p className="text-xs text-gray-500">NIK: {req.nik} • Diajukan: {req.date}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button onClick={() => alert('Simulator: Membuka berkas KTP pemohon...')} className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2.5 py-1.5 rounded-md flex items-center gap-1 hover:bg-blue-100 transition-colors">
                              <Eye size={12} /> KTP
                            </button>
                            {req.doc1 && (
                              <button onClick={() => alert('Simulator: Membuka lampiran 1...')} className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2.5 py-1.5 rounded-md flex items-center gap-1 hover:bg-blue-100 transition-colors">
                                <Eye size={12} /> Lampiran 1
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-end">
                          <button 
                            onClick={() => handleApprove(req.id)}
                            className="w-full md:w-auto bg-[#0f766e] hover:bg-[#084d48] text-white px-6 py-3 rounded-xl font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2"
                          >
                            <CheckCircle size={18} /> Setujui Permohonan
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Main Grid */}
          <div className="mb-12">
            {/* Important Metrics */}
            <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-md">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Metrik Penting Desa</h3>
              <div className="space-y-4">
                {importantData.map((data, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-all">
                    <div>
                      <p className="font-semibold text-gray-900">{data.label}</p>
                      <p className="text-2xl font-bold text-[#0f766e] mt-1">{data.amount}</p>
                    </div>
                    <div className={`text-lg font-bold ${data.trend.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>
                      {data.trend}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Status Overview */}
          <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-md">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">Ringkasan Status Desa</h3>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <div className="p-6 rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200">
                <div className="flex items-center gap-3 mb-3">
                  <CheckCircle2 size={24} className="text-green-600" />
                  <p className="font-semibold text-green-900">Semua Sistem Aktif</p>
                </div>
                <p className="text-sm text-green-700">Platform beroperasi dengan normal</p>
              </div>
              <div className="p-6 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200">
                <div className="flex items-center gap-3 mb-3">
                  <BarChart3 size={24} className="text-blue-600" />
                  <p className="font-semibold text-blue-900">Performa Optimal</p>
                </div>
                <p className="text-sm text-blue-700">99.9% uptime sistem</p>
              </div>
              <div className="p-6 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200">
                <div className="flex items-center gap-3 mb-3">
                  <AlertCircle size={24} className="text-amber-600" />
                  <p className="font-semibold text-amber-900">Tidak Ada Peringatan</p>
                </div>
                <p className="text-sm text-amber-700">Semua data dalam kondisi baik</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
