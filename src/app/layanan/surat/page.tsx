'use client';
import { getSessionAction } from '@/actions/auth.action';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { ChevronRight, FileText, Plus, Filter, Clock, CheckCircle2, AlertCircle, Download, RefreshCw, ChevronDown, ChevronUp, WifiOff, CloudUpload, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

import { getActiveMasterSuratForUserAction } from '@/actions/mastersurat.action';
import { masterSurat2Db } from '@/lib/masterSurat2Db';
import { isAppOffline } from '@/lib/suratService';
import { db } from '@/lib/dexie';

interface MasterSurat {
  id: number;
  kode: string;
  title: string;
  description: string;
  header: string;
  keterangan: string;
  field: any;
  full: any;
  file: any;
  set_gender: number;
  is_warga: boolean;
  is_miskin: boolean;
  flag_aktif: boolean;
}

function LayananSuratPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isDebugMode = searchParams.get('debug') === 'true';

  const [dataList, setDataList] = useState<MasterSurat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pendudukData, setPendudukData] = useState<any>(null);
  const [debugInfo, setDebugInfo] = useState<any>({ message: 'Memuat data...' });

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedService, setSelectedService] = useState<MasterSurat | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [offlineAlert, setOfflineAlert] = useState<string | null>(null);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);

  useEffect(() => {
    // 1. Monitor status koneksi online/offline secara reaktif
    const updateOfflineState = () => {
      setIsOffline(isAppOffline());
    };
    updateOfflineState();
    window.addEventListener('online', updateOfflineState);
    window.addEventListener('offline', updateOfflineState);
    window.addEventListener('storage', updateOfflineState);

    // Cek antrean permohonan surat sementara di IndexedDB local_data_surat
    const checkPendingSurat = async () => {
      try {
        const count = await db.local_data_surat.where('id').above(0).count();
        setPendingSyncCount(count);
      } catch (err) {
        console.warn('[LayananSuratPage] Gagal membaca local_data_surat:', err);
      }
    };
    checkPendingSurat();
    window.addEventListener('local_data_surat_updated', checkPendingSurat);

    // 2. Helper: Timeout race 6 detik (Perlakukan sebagai Offline jika respon server > 6 Detik secara akumulatif)
    const timeoutPromise = <T,>(promise: Promise<T>, ms: number = 6000): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT_6S')), ms)),
      ]);

    // 3. Tampilkan data dari IndexedDB local_master_surat2 melalui dexie.js terlebih dahulu di baris 49 (0ms!)
    if (masterSurat2Db) {
      masterSurat2Db.local_master_surat2
        .toArray()
        .then((cached) => {
          if (cached && cached.length > 0) {
            setDataList(cached as MasterSurat[]); // Baris 49: Tampilkan data dari IndexedDB local_master_surat2 terlebih dahulu
            setIsLoading(false);

            // Pre-cache dinamis rute /layanan/surat-keterangan/[id] ke Service Worker tanpa hardcoding ID
            if (typeof window !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker.controller) {
              const dynamicRoutes = cached.map((item: any) => `/layanan/surat-keterangan/${item.id}`);
              navigator.serviceWorker.controller.postMessage({
                type: 'PRECACHE_SURAT_ROUTES',
                routes: dynamicRoutes,
              });
            }
          }
        })
        .catch((err) => {
          console.warn('[LayananSuratPage] Gagal memuat cache local_master_surat2 dari Dexie:', err);
        });
    }

    // 4. Download dari server dengan fungsi getActiveMasterSuratForUserAction() -> simpan ke indexdb local_master_surat2 melalui dexie.js
    const fetchMasterSurat = async () => {
      // Jika terdeteksi offline, batalkan request ke server dan gunakan cache Dexie
      if (isAppOffline()) {
        setIsLoading(false);
        return;
      }

      try {
        // Menggabungkan alur agar total waktu keduanya tidak melebihi 6 detik secara akumulatif:
        const { data, success, debugPayload, pendudukData: pData } = await timeoutPromise(
          (async () => {
            const { session } = await getSessionAction();
            return await getActiveMasterSuratForUserAction(session?.user?.id);
          })(),
          6000
        );
        
        if (success && data) {
          // Simpan ke IndexedDB local_master_surat2 melalui dexie.js
          if (masterSurat2Db && data.length > 0) {
            const dbRef = masterSurat2Db;
            try {
              await dbRef.transaction('rw', dbRef.local_master_surat2, async () => {
                await dbRef.local_master_surat2.clear();
                await dbRef.local_master_surat2.bulkAdd(data);
              });
            } catch (err) {
              console.warn('[LayananSuratPage] Gagal menyimpan ke IndexedDB local_master_surat2:', err);
            }
          }

          setDataList(data || []); // Baris 49: Timpa kembali data state dataList
          if (debugPayload) setDebugInfo(debugPayload);
          if (pData) setPendudukData(pData);

          // Pre-cache dinamis rute /layanan/surat-keterangan/[id] ke Service Worker tanpa hardcoding ID
          if (typeof window !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker.controller && Array.isArray(data)) {
            const dynamicRoutes = data.map((item: any) => `/layanan/surat-keterangan/${item.id}`);
            navigator.serviceWorker.controller.postMessage({
              type: 'PRECACHE_SURAT_ROUTES',
              routes: dynamicRoutes
            });
          }
        }
      } catch (error: any) {
        if (error?.message === 'TIMEOUT_6S' || error?.message === 'TIMEOUT_3S') {
          if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem('is_app_offline', 'true');
          }
          setIsOffline(true);
          console.warn('[LayananSuratPage] Server timeout > 6 detik (Timeout Race). Memperlakukan status sebagai offline dan memuat data dari IndexedDB local_master_surat2.');
        } else {
          console.error('[LayananSuratPage] Error saat fetch master surat:', error);
        }
      } finally {
        setIsLoading(false);
      }
    };
    fetchMasterSurat();

    return () => {
      window.removeEventListener('online', updateOfflineState);
      window.removeEventListener('offline', updateOfflineState);
      window.removeEventListener('storage', updateOfflineState);
      window.removeEventListener('local_data_surat_updated', checkPendingSurat);
    };
  }, []);

  const filteredServices = dataList.filter(service => {
    const matchesSearch = service.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         service.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  const handleViewDetail = (service: MasterSurat) => {
    setSelectedService(service);
    setShowDetail(true);
  };

  const handleApply = (serviceId: number) => {
    // Jika offline, informasikan bahwa formulir tetap dapat diproses dan disimpan di IndexedDB lokal
    if (isAppOffline() || isOffline) {
      console.log(`[LayananSuratPage] Membuka permohonan surat #${serviceId} dalam mode offline.`);
    }
    router.push(`/layanan/surat-keterangan/${serviceId}`);
  };

  // Helper to extract docs from file JSON
  const getRequiredDocs = (fileJson: any) => {
    if (!fileJson) return [];
    try {
      const keys = Object.keys(fileJson);
      return keys.map(k => fileJson[k].text || fileJson[k]);
    } catch {
      return [];
    }
  };

  return (
    <main className="w-full bg-gray-50 min-h-screen">
      {/* Page Title */}
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6">
            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-2">Layanan Surat Keterangan</h1>
            <p className="text-white/90 text-lg max-w-2xl">Berbagai jenis surat keterangan resmi dari Gampong Jeulingke untuk memenuhi kebutuhan administrasi Anda</p>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-white/10 backdrop-blur-lg border border-white/20">
              <p className="text-white/80 text-xs font-semibold uppercase mb-2">Total Layanan</p>
              <p className="text-3xl font-bold text-white">{dataList.length}</p>
            </div>
            <div className="p-4 rounded-lg bg-white/10 backdrop-blur-lg border border-white/20">
              <p className="text-white/80 text-xs font-semibold uppercase mb-2">Layanan Aktif</p>
              <p className="text-3xl font-bold text-white">{dataList.length}</p>
            </div>
            <div className="p-4 rounded-lg bg-white/10 backdrop-blur-lg border border-white/20">
              <p className="text-white/80 text-xs font-semibold uppercase mb-2">Proses Rata-rata</p>
              <p className="text-2xl font-bold text-white">1-3 hari</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <section className="px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-6xl">
          {/* Alert Dismissible Banner saat tombol Ajukan / Ajukan Sekarang diklik ketika offline */}
          {offlineAlert && (
            <div className="offline-alert-box mb-6 p-4 rounded-xl flex items-start justify-between gap-3 bg-red-50 border border-red-200 text-red-900 animate-in fade-in">
              <div className="flex items-start gap-3">
                <WifiOff size={20} className="text-red-600 mt-0.5 shrink-0" />
                <div className="text-sm leading-relaxed">
                  <strong className="block font-bold mb-0.5">Pengajuan Dibatalkan (Mode Offline)</strong>
                  {offlineAlert}
                </div>
              </div>
              <button
                onClick={() => setOfflineAlert(null)}
                className="text-red-400 hover:text-red-700 p-1 rounded-md transition-colors"
                aria-label="Tutup pesan"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Banner Status Mode Offline 0ms */}
          {isOffline && !offlineAlert && (
            <div className="offline-alert-box warning mb-6 p-4 rounded-xl flex items-start gap-3 bg-teal-50 border border-teal-200 text-teal-900 animate-in fade-in">
              <WifiOff size={20} className="text-teal-600 mt-0.5 shrink-0" />
              <div className="text-xs sm:text-sm leading-relaxed">
                <strong className="block font-bold mb-0.5">Mode Offline 0ms Aktif</strong>
                Daftar layanan surat dimuat instan dari penyimpanan lokal IndexedDB (<code>local_master_surat2</code>). Anda tetap dapat mengisi dan mengajukan surat; data akan disimpan aman di IndexedDB (<code>local_data_surat</code>) dan otomatis disinkronkan ke server saat kembali online.
              </div>
            </div>
          )}

          {/* Banner Status Sinkronisasi local_data_surat */}
          {pendingSyncCount > 0 && (
            <div className="offline-alert-box info mb-6 p-4 rounded-xl flex items-start gap-3 bg-teal-50 border border-teal-200 text-teal-900 animate-in fade-in">
              <CloudUpload size={20} className="text-teal-600 mt-0.5 shrink-0" />
              <div className="text-xs sm:text-sm leading-relaxed">
                <strong className="block font-bold mb-0.5">Antrean Sinkronisasi Aktif (IndexedDB local_data_surat)</strong>
                Terdapat <strong>{pendingSyncCount}</strong> permohonan surat tersimpan sementara di penyimpanan lokal browser. Data ini akan disinkronisasikan secara otomatis ke server segera setelah terhubung ke internet.
              </div>
            </div>
          )}

          {/* Filters and Search */}
          <div className="mb-8 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Cari jenis surat..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent transition-all"
                />
              </div>

            </div>
          </div>

          {/* Services Grid */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {isLoading ? (
              <div className="col-span-full py-12 flex flex-col items-center justify-center text-gray-500">
                <RefreshCw size={36} className="animate-spin mb-4 text-[#0f766e]" />
                <p>Memuat data layanan surat dari database...</p>
              </div>
            ) : filteredServices.length > 0 ? (
              filteredServices.map((service) => {
                const requiredDocs = getRequiredDocs(service.file);
                
                return (
                  <div
                    key={service.id}
                    className="rounded-2xl border border-gray-200 bg-white p-6 shadow-md hover:shadow-lg hover:border-[#0f766e] transition-all flex flex-col"
                  >
                    {/* Header */}
                    <div className="flex items-start gap-4 mb-4">
                      <div className="p-3 rounded-lg bg-[#0f766e]/10">
                        <FileText size={24} className="text-[#0f766e]" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 leading-tight">{service.title}</h3>
                        <span className="inline-block mt-2 px-3 py-1 rounded-full text-[10px] font-bold bg-green-100 text-green-700 uppercase">
                          Aktif
                        </span>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-gray-600 text-sm mb-4 line-clamp-2">{service.description || "Tidak ada deskripsi"}</p>

                    {/* Quick Info */}
                    <div className="space-y-3 mb-6 flex-1">
                      <div className="flex items-center gap-3 text-sm">
                        <Clock size={16} className="text-[#0f766e] flex-shrink-0" />
                        <span className="text-gray-700"><strong>Waktu:</strong> 1-3 hari kerja</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <AlertCircle size={16} className="text-[#0f766e] flex-shrink-0" />
                        <span className="text-gray-700"><strong>Biaya:</strong> Gratis</span>
                      </div>
                      <div className="text-sm mt-3">
                        <p className="font-semibold text-gray-900 mb-2">Dokumen diperlukan:</p>
                        {requiredDocs.length > 0 ? (
                          <ul className="text-gray-600 text-xs space-y-1">
                            {requiredDocs.slice(0, 2).map((doc: string, idx: number) => (
                              <li key={idx} className="capitalize">• {doc}</li>
                            ))}
                            {requiredDocs.length > 2 && (
                              <li className="text-[#0f766e] font-semibold">+ {requiredDocs.length - 2} dokumen lainnya</li>
                            )}
                          </ul>
                        ) : (
                          <p className="text-xs text-gray-400 italic">Tidak ada lampiran wajib</p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t border-gray-200">
                      <button
                        onClick={() => handleViewDetail(service)}
                        className="flex-1 px-4 py-2 text-sm font-semibold text-[#0f766e] border border-[#0f766e] rounded-lg hover:bg-[#0f766e]/10 transition-all"
                      >
                        Lihat Detail
                      </button>
                      <button
                        onClick={() => handleApply(service.id)}
                        className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#0f766e] to-[#1a8e88] rounded-lg hover:shadow-md transition-all"
                      >
                        Ajukan
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-full text-center py-12">
                <FileText size={48} className="mx-auto text-gray-400 mb-4 opacity-30" />
                <p className="text-gray-600 text-lg font-medium">Belum ada layanan surat tersedia</p>
                <p className="text-gray-400 text-sm mt-1">Operator belum menambahkan Master Surat ke dalam Database</p>
              </div>
            )}
          </div>

          {/* Data Debugging Section (JSON Dump) */}
          {isDebugMode && (
            <div className="mt-12 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-900 border-l-4 border-gray-500 pl-3 text-lg">
                  Data Debugging (Developer View)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowDebug(!showDebug)}
                  className="text-gray-500 text-sm font-semibold hover:underline flex items-center gap-1"
                >
                  {showDebug ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  {showDebug ? "Sembunyikan" : "Tampilkan"} Data
                </button>
              </div>
              <div className={`${showDebug ? "grid" : "hidden"} gap-6 md:grid-cols-2`}>
                <div className="bg-gray-900 p-4 rounded-xl overflow-x-auto text-xs text-green-400 font-mono shadow-inner">
                  <p className="text-gray-400 mb-2 border-b border-gray-700 pb-1">Penduduk Data (User)</p>
                  <pre>{JSON.stringify(pendudukData, null, 2) || 'Belum ada data penduduk dimuat.'}</pre>
                </div>
                <div className="bg-gray-900 p-4 rounded-xl overflow-x-auto text-xs text-blue-400 font-mono shadow-inner">
                  <p className="text-gray-400 mb-2 border-b border-gray-700 pb-1">Session & Profile Debug</p>
                  <pre>{JSON.stringify(debugInfo, null, 2)}</pre>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Detail Modal */}
      {showDetail && selectedService && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-r from-[#0f766e] to-[#1a8e88] px-8 py-6 flex items-center justify-between border-b border-gray-200 z-10">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-white/20">
                  <FileText size={24} className="text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white">{selectedService.title}</h2>
              </div>
              <button
                onClick={() => setShowDetail(false)}
                className="text-white hover:text-gray-200 transition-colors text-2xl leading-none"
              >
                ×
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-8 space-y-6">
              {/* Description */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Deskripsi</h3>
                <p className="text-gray-700 leading-relaxed">{selectedService.description || "Tidak ada deskripsi."}</p>
              </div>

              {/* Info Cards */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                  <p className="text-sm text-blue-600 font-semibold mb-1">WAKTU PROSES</p>
                  <p className="text-xl font-bold text-blue-900">1-3 hari kerja</p>
                </div>
                <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                  <p className="text-sm text-green-600 font-semibold mb-1">BIAYA</p>
                  <p className="text-xl font-bold text-green-900">Gratis</p>
                </div>
              </div>

              {/* Persyaratan (Keterangan) */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Persyaratan & Keterangan Tambahan</h3>
                {selectedService.keterangan ? (
                  <div 
                    className="prose prose-sm max-w-none text-gray-700 bg-gray-50 p-4 rounded-xl border border-gray-200"
                    dangerouslySetInnerHTML={{ __html: selectedService.keterangan }}
                  />
                ) : (
                  <p className="text-gray-500 italic">Tidak ada persyaratan khusus.</p>
                )}

                
                {/* Specific Filters Badges */}
                {(selectedService.set_gender > 0 || selectedService.is_warga || selectedService.is_miskin) && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {selectedService.set_gender === 1 && <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-full border border-blue-200">Khusus Laki-laki</span>}
                    {selectedService.set_gender === 2 && <span className="px-3 py-1 bg-pink-100 text-pink-700 text-xs font-bold rounded-full border border-pink-200">Khusus Perempuan</span>}
                    {selectedService.is_warga && <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200">Wajib Terdaftar (Warga Asli)</span>}
                    {selectedService.is_miskin && <span className="px-3 py-1 bg-orange-100 text-orange-700 text-xs font-bold rounded-full border border-orange-200">SKTM / Keluarga Miskin</span>}
                  </div>
                )}
              </div>

              {/* Dokumen Diperlukan */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Dokumen Lampiran yang Diperlukan</h3>
                <div className="space-y-2">
                  {getRequiredDocs(selectedService.file).length > 0 ? (
                    getRequiredDocs(selectedService.file).map((doc: string, idx: number) => (
                      <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <Download size={18} className="text-[#0f766e]" />
                        <span className="text-gray-700 capitalize">{doc}</span>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                      <CheckCircle2 size={18} className="text-[#0f766e]" />
                      <span className="text-gray-700">Tidak ada lampiran dokumen tambahan yang diwajibkan</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-6 border-t border-gray-200">
                <button
                  onClick={() => setShowDetail(false)}
                  className="flex-1 px-6 py-3 text-sm font-semibold text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50 transition-all"
                >
                  Tutup
                </button>
                <button
                  onClick={() => {
                    if (isAppOffline() || isOffline) {
                      const offlineMsg = "Halaman sedang offline. Proses pengajuan surat tidak dapat diteruskan saat tidak terhubung ke jaringan internet. Silakan periksa koneksi internet Anda.";
                      alert(offlineMsg);
                      setOfflineAlert(offlineMsg);
                      setShowDetail(false);
                      return;
                    }
                    handleApply(selectedService.id);
                    setShowDetail(false);
                  }}
                  className="flex-1 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-[#0f766e] to-[#1a8e88] rounded-lg hover:shadow-md transition-all"
                >
                  Ajukan Sekarang
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function LayananSuratPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-500 animate-pulse">Memuat layanan...</div>}>
      <LayananSuratPageContent />
    </Suspense>
  );
}
