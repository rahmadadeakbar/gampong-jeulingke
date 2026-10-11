"use client";

import { BookOpen, FileText, Archive, LogOut, Calendar, CheckCircle, Eye, FileCheck, UserCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { sekretarisDesaMenus as activeMenus } from '@/lib/menus';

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

export default function SekreatriDesaPage() {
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
    alert('Surat berhasil disetujui oleh Pimpinan!');
  };

  const pendingApproval = requests.filter(req => req.status === 'Diterima');

  const tasks = [
    { title: "Administrasi & Dokumen", icon: FileText, count: "45 Dokumen", color: "from-[#0f766e] to-[#1a8e88]" },
    { title: "Surat Masuk (Butuh Approval)", icon: Archive, count: pendingApproval.length + " Surat", color: "from-[#0f766e] to-[#1a8e88]" },
    { title: "Jadwal Rapat", icon: Calendar, count: "8 Rapat", color: "from-[#0f766e] to-[#1a8e88]" },
    { title: "Arsip Desa", icon: BookOpen, count: "256 File", color: "from-[#0f766e] to-[#1a8e88]" },
  ];

  return (
    <main className="w-full bg-gray-50 min-h-screen">
      {/* Page Title */}
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
              <BookOpen size={24} className="text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white/80 uppercase tracking-[0.15em]">Administrasi</p>
              <h1 className="text-3xl font-bold text-white sm:text-4xl">Sekretaris Desa</h1>
            </div>
          </div>
          <p className="text-white/90 max-w-2xl">Kelola administrasi, dokumen, dan arsip desa dengan tertib</p>
        </div>
      </div>



      {/* Navigation */}
      <nav className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-lg px-6 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-center gap-1 py-4 -mx-2">
            <button onClick={() => router.push("/sekretaris-desa")} className="px-4 py-2 rounded-lg font-semibold text-[#0f766e] bg-[#0f766e]/10 text-sm transition-colors">Dashboard</button>
            {activeMenus.map((menu) => (
              <div key={menu.title} className="group relative">
                <button className="px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-100 text-sm font-medium flex items-center gap-2 transition-colors">
                  {menu.title}
                  <svg className="w-4 h-4 transition-transform group-hover:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
                </button>
                <div className="invisible group-hover:visible absolute left-0 top-full mt-0 w-56 bg-white border border-gray-200 rounded-lg shadow-xl p-2 z-50">
                  {menu.items.map((item) => {
                    const Icon = item.icon;
                    if (item.href) {
                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          className="flex items-center gap-3 w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-[#0f766e]/10 hover:text-[#0f766e] rounded-lg font-medium transition-colors"
                        >
                          {Icon && <Icon size={16} />}
                          {item.label}
                        </Link>
                      );
                    }
                    return (
                      <button
                        key={item.label}
                        className="flex items-center gap-3 w-full text-left px-4 py-3 text-sm text-gray-400 rounded-lg transition-colors cursor-not-allowed"
                      >
                        {Icon && <Icon size={16} />}
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <section className="px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-7xl">
          {/* Tasks Grid */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Tugas Utama</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {tasks.map((task, idx) => {
                const Icon = task.icon;
                return (
                  <div key={idx} className={`rounded-xl bg-gradient-to-br ${task.color} text-white p-6 shadow-lg hover:shadow-xl transition-all`}>
                    <Icon size={32} className="mb-4 opacity-80" />
                    <p className="font-semibold text-sm mb-2">{task.title}</p>
                    <p className="text-2xl font-bold">{task.count}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Grid */}
          <div className="grid gap-8 lg:grid-cols-1 mb-12">
            {/* Daftar Verifikasi Masuk */}
            <div className="lg:col-span-2">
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
          </div>

          {/* Summary */}
          <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-md">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">Ringkasan Administrasi</h3>
            <div className="grid gap-6 sm:grid-cols-3">
              <div className="p-6 rounded-xl bg-gradient-to-br from-[#0f766e]/10 to-[#1a8e88]/10 border border-[#0f766e]/20">
                <p className="text-sm text-[#0f766e] font-semibold mb-2">Total Dokumen</p>
                <p className="text-4xl font-bold text-[#0f766e]">287</p>
                <p className="text-xs text-[#0f766e]/70 mt-2">+5 dokumen minggu ini</p>
              </div>
              <div className="p-6 rounded-xl bg-gradient-to-br from-[#0f766e]/10 to-[#1a8e88]/10 border border-[#0f766e]/20">
                <p className="text-sm text-[#0f766e] font-semibold mb-2">Surat Terproses</p>
                <p className="text-4xl font-bold text-[#0f766e]">156</p>
                <p className="text-xs text-[#0f766e]/70 mt-2">100% terorganisir</p>
              </div>
              <div className="p-6 rounded-xl bg-gradient-to-br from-[#0f766e]/10 to-[#1a8e88]/10 border border-[#0f766e]/20">
                <p className="text-sm text-[#0f766e] font-semibold mb-2">Rapat Dijadwalkan</p>
                <p className="text-4xl font-bold text-[#0f766e]">8</p>
                <p className="text-xs text-[#0f766e]/70 mt-2">Bulan ini</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
