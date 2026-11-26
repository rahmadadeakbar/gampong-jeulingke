"use client";

import { useState, useEffect } from "react";
import { Home, FileText, Bell, LogOut, MapPin, Phone, Mail, MessageCircle, Plus, Eye, Clock, CheckCircle, AlertCircle, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSessionAction } from '@/actions/auth.action';
import { getStatusDataAction } from '@/actions/surat.action';
import { db } from '@/lib/dexie';

interface RequestItem {
  id: string;
  name: string;
  nik: string;
  kk: string;
  phone: string;
  status: string;
  date: string;
}

export default function WargaPage() {
  const router = useRouter();

  const [requests, setRequests] = useState<RequestItem[]>([]);

  const handleLogout = () => {
    localStorage.removeItem("user_session");
    router.push("/login");
  };

  useEffect(() => {
    const fetchRequests = async () => {
      // 1. Muat dari IndexedDB local_data_surat (0ms)
      try {
        const localItems = await db.local_data_surat.where('id').above(0).reverse().limit(5).toArray();
        if (localItems && localItems.length > 0) {
          const statusMap = ['Masuk', 'Diterima', 'Approved', 'Ditolak', 'Approved', 'Selesai', 'Selesai'];
          const mapped = localItems.map((row: any) => ({
            id: row.id.toString(),
            name: row.master?.title || row.field?.header || "Surat",
            nik: row.nik,
            kk: row.field?.kk || "-",
            phone: row.field?.telepon || "-",
            status: statusMap[row.level] || 'Masuk',
            date: new Date(row.created_at || Date.now()).toLocaleDateString('id-ID')
          }));
          setRequests(mapped);
        }
      } catch (dexieErr) {
        console.warn('Gagal membaca local_data_surat di dashboard warga:', dexieErr);
      }

      // 2. Jika online, perbarui dari server
      if (typeof navigator === 'undefined' || navigator.onLine) {
        try {
          const { session } = await getSessionAction();
          const userId = session?.user?.id;
          
          if (userId) {
            const res = await getStatusDataAction(userId);
            if (res.success && res.data) {
              const statusMap = ['Masuk', 'Diterima', 'Approved', 'Ditolak', 'Approved', 'Selesai', 'Selesai'];
              const mapped = res.data.slice(0, 5).map((row: any) => ({
                id: row.id.toString(),
                name: row.master?.title || row.field?.header || "Surat",
                nik: row.nik,
                kk: row.field?.kk || "-",
                phone: row.field?.telepon || "-",
                status: statusMap[row.level] || 'Masuk',
                date: new Date(row.created_at).toLocaleDateString('id-ID')
              }));
              setRequests(mapped);
            }
          }
        } catch {
          // offline / error server: data lokal sudah tampil
        }
      }
    };
    fetchRequests();
  }, []);

  const menuItems = [
    { icon: FileText, label: "Ajukan Surat", description: "Permohonan surat keterangan", href: "/layanan/surat" },
    { icon: Eye, label: "Lacak Status", description: "Pantau permintaan surat Anda", href: "/layanan/surat-keterangan/status" },
    { icon: Bell, label: "Pengumuman", description: "Info terbaru dari desa", href: "/agenda" },
    { icon: MapPin, label: "Informasi Desa", description: "Profil dan data desa", href: "/berita" },
  ];



  return (
    <main className="w-full bg-gray-50 min-h-screen">
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1), transparent), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.05), transparent)' }} />
        <div className="relative mx-auto max-w-7xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                <Home size={24} className="text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white/80 uppercase tracking-[0.15em]">Portal Warga</p>
                <h1 className="text-3xl font-bold text-white sm:text-4xl">Layanan Desa Jeulingke</h1>
              </div>
            </div>
            <button onClick={handleLogout} className="relative z-10 p-3 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer">
              <LogOut size={20} />
            </button>
          </div>
          <p className="text-white/90 mt-4 max-w-2xl">Akses layanan desa dan ajukan permintaan surat dengan mudah</p>
        </div>
      </header>

      {/* Main Content */}
      <section className="px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-7xl">
          {/* Main Services */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Layanan Tersedia</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {menuItems.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Link key={idx} href={item.href} className="group p-6 rounded-xl border border-gray-200 bg-white hover:border-[#0f766e] hover:bg-[#0f766e]/5 hover:shadow-lg transition-all">
                    <div className="p-3 rounded-lg bg-gray-100 group-hover:bg-[#0f766e]/10 w-fit mb-4 transition-all">
                      <Icon size={24} className="text-[#0f766e]" />
                    </div>
                    <p className="font-semibold text-gray-900 mb-1">{item.label}</p>
                    <p className="text-sm text-gray-600">{item.description}</p>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Main Grid */}
          <div className="grid gap-8 lg:grid-cols-3 mb-12">
            {/* Requests */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-md">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl font-bold text-gray-900">Permintaan Saya</h3>
                  <Link href="/layanan/surat" className="text-[#0f766e] hover:text-[#084d48] font-semibold text-sm flex items-center gap-1">
                    <Plus size={16} />
                    Baru
                  </Link>
                </div>
                <div className="space-y-3">
                  {requests.length === 0 ? (
                    <div className="p-6 text-center text-sm text-gray-500 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                      Anda belum memiliki riwayat pengajuan surat keterangan.
                    </div>
                  ) : (
                    requests.map((req) => (
                      <div key={req.id} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:shadow-md">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <div className="h-12 w-12 rounded-full bg-[#0f766e]/10 flex items-center justify-center text-[#0f766e] flex-shrink-0">
                              <FileText size={24} />
                            </div>
                            <div>
                              <h3 className="font-bold text-gray-900">Surat Keterangan - {req.name}</h3>
                              <p className="text-xs text-gray-500">ID: {req.id} • Diajukan: {req.date}</p>
                              <div className="mt-2 flex flex-wrap gap-2">
                                <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded text-gray-600">NIK: {req.nik}</span>
                                <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded text-gray-600">KK: {req.kk}</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex flex-col items-end gap-2">
                            <StatusBadge status={req.status} />
                            {req.status === 'Selesai' && (
                              <button className="text-xs font-bold text-[#0f766e] hover:underline flex items-center gap-1">
                                Pelayanan Selesai
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Quick Info */}
            <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-md">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Informasi Kontak</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin size={20} className="text-[#0f766e] flex-shrink-0 mt-1" />
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">Lokasi</p>
                    <p className="text-sm text-gray-600">Gampong Jeulingke, Aceh</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone size={20} className="text-[#0f766e] flex-shrink-0 mt-1" />
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">Telepon</p>
                    <p className="text-sm text-gray-600">(0651) 4321 8765</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail size={20} className="text-[#0f766e] flex-shrink-0 mt-1" />
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">Email</p>
                    <p className="text-sm text-gray-600">info@jeulingke.id</p>
                  </div>
                </div>
                <button className="w-full mt-4 bg-[#0f766e] hover:bg-[#084d48] text-white font-semibold py-2 rounded-lg transition-all flex items-center justify-center gap-2">
                  <MessageCircle size={18} />
                  Chat Layanan
                </button>
              </div>
            </div>
          </div>


        </div>
      </section>
    </main>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    'Masuk': 'bg-blue-100 text-blue-700',
    'Diterima': 'bg-yellow-100 text-yellow-700',
    'Ditolak': 'bg-red-100 text-red-700',
    'Approved': 'bg-purple-100 text-purple-700',
    'Selesai': 'bg-green-100 text-green-700',
  };

  const icons: Record<string, React.ReactNode> = {
    'Masuk': <Clock size={12} />,
    'Diterima': <AlertCircle size={12} />,
    'Ditolak': <Trash2 size={12} />,
    'Approved': <CheckCircle size={12} />,
    'Selesai': <CheckCircle size={12} />,
  };

  const label: Record<string, string> = {
    'Masuk': 'Verifikasi Admin',
    'Diterima': 'Menunggu Approval Pimpinan',
    'Ditolak': 'Permohonan Ditolak',
    'Approved': 'Tanda Tangan Offline',
    'Selesai': 'Selesai & Sesuai',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${styles[status] || styles['Masuk']}`}>
      {icons[status] || icons['Masuk']}
      {label[status] || label['Masuk']}
    </span>
  );
}
