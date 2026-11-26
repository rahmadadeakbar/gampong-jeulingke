'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Inbox,
  Database,
  UploadCloud,
  DownloadCloud,
  RefreshCw,
  Search,
  Trash2,
  Eye,
  FileText,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldAlert,
  ChevronRight,
  Layers,
  Calendar,
  User,
  X
} from 'lucide-react';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import DashboardNav from '@/components/dashboard/DashboardNav';
import { getCurrentProfileAction } from '@/actions/auth.action';
import { db, type LocalDataSurat } from '@/lib/dexie';
import { suratService } from '@/lib/suratService';
import { DATA_SURAT_LEVEL_DICT } from '@/libs/dictionary';

// Helper style untuk badge status level surat resmi
const getLevelBadgeStyle = (level: number | undefined) => {
  switch (level) {
    case 0:
      return 'bg-slate-100 text-slate-800 border-slate-200';
    case 1:
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 2:
      return 'bg-blue-50 text-blue-800 border-blue-200';
    case 3:
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 4:
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 5:
      return 'bg-purple-50 text-purple-800 border-purple-200';
    case 6:
      return 'bg-teal-50 text-teal-800 border-teal-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

export default function SuratOfflinePage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [dataList, setDataList] = useState<LocalDataSurat[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'official'>('all');

  // State interaksi
  const [isSyncingUpload, setIsSyncingUpload] = useState<boolean>(false);
  const [isSyncingDownload, setIsSyncingDownload] = useState<boolean>(false);
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [selectedItem, setSelectedItem] = useState<LocalDataSurat | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // 1. Validasi Hak Akses Khusus Operator
  useEffect(() => {
    let isMounted = true;
    async function verifyOperatorAccess() {
      try {
        setLoading(true);
        let role = '';

        // Prioritaskan session lokal (cepat & tahan offline)
        const stored = typeof window !== 'undefined' ? localStorage.getItem('user_session') : null;
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            role = parsed.role || '';
          } catch { }
        }

        if (!role && typeof window !== 'undefined') {
          const cachedMeta = sessionStorage.getItem('user_profile_meta');
          if (cachedMeta) {
            try {
              const parsedMeta = JSON.parse(cachedMeta);
              role = parsedMeta.role || '';
            } catch { }
          }
        }

        const allowedRoles = ['operator', 'administrator', 'petugas-layanan', 'sekretaris-desa'];

        // Jika terbukti staff yang berwenang secara lokal, langsung izinkan akses tanpa menunggu network
        if (allowedRoles.includes(role)) {
          if (!isMounted) return;
          setCurrentUserRole(role);
          setAuthorized(true);
          setLoading(false);
          return;
        }

        // Jika online, coba verifikasi ke server
        if (navigator.onLine) {
          try {
            const profRes = await getCurrentProfileAction();
            if (profRes.success && profRes.profile) {
              role = profRes.profile.role || role;
            }
          } catch (netErr) {
            console.warn('[SuratOfflinePage] Gagal verifikasi online profil:', netErr);
          }
        }

        if (!isMounted) return;

        setCurrentUserRole(role);
        if (allowedRoles.includes(role)) {
          setAuthorized(true);
        } else {
          setAuthorized(false);
          // Redirect pengguna yang bukan staf berwenang ke dashboard masing-masing
          setTimeout(() => {
            if (role) {
              router.push(`/${role}`);
            } else {
              router.push('/login?redirect=/layanan/surat-offline');
            }
          }, 2000);
        }
      } catch (err) {
        console.error('Gagal memverifikasi hak akses operator:', err);
        if (isMounted) {
          // Jangan kick jika sudah ada role staf yang diizinkan
          const allowedRoles = ['operator', 'administrator', 'petugas-layanan', 'sekretaris-desa'];
          if (!allowedRoles.includes(currentUserRole)) {
            setAuthorized(false);
            router.push('/login?redirect=/layanan/surat-offline');
          }
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    verifyOperatorAccess();
    return () => {
      isMounted = false;
    };
  }, [router]);

  // 2. Ambil seluruh data dari IndexedDB local_data_surat
  const loadIndexedDbData = useCallback(async () => {
    try {
      const records = await db.local_data_surat.toArray();
      // Urutkan: Draf form aktif (id=0) paling atas, lalu id terbesar (terbaru)
      records.sort((a, b) => {
        if (a.id === 0) return -1;
        if (b.id === 0) return 1;
        return b.id - a.id;
      });
      setDataList(records);
    } catch (err) {
      console.error('Gagal mengambil data IndexedDB local_data_surat:', err);
      showAlert('error', 'Gagal membaca data IndexedDB lokal.');
    }
  }, []);

  useEffect(() => {
    if (authorized) {
      loadIndexedDbData();
    }

    // Dengarkan event pembaruan penyimpanan lokal
    const handleStorageUpdate = () => {
      loadIndexedDbData();
    };
    window.addEventListener('local_data_surat_updated', handleStorageUpdate);
    window.addEventListener('local_data_surat_saved', handleStorageUpdate);
    return () => {
      window.removeEventListener('local_data_surat_updated', handleStorageUpdate);
      window.removeEventListener('local_data_surat_saved', handleStorageUpdate);
    };
  }, [authorized, loadIndexedDbData]);

  // Helper Alert
  const showAlert = (type: 'success' | 'error' | 'info', text: string) => {
    setAlertMessage({ type, text });
    setTimeout(() => {
      setAlertMessage((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  // 3. Tombol Sinkronisasi Manual: Bulk Auto Upload
  const handleBulkUpload = async () => {
    try {
      setIsSyncingUpload(true);
      showAlert('info', 'Sedang mengunggah data surat lokal ke server...');
      const res = await suratService.bulkAutoUpload();
      if (res.success) {
        showAlert('success', `Berhasil sinkronisasi unggah: ${res.updatedCount || 0} data diperbarui di server.`);
      } else {
        showAlert('error', `Gagal sinkronisasi unggah: ${res.error || 'Terjadi kesalahan'}`);
      }
      await loadIndexedDbData();
    } catch (err: any) {
      showAlert('error', `Terjadi galat: ${err?.message || 'Gagal memproses unggahan'}`);
    } finally {
      setIsSyncingUpload(false);
    }
  };

  // 4. Tombol Sinkronisasi Manual: Bulk Auto Download
  const handleBulkDownload = async () => {
    try {
      setIsSyncingDownload(true);
      showAlert('info', 'Sedang mengunduh data surat terbaru dari server...');
      const res = await suratService.bulkAutoDownload();
      if (res.success) {
        showAlert('success', `Berhasil mengunduh data server: ${res.count || 0} surat disinkronkan ke lokal.`);
      } else {
        showAlert('error', `Gagal mengunduh: ${res.error || 'Terjadi kesalahan'}`);
      }
      await loadIndexedDbData();
    } catch (err: any) {
      showAlert('error', `Terjadi galat: ${err?.message || 'Gagal mengunduh data'}`);
    } finally {
      setIsSyncingDownload(false);
    }
  };

  // 5. Hapus item spesifik dari IndexedDB
  const handleDeleteItem = async (id: number) => {
    const isDraft = id === 0;
    const confirmText = isDraft
      ? 'Apakah Anda yakin ingin menghapus draf formulir aktif ini dari penyimpanan lokal?'
      : `Apakah Anda yakin ingin menghapus arsip surat lokal ID #${id} dari IndexedDB?`;

    if (!window.confirm(confirmText)) return;

    try {
      setDeletingId(id);
      await db.local_data_surat.delete(id);
      showAlert('success', `Data ${isDraft ? 'draf form' : `surat ID #${id}`} berhasil dihapus.`);
      if (selectedItem?.id === id) {
        setSelectedItem(null);
      }
      await loadIndexedDbData();
    } catch (err) {
      console.error('Gagal menghapus data IndexedDB:', err);
      showAlert('error', 'Gagal menghapus data dari IndexedDB.');
    } finally {
      setDeletingId(null);
    }
  };

  // 6. Hitung Statistik Ringkasan Bersih
  const stats = useMemo(() => {
    const total = dataList.length;
    const draftCount = dataList.filter((d) => d.id === 0).length;
    const officialCount = dataList.filter((d) => d.id > 0).length;
    return { total, draftCount, officialCount };
  }, [dataList]);

  // 7. Filter & Pencarian
  const filteredData = useMemo(() => {
    return dataList.filter((item) => {
      // Filter status tab
      if (statusFilter === 'draft' && item.id !== 0) return false;
      if (statusFilter === 'official' && item.id === 0) return false;

      // Filter query NIK atau ID
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNik = item.nik ? item.nik.toLowerCase().includes(q) : false;
        const matchId = String(item.id).includes(q);
        const matchMaster = item.master?.title ? item.master.title.toLowerCase().includes(q) : false;
        const matchMasterId = String(item.master_id || item.masterId || '').includes(q);
        return matchNik || matchId || matchMaster || matchMasterId;
      }
      return true;
    });
  }, [dataList, statusFilter, searchQuery]);

  // Tampilan saat proses loading verifikasi role
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-[#0f766e] border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-gray-600 font-medium text-sm">Memverifikasi otorisasi akses operator...</p>
      </div>
    );
  }

  // Tampilan jika role bukan operator
  if (authorized === false) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-gray-100">
          <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={36} />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Akses Terbatas: Khusus Operator</h2>
          <p className="text-sm text-gray-600 mb-6">
            Halaman <strong>Surat Offline</strong> hanya dapat diakses secara eksklusif oleh pengguna dengan peran <strong>Operator</strong>.
          </p>
          <div className="p-3 bg-gray-50 rounded-lg text-xs text-gray-500 mb-4">
            Peran Anda saat ini: <span className="font-semibold text-gray-800">{currentUserRole || 'Tamu / Belum Login'}</span>
          </div>
          <p className="text-xs text-gray-400">Mengalihkan secara otomatis ke halaman yang sesuai...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-gray-50 to-gray-100 flex flex-col">
      {/* Header Dashboard Operator */}
      <DashboardHeader />
      <DashboardNav />

      {/* Konten Utama */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Breadcrumb Navigasi */}
        <nav className="flex items-center gap-2 text-xs sm:text-sm text-gray-500">
          <Link href={`/${currentUserRole || 'operator'}`} className="hover:text-[#0f766e] transition-colors capitalize">
            Dashboard {currentUserRole ? currentUserRole.replace('-', ' ') : 'Operator'}
          </Link>
          <ChevronRight size={14} className="text-gray-400" />
          <span className="text-gray-400">Buat Surat</span>
          <ChevronRight size={14} className="text-gray-400" />
          <span className="text-[#0f766e] font-semibold">Surat Offline</span>
        </nav>

        {/* Banner Utama */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f766e] via-[#0d9488] to-[#042f2e] text-white p-6 sm:p-8 shadow-lg">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-teal-100 border border-white/20">
                <Database size={13} />
                IndexedDB: local_data_surat
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Pusat Data Surat Offline & Draf
              </h1>
              <p className="text-sm sm:text-base text-teal-100 leading-relaxed">
                Pantau seluruh data surat lokal peramban, kelola antrian draf aktif formulir (<code className="bg-white/20 px-1 py-0.5 rounded text-white text-xs">id=0</code>), dan lakukan sinkronisasi massal dua arah dengan server desa.
              </p>
            </div>

            {/* Tombol Aksi Sinkronisasi */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
              <button
                onClick={handleBulkUpload}
                disabled={isSyncingUpload || isSyncingDownload}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0f766e] font-semibold text-sm shadow hover:bg-teal-50 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
                title="Unggah semua data lokal (id > 0) ke server"
              >
                <UploadCloud size={17} className={isSyncingUpload ? 'animate-bounce' : ''} />
                {isSyncingUpload ? 'Mengunggah...' : 'Bulk Upload ke Server'}
              </button>

              <button
                onClick={handleBulkDownload}
                disabled={isSyncingUpload || isSyncingDownload}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-800/80 border border-white/20 text-white font-semibold text-sm shadow hover:bg-teal-700/80 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
                title="Unduh seluruh data surat terbaru dari server berbasis RLS"
              >
                <DownloadCloud size={17} className={isSyncingDownload ? 'animate-pulse' : ''} />
                {isSyncingDownload ? 'Mengunduh...' : 'Bulk Download'}
              </button>
            </div>
          </div>
        </div>

        {/* Floating Toast Alert */}
        {alertMessage && (
          <div
            className={`p-4 rounded-xl border flex items-center justify-between shadow-md transition-all animate-in fade-in slide-in-from-top-2 ${
              alertMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : alertMessage.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-blue-50 border-blue-200 text-blue-800'
            }`}
          >
            <div className="flex items-center gap-3">
              {alertMessage.type === 'success' && <CheckCircle2 size={18} className="text-emerald-600" />}
              {alertMessage.type === 'error' && <AlertCircle size={18} className="text-rose-600" />}
              {alertMessage.type === 'info' && <RefreshCw size={18} className="text-blue-600 animate-spin" />}
              <span className="text-sm font-medium">{alertMessage.text}</span>
            </div>
            <button
              onClick={() => setAlertMessage(null)}
              className="text-gray-400 hover:text-gray-600 p-1"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Ringkasan Metrik / Statistik Bersih */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase text-gray-500 tracking-wider">Total Entri Lokal</span>
              <div className="p-2 bg-teal-50 text-[#0f766e] rounded-xl">
                <Database size={18} />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-gray-900">{stats.total}</div>
            <p className="text-xs text-gray-500 mt-1">Seluruh data yang tersimpan di IndexedDB</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-amber-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase text-amber-700 tracking-wider">Draf Formulir Aktif</span>
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                <FileText size={18} />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-amber-800">{stats.draftCount}</div>
            <p className="text-xs text-amber-600 mt-1">Draf formulir aktif peramban (<code className="bg-amber-100 px-1 py-0.5 rounded text-[11px]">id = 0</code>)</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-emerald-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase text-emerald-700 tracking-wider">Surat Tersimpan</span>
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <CheckCircle2 size={18} />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-800">{stats.officialCount}</div>
            <p className="text-xs text-emerald-600 mt-1">Data surat resmi (<code className="bg-emerald-100 px-1 py-0.5 rounded text-[11px]">id &gt; 0</code>)</p>
          </div>
        </div>

        {/* Filter Bar & Tombol Muat Ulang */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Filter Status Sederhana */}
            <div className="inline-flex rounded-xl bg-gray-100 p-1 border border-gray-200 text-xs font-medium">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  statusFilter === 'all'
                    ? 'bg-white text-gray-900 shadow-sm font-semibold'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Semua ({stats.total})
              </button>
              <button
                onClick={() => setStatusFilter('draft')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  statusFilter === 'draft'
                    ? 'bg-white text-amber-700 shadow-sm font-semibold'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Draf Formulir ({stats.draftCount})
              </button>
              <button
                onClick={() => setStatusFilter('official')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  statusFilter === 'official'
                    ? 'bg-white text-emerald-700 shadow-sm font-semibold'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Surat Resmi ({stats.officialCount})
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* Kotak Pencarian */}
            <div className="relative flex-1 sm:w-64">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Cari NIK / ID Surat..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10.5 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:bg-white transition-all"
              />
            </div>

            {/* Tombol Reload Data IndexedDB */}
            <button
              onClick={() => {
                loadIndexedDbData();
                showAlert('info', 'Data IndexedDB lokal disegarkan.');
              }}
              className="p-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-[#0f766e] transition-colors"
              title="Refresh data IndexedDB"
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        {/* Tabel Data IndexedDB */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          {filteredData.length === 0 ? (
            <div className="p-12 text-center space-y-4">
              <div className="w-16 h-16 bg-teal-50 text-[#0f766e] rounded-full flex items-center justify-center mx-auto">
                <Inbox size={32} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-gray-900 text-base">Tidak Ada Data Surat</h3>
                <p className="text-gray-500 text-sm max-w-sm mx-auto">
                  {searchQuery || statusFilter !== 'all'
                    ? 'Tidak ada data yang sesuai dengan kriteria filter saat ini.'
                    : 'Penyimpanan lokal IndexedDB (local_data_surat) saat ini kosong.'}
                </p>
              </div>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  onClick={handleBulkDownload}
                  disabled={isSyncingDownload}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#0f766e] text-white text-xs font-semibold rounded-xl hover:bg-[#084d48] transition-colors shadow-sm"
                >
                  <DownloadCloud size={14} />
                  Unduh Data dari Server
                </button>
                <Link
                  href="/layanan/surat"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 text-xs font-semibold rounded-xl hover:bg-gray-200 transition-colors"
                >
                  <FileText size={14} />
                  Buat Surat Baru
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-semibold border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4">ID Data</th>
                    <th className="px-6 py-4">Pemohon (NIK)</th>
                    <th className="px-6 py-4">Master Surat</th>
                    <th className="px-6 py-4">Status / Level Surat</th>
                    <th className="px-6 py-4">Waktu Pembaruan</th>
                    <th className="px-6 py-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredData.map((item) => {
                    const isDraft = item.id === 0;
                    const updateTimeStr =
                      item.update_datetime || item.created_at || (item as any).update_date;
                    const formattedDate = updateTimeStr
                      ? new Date(updateTimeStr).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '-';

                    const levelLabel =
                      item.level !== undefined && DATA_SURAT_LEVEL_DICT[item.level]
                        ? DATA_SURAT_LEVEL_DICT[item.level]
                        : 'Draft';

                    return (
                      <tr key={item.id} className="hover:bg-gray-50/80 transition-colors">
                        {/* ID Data */}
                        <td className="px-6 py-4">
                          {isDraft ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                              ID 0 (Draf)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded border border-gray-200">
                              #{item.id}
                            </span>
                          )}
                        </td>

                        {/* NIK Pemohon */}
                        <td className="px-6 py-4">
                          <div className="font-semibold text-gray-900 flex items-center gap-1.5">
                            <User size={14} className="text-gray-400" />
                            {item.nik || <span className="text-gray-400 italic">Belum diisi</span>}
                          </div>
                          {item.dusun && (
                            <div className="text-[11px] text-gray-400 mt-0.5">
                              Dusun: {item.dusun}
                            </div>
                          )}
                        </td>

                        {/* Master Surat */}
                        <td className="px-6 py-4">
                          <div className="font-medium text-gray-800">
                            {item.master?.title || (
                              <span className="text-gray-500">
                                Master ID: {item.master_id || item.masterId || '-'}
                              </span>
                            )}
                          </div>
                          {item.nosurat && (
                            <div className="text-[11px] text-teal-700 font-mono mt-0.5">
                              No: {item.nosurat}
                            </div>
                          )}
                        </td>

                        {/* Status / Level Surat */}
                        <td className="px-6 py-4">
                          {isDraft ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock size={12} />
                              Draf Formulir (Lokal)
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${getLevelBadgeStyle(
                                item.level
                              )}`}
                            >
                              <CheckCircle2 size={12} />
                              {levelLabel}
                            </span>
                          )}
                        </td>

                        {/* Waktu Pembaruan */}
                        <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Calendar size={13} className="text-gray-400" />
                            {formattedDate}
                          </div>
                        </td>

                        {/* Tombol Aksi */}
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {/* Tombol Lanjutkan Pengisian Draf */}
                            {isDraft && (item.master_id || item.masterId) && (
                              <Link
                                href={`/layanan/surat-keterangan/${item.master_id || item.masterId}`}
                                className="p-1.5 rounded-lg bg-teal-50 text-[#0f766e] hover:bg-teal-100 transition-colors"
                                title="Buka form & lanjutkan pengisian draf"
                              >
                                <ArrowRight size={16} />
                              </Link>
                            )}

                            {/* Tombol Lihat Detail Payload */}
                            <button
                              onClick={() => setSelectedItem(item)}
                              className="p-1.5 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                              title="Lihat detail isian form / data"
                            >
                              <Eye size={16} />
                            </button>

                            {/* Tombol Hapus */}
                            <button
                              onClick={() => handleDeleteItem(item.id)}
                              disabled={deletingId === item.id}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors disabled:opacity-50"
                              title="Hapus dari penyimpanan lokal"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Tinjauan Detail Data */}
        {selectedItem && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              {/* Header Modal */}
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/70">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-teal-100 text-[#0f766e] rounded-xl">
                    <FileText size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">
                      Detail Data Surat {selectedItem.id === 0 ? '(Draf Formulir)' : `#${selectedItem.id}`}
                    </h3>
                    <p className="text-xs text-gray-500">
                      Master ID: {selectedItem.master_id || selectedItem.masterId || '-'} • NIK: {selectedItem.nik || '-'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedItem(null)}
                  className="text-gray-400 hover:text-gray-700 p-1.5 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Isi Detail Modal */}
              <div className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-gray-700">
                {/* Meta Ringkas */}
                <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                  <div>
                    <span className="text-gray-400 block text-xs">Jenis Entri</span>
                    <span className="font-semibold text-gray-900">
                      {selectedItem.id === 0 ? 'Draf Formulir Aktif (Lokal)' : `Surat Resmi (ID #${selectedItem.id})`}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-xs">Status / Level</span>
                    <span className="font-semibold text-gray-900">
                      {selectedItem.id === 0
                        ? 'Draf Belum Terkirim'
                        : selectedItem.level !== undefined && DATA_SURAT_LEVEL_DICT[selectedItem.level]
                        ? DATA_SURAT_LEVEL_DICT[selectedItem.level]
                        : 'Draft'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-xs">Nomor Surat</span>
                    <span className="font-semibold text-gray-900">{selectedItem.nosurat || '-'}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-xs">Waktu Pembaruan</span>
                    <span className="font-semibold text-gray-900">
                      {selectedItem.update_datetime || selectedItem.created_at || (selectedItem as any).update_date || '-'}
                    </span>
                  </div>
                </div>

                {/* Data Form Dinamis (Field Data) */}
                <div className="space-y-1.5">
                  <h4 className="font-semibold text-gray-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Layers size={14} className="text-[#0f766e]" />
                    Isian Formulir (Field Data)
                  </h4>
                  <pre className="bg-gray-900 text-emerald-400 p-3.5 rounded-xl text-xs overflow-x-auto max-h-48 border border-gray-800 font-mono">
                    {JSON.stringify(
                      selectedItem.fieldData || selectedItem.field || {},
                      null,
                      2
                    )}
                  </pre>
                </div>

                {/* Pertanyaan Tambahan (Full Data) jika ada */}
                {selectedItem.fullData && Object.keys(selectedItem.fullData).length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="font-semibold text-gray-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Layers size={14} className="text-[#0f766e]" />
                      Data Tambahan (Full Data)
                    </h4>
                    <pre className="bg-gray-900 text-teal-300 p-3.5 rounded-xl text-xs overflow-x-auto max-h-36 border border-gray-800 font-mono">
                      {JSON.stringify(selectedItem.fullData, null, 2)}
                    </pre>
                  </div>
                )}

                {/* Berkas Lampiran (File Data) jika ada */}
                {selectedItem.fileData && Object.keys(selectedItem.fileData).length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="font-semibold text-gray-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Layers size={14} className="text-[#0f766e]" />
                      Dokumen Lampiran (File Data)
                    </h4>
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 space-y-1">
                      {Object.entries(selectedItem.fileData).map(([key, val]) => (
                        <div key={key} className="flex items-center justify-between text-xs py-1">
                          <span className="font-medium text-gray-700">{key}:</span>
                          <span className="text-gray-500 font-mono truncate max-w-xs">
                            {val ? (val.startsWith('data:') ? `${val.substring(0, 30)}...` : val) : 'Tidak ada berkas'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Modal */}
              <div className="px-6 py-3.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                <button
                  onClick={() => handleDeleteItem(selectedItem.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 transition-colors"
                >
                  <Trash2 size={14} />
                  Hapus Item Ini
                </button>
                <div className="flex items-center gap-2">
                  {selectedItem.id === 0 && (selectedItem.master_id || selectedItem.masterId) && (
                    <Link
                      href={`/layanan/surat-keterangan/${selectedItem.master_id || selectedItem.masterId}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f766e] text-white text-xs font-semibold hover:bg-[#084d48] transition-colors shadow-sm"
                    >
                      Buka Form Draf
                      <ArrowRight size={14} />
                    </Link>
                  )}
                  <button
                    onClick={() => setSelectedItem(null)}
                    className="px-4 py-2 rounded-xl bg-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-300 transition-colors"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
