'use client';
import { getSessionAction } from '@/actions/auth.action';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { ChevronRight, FileText, Plus, Filter, Clock, CheckCircle2, AlertCircle, Download, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

import { getActiveMasterSuratForUserAction } from '@/actions/mastersurat.action';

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

  useEffect(() => {
    const fetchMasterSurat = async () => {
      setIsLoading(true);
      try {
        const { session } = await getSessionAction();
        
        const { data, success, debugPayload, pendudukData: pData } = await getActiveMasterSuratForUserAction(session?.user?.id);
        
        if (success) {
          setDataList(data || []);
          if (debugPayload) setDebugInfo(debugPayload);
          if (pData) setPendudukData(pData);
        }
      } catch (error) {
        console.error("Error fetching master surat:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchMasterSurat();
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
