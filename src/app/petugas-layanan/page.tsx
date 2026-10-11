"use client";

import { HeadsetIcon, FileText, Clock, CheckCircle2, LogOut, Users, Plus, Inbox, BarChart3, Check, X, Download, Upload, Eye } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

interface MenuItem {
  label: string;
  href: string | null;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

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
  finalDoc?: string | null;
}

const activeMenus: MenuGroup[] = [
  {
    title: "Layanan Surat Menyurat",
    items: [
      { label: "Layanan Surat", href: "/layanan/surat" },
    ],
  },
  {
    title: "Permohonan",
    items: [
      { label: "Surat Masuk", href: "operator/surat-keterangan" },
    ],
  },

];

export default function PetugasLayananPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<RequestData[]>([]);
  const [activeTab, setActiveTab] = useState<'Semua' | 'Baru' | 'Proses' | 'Selesai'>('Semua');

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

  const updateStatus = (id: string, newStatus: RequestData['status']) => {
    const updated = requests.map(req =>
      req.id === id ? { ...req, status: newStatus } : req
    );
    setRequests(updated);
    localStorage.setItem('gampong_requests', JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));
  };

  const handleFinalUpload = (id: string) => {
    // Mock final upload
    const updated = requests.map(req =>
      req.id === id ? { ...req, status: 'Selesai' as const, finalDoc: 'mock_signed_doc.pdf' } : req
    );
    setRequests(updated);
    localStorage.setItem('gampong_requests', JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));
    alert('Surat berhasil diupload dan status diperbarui menjadi Selesai!');
  };

  const filteredRequests = requests.filter(req => {
    if (activeTab === 'Semua') return true;
    if (activeTab === 'Baru') return req.status === 'Masuk';
    if (activeTab === 'Proses') return ['Diterima', 'Approved'].includes(req.status);
    if (activeTab === 'Selesai') return req.status === 'Selesai';
    return true;
  });

  const serviceMetrics = [
    { label: "Permintaan Baru", value: requests.filter(r => r.status === 'Masuk').length.toString(), icon: Inbox, color: "from-[#0f766e] to-[#1a8e88]" },
    { label: "Dalam Proses", value: requests.filter(r => ['Diterima', 'Approved'].includes(r.status)).length.toString(), icon: Clock, color: "from-[#0f766e] to-[#1a8e88]" },
    { label: "Selesai Hari Ini", value: requests.filter(r => r.status === 'Selesai').length.toString(), icon: CheckCircle2, color: "from-[#0f766e] to-[#1a8e88]" },
    { label: "Total Permohonan", value: requests.length.toString(), icon: Users, color: "from-[#0f766e] to-[#1a8e88]" },
  ];

  return (
    <main className="w-full bg-gray-50 min-h-screen">
      {/* Page Title */}
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
              <HeadsetIcon size={24} className="text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white/80 uppercase tracking-[0.15em]">Pelayanan Publik</p>
              <h1 className="text-3xl font-bold text-white sm:text-4xl">Petugas Layanan</h1>
            </div>
          </div>
          <p className="text-white/90 max-w-2xl">Verifikasi dan proses permohonan surat keterangan warga</p>
        </div>
      </div>

      {/* Main Content */}
      <section className="px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-7xl">
          {/* Service Metrics */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Metrik Pelayanan</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {serviceMetrics.map((metric, idx) => {
                const Icon = metric.icon;
                return (
                  <div key={idx} className={`rounded-xl bg-gradient-to-br ${metric.color} text-white p-6 shadow-lg hover:shadow-xl transition-all`}>
                    <div className="flex items-start justify-between mb-4">
                      <Icon size={28} className="opacity-80" />
                    </div>
                    <p className="text-white/80 text-sm font-medium">{metric.label}</p>
                    <p className="text-3xl font-bold mt-2">{metric.value}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Grid */}
          {/* Operator Content */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-md mb-12">
            <div className="p-8 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h3 className="text-2xl font-bold text-gray-900">Permohonan Surat Masuk</h3>
              <div className="flex gap-2">
                {['Semua', 'Baru', 'Proses', 'Selesai'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab as 'Semua' | 'Baru' | 'Proses' | 'Selesai')}
                    className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === tab
                        ? 'bg-[#0f766e] text-white shadow-md'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                  >
                    {tab}
                    {tab === 'Baru' && requests.filter(r => r.status === 'Masuk').length > 0 && (
                      <span className="ml-2 bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">
                        {requests.filter(r => r.status === 'Masuk').length}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-8">
              <div className="grid gap-6">
                {filteredRequests.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-300 p-20 text-center text-gray-400">
                    <FileText size={64} className="mx-auto mb-4 opacity-20" />
                    <p className="text-lg font-medium text-gray-500">Tidak ada permohonan untuk kategori &quot;{activeTab}&quot;</p>
                  </div>
                ) : (
                  filteredRequests.map((req) => (
                    <div key={req.id} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-all">
                      <div className="flex flex-col md:flex-row justify-between gap-6">
                        <div className="space-y-4 flex-1">
                          <div className="flex items-center gap-3">
                            <StatusBadgeOperator status={req.status} />
                            <span className="text-xs font-medium text-gray-500">ID: {req.id} • {req.date}</span>
                          </div>
                          <div>
                            <h2 className="text-xl font-bold text-gray-900">{req.name}</h2>
                            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-y-2 gap-x-4 text-sm text-gray-600">
                              <p><strong className="text-gray-900">NIK:</strong> {req.nik}</p>
                              <p><strong className="text-gray-900">KK:</strong> {req.kk}</p>
                              <p><strong className="text-gray-900">HP:</strong> {req.phone}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2 pt-2">
                            {req.ktp && (
                              <button onClick={() => window.open(req.ktp!, '_blank')} className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-colors">
                                <Eye size={14} /> Lihat KTP
                              </button>
                            )}
                            {req.doc1 && (
                              <button onClick={() => window.open(req.doc1!, '_blank')} className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-colors">
                                <Eye size={14} /> Lampiran 1
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row md:flex-col justify-end gap-3 min-w-[200px]">
                          {req.status === 'Masuk' && (
                            <>
                              <button
                                onClick={() => updateStatus(req.id, 'Diterima')}
                                className="bg-[#0f766e] hover:bg-[#084d48] text-white px-4 py-2.5 rounded-lg font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
                              >
                                <Check size={16} /> Terima & Verifikasi
                              </button>
                              <button
                                onClick={() => updateStatus(req.id, 'Ditolak')}
                                className="bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2.5 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-colors border border-red-100"
                              >
                                <X size={16} /> Tolak Permohonan
                              </button>
                            </>
                          )}

                          {req.status === 'Diterima' && (
                            <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl text-center">
                              <p className="text-xs font-bold text-yellow-700 flex items-center justify-center gap-1.5 mb-1">
                                <Clock size={14} /> Sedang Diverifikasi
                              </p>
                              <p className="text-[10px] text-yellow-600 font-medium mt-1">Menunggu Approval Pimpinan</p>
                            </div>
                          )}

                          {req.status === 'Approved' && (
                            <>
                              <button
                                onClick={() => alert('Simulator: File surat keterangan (PDF) berhasil didownload untuk Tanda Tangan Offline.')}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
                              >
                                <Download size={16} /> Download PDF
                              </button>
                              <button
                                onClick={() => handleFinalUpload(req.id)}
                                className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2.5 rounded-lg font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
                              >
                                <Upload size={16} /> Upload Berkas
                              </button>
                            </>
                          )}

                          {req.status === 'Selesai' && (
                            <div className="bg-green-50 border border-green-200 p-4 rounded-xl text-center flex flex-col items-center justify-center">
                              <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center text-green-600 mb-2">
                                <CheckCircle2 size={16} />
                              </div>
                              <p className="text-xs font-bold text-green-700">Pelayanan Selesai</p>
                            </div>
                          )}

                          {req.status === 'Ditolak' && (
                            <div className="bg-red-50 border border-red-100 p-4 rounded-xl text-center">
                              <p className="text-xs font-bold text-red-600">Permohonan Ditolak</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Service Standards */}
          <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-md">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">Standar Pelayanan</h3>
            <div className="grid gap-6 sm:grid-cols-3">
              {[
                { title: "Waktu Proses", value: "1-3 Hari Kerja", icon: Clock },
                { title: "Kepuasan Pelanggan", value: "4.8/5 Bintang", icon: CheckCircle2 },
                { title: "Tingkat Penyelesaian", value: "98% Tepat Waktu", icon: Users },
              ].map((std, idx) => {
                const Icon = std.icon;
                return (
                  <div key={idx} className="p-6 rounded-xl bg-gradient-to-br from-[#0f766e]/10 to-[#1a8e88]/10 border border-[#0f766e]/20">
                    <Icon size={28} className="text-[#0f766e] mb-2" />
                    <p className="text-sm text-[#0f766e] font-semibold mb-1">{std.title}</p>
                    <p className="text-lg font-bold text-[#0f766e]">{std.value}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function StatusBadgeOperator({ status }: { status: string }) {
  const styles: Record<string, string> = {
    'Masuk': 'bg-blue-100 text-blue-700 border-blue-200',
    'Diterima': 'bg-yellow-100 text-yellow-700 border-yellow-200',
    'Ditolak': 'bg-red-100 text-red-700 border-red-200',
    'Approved': 'bg-purple-100 text-purple-700 border-purple-200',
    'Selesai': 'bg-green-100 text-green-700 border-green-200',
  };

  const label: Record<string, string> = {
    'Masuk': 'SURAT MASUK',
    'Diterima': 'VERIFIKASI',
    'Ditolak': 'DITOLAK',
    'Approved': 'SIAP FINALISASI',
    'Selesai': 'SELESAI',
  };

  return (
    <span className={`px-2 py-0.5 rounded border text-[10px] font-black tracking-widest ${styles[status]}`}>
      {label[status]}
    </span>
  );
}
