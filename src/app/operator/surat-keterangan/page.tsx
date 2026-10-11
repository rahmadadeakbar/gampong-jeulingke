'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  FileText, 
  Check, 
  X, 
  Download, 
  Upload, 
  Eye, 
  Clock,
  ArrowLeft,
  HeadsetIcon,
  LogOut
} from 'lucide-react';
import { useRouter } from 'next/navigation';

import { activeMenus } from "@/lib/menus";

interface Request {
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

export default function SuratKeteranganOperator() {
  const router = useRouter();
  const [requests, setRequests] = useState<Request[]>([]);
  const [activeTab, setActiveTab] = useState<'Semua' | 'Baru' | 'Proses' | 'Selesai'>('Semua');

  useEffect(() => {
    // Initialize from localStorage on mount
    const saved = localStorage.getItem('gampong_requests');
    if (saved) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect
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
    
    // Listen for changes in other tabs
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const updateStatus = (id: string, newStatus: Request['status']) => {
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

  return (
    <main className="min-h-screen bg-white">
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1), transparent), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.05), transparent)' }} />
        <div className="relative mx-auto max-w-7xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                <HeadsetIcon size={24} className="text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white/80 uppercase tracking-[0.15em]">Pelayanan Publik</p>
                <h1 className="text-3xl font-bold text-white sm:text-4xl">Layanan Surat (Operator)</h1>
              </div>
            </div>
            <button onClick={() => router.push("/login")} className="relative z-10 p-3 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer">
              <LogOut size={20} />
            </button>
          </div>
          <p className="text-white/90 mt-4 max-w-2xl">Verifikasi dan proses permohonan surat keterangan warga</p>
        </div>
      </header>


      {/* Operator Content */}
      <section className="px-6 py-12 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl">
          {/* Tabs */}
          <div className="mb-8 flex border-b border-gray-200">
            {['Semua', 'Baru', 'Proses', 'Selesai'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as 'Semua' | 'Baru' | 'Proses' | 'Selesai')}
                className={`px-6 py-4 text-sm font-bold transition-all ${
                  activeTab === tab 
                    ? 'border-b-2 border-[#0f766e] text-[#0f766e]' 
                    : 'text-gray-500 hover:text-[#0f766e]'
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

          {/* List Section */}
          <div className="grid gap-6">
            {filteredRequests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 p-20 text-center text-gray-400">
                <FileText size={64} className="mx-auto mb-4 opacity-10" />
                <p className="text-lg">Tidak ada permohonan untuk kategori &quot;{activeTab}&quot;</p>
              </div>
            ) : (
              filteredRequests.map((req) => (
                <div key={req.id} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-all">
                  <div className="flex flex-col md:flex-row justify-between gap-6">
                    <div className="space-y-4 flex-1">
                      <div className="flex items-center gap-3">
                        <StatusBadgeOperator status={req.status} />
                        <span className="text-xs text-gray-400">ID: {req.id} • {req.date}</span>
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-gray-900">{req.name}</h2>
                        <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-600">
                          <p><strong>NIK:</strong> {req.nik}</p>
                          <p><strong>KK:</strong> {req.kk}</p>
                          <p><strong>HP:</strong> {req.phone}</p>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap gap-2 pt-2">
                        {req.ktp && (
                          <button onClick={() => window.open(req.ktp!, '_blank')} className="inline-flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-200">
                            <Eye size={14} /> Lihat KTP
                          </button>
                        )}
                        {req.doc1 && (
                          <button onClick={() => window.open(req.doc1!, '_blank')} className="inline-flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-200">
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
                            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2"
                          >
                            <Check size={16} /> Terima & Verifikasi
                          </button>
                          <button 
                            onClick={() => updateStatus(req.id, 'Ditolak')}
                            className="bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2"
                          >
                            <X size={16} /> Tolak Permohonan
                          </button>
                        </>
                      )}

                      {req.status === 'Diterima' && (
                        <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg text-center">
                          <p className="text-xs font-bold text-yellow-700 flex items-center justify-center gap-1 mb-1">
                            <Clock size={14} /> Sedang Diverifikasi
                          </p>
                          <p className="text-[10px] text-yellow-600">Menunggu Approval Pimpinan</p>
                        </div>
                      )}

                      {req.status === 'Approved' && (
                        <>
                          <button 
                            onClick={() => alert('Simulator: File surat keterangan (PDF) berhasil didownload untuk Tanda Tangan Offline.')}
                            className="bg-[#0f766e] hover:bg-[#084d48] text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2"
                          >
                            <Download size={16} /> Download Surat
                          </button>
                          <button 
                            onClick={() => handleFinalUpload(req.id)}
                            className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2"
                          >
                            <Upload size={16} /> Upload & Selesai
                          </button>
                        </>
                      )}

                      {req.status === 'Selesai' && (
                        <div className="bg-green-50 border border-green-200 p-3 rounded-lg text-center">
                          <p className="text-xs font-bold text-green-700 flex items-center justify-center gap-1">
                             Pelayanan Selesai
                          </p>
                        </div>
                      )}
                      
                      {req.status === 'Ditolak' && (
                        <div className="bg-gray-100 p-3 rounded-lg text-center">
                          <p className="text-xs font-bold text-gray-500">Permohonan Ditolak</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

function StatusBadgeOperator({ status }: { status: string }) {
  const styles: Record<string, string> = {
    'Masuk': 'bg-blue-100 text-blue-700',
    'Diterima': 'bg-yellow-100 text-yellow-700',
    'Ditolak': 'bg-red-100 text-red-700',
    'Approved': 'bg-purple-100 text-purple-700',
    'Selesai': 'bg-green-100 text-green-700',
  };

  const label: Record<string, string> = {
    'Masuk': 'SURAT MASUK',
    'Diterima': 'VERIFIKASI',
    'Ditolak': 'DITOLAK',
    'Approved': 'SIAP FINALISASI',
    'Selesai': 'SELESAI',
  };

  return (
    <span className={`px-2 py-0.5 rounded text-[10px] font-black tracking-widest ${styles[status]}`}>
      {label[status]}
    </span>
  );
}
