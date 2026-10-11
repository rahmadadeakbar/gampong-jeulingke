'use client';
import { getSessionAction } from '@/actions/auth.action';

import { Suspense, useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronRight, ChevronLeft, FileText, CheckCircle, Clock, XCircle, Settings, Download, Upload, Check, ChevronDown, Paperclip, Loader2, X, DownloadIcon } from 'lucide-react';
import { getStatusDataAction, updateStatusAction, uploadFinalAction, updateSuratFieldAction, genNoSuratAction } from '@/actions/surat.action';
import { isAllowedAccess } from '@/data/services/datasurat.helper';
import { generateDocxAction } from '@/actions/generateDocx.action';
import { DATA_SURAT_LEVEL_DICT } from '@/libs/dictionary';

interface RequestData {
  id: number;
  nik: string;
  field: Record<string, any>;
  level: number;
  dusun: string;
  komentar: string | null;
  final: string | null;
  created_at: string;
  master_id: number;
  master?: {
    title: string;
    template: string;
  };
  penduduk_detail?: {
    id: string;
  };
}

interface ProfileData {
  role: string;
  nik: string | null;
  isKadus?: boolean;
  kadusDusunIds?: string[];
}

function SuratKeteranganStatusContent() {
  const searchParams = useSearchParams();
  const isDebugMode = searchParams.get('debug') === 'true';

  const [requests, setRequests] = useState<RequestData[]>([]);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [authUserId, setAuthUserId] = useState<string>('');
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [filterNik, setFilterNik] = useState('');
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadTargetId, setUploadTargetId] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const fetchStatusData = async () => {
    try {
      setLoading(true);
      const { session } = await getSessionAction();
      const userId = session?.user?.id;
      if (userId) setAuthUserId(userId);

      if (!userId) {
        setLoading(false);
        return;
      }

      const res = await getStatusDataAction(userId);
      if (res.success) {
        setRequests(res.data || []);
        setProfile(res.profile || null);
      } else {
        console.error("API Error in getStatusDataAction:", res.error);
        setProfile({ role: `Error: ${res.error}`, nik: null } as any);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatusData();
  }, []);

  const handleAction = async (id: number, action: string, level?: number) => {
    if (!confirm(`Anda yakin ingin melakukan aksi '${action}' pada dokumen ini?`)) return;
    setActionLoading(id);
    try {
      const { session } = await getSessionAction();
      const userId = session?.user?.id;

      const payload = { id, action, level, userId, komentar: null };
      const res = await updateStatusAction(payload);
      if (res.success) {
        await fetchStatusData();
      } else {
        alert('Gagal: ' + (res.error || 'Terjadi kesalahan'));
      }
    } catch (error) {
      console.error(error);
      alert('Gagal mengeksekusi aksi');
    } finally {
      setActionLoading(null);
    }
  };

  const handlePreviewSurat = async (req: RequestData) => {
    setActionLoading(req.id);
    try {
      const res = await generateDocxAction(
        req.master?.template || '',
        req.field,
        req.id.toString()
      );
      if (res.success && res.url) {
        const generatedUrl = `${res.url}?v=${Date.now()}`;
        setPreviewUrl(generatedUrl);
      } else {
        alert('Gagal generate preview dokumen');
      }
    } catch (e) {
      alert('Terjadi kesalahan saat membuat preview');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDownloadFinal = async (req: RequestData) => {
    setActionLoading(req.id);
    try {
      // Dapatkan nomor surat dinamis
      const genRes = await genNoSuratAction(req.id, req.master_id);
      const generatedNoSurat = genRes.success ? genRes.nosurat : '';

      const todayStr = new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
      const updatedField = {
        ...(req.field || {}),
        today: todayStr,
        nosurat: generatedNoSurat
      };

      const resUpdate = await updateSuratFieldAction(req.id, updatedField);
      if (!resUpdate.success) {
        console.warn('Gagal menyimpan update field:', resUpdate.error);
        // We can continue generating even if save fails, or we can throw. Let's just log warning.
      }

      const res = await generateDocxAction(
        req.master?.template || '',
        updatedField,
        req.id.toString()
      );

      if (res.success && res.url) {
        const generatedUrl = `${res.url}?v=${Date.now()}`;
        const a = document.createElement('a');
        a.href = generatedUrl;
        a.download = `Surat_${req.master?.title?.replace(/\s+/g, '_') || 'Keterangan'}_${req.nik}.docx`;
        a.target = "_blank";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else {
        alert('Gagal mendownload dokumen');
      }
    } catch (e) {
      alert('Terjadi kesalahan saat membuat dokumen download');
    } finally {
      setActionLoading(null);
    }
  };

  const handleKomentar = async (id: number, existingComment: string | null) => {
    const comment = window.prompt('Masukkan catatan/komentar (opsional, kosongkan untuk menghapus):', existingComment || '');
    if (comment === null) return;

    setActionLoading(id);
    try {
      const { session } = await getSessionAction();
      const userId = session?.user?.id;

      const payload = { id, action: 'komentar', level: undefined, userId, komentar: comment };
      const res = await updateStatusAction(payload);
      if (res.success) {
        await fetchStatusData();
      } else {
        alert('Gagal menyimpan komentar: ' + (res.error || 'Terjadi kesalahan'));
      }
    } catch (error) {
      alert('Gagal mengeksekusi aksi');
    } finally {
      setActionLoading(null);
    }
  };

  const triggerUpload = (id: number) => {
    setUploadTargetId(id);
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadTargetId) return;

    setActionLoading(uploadTargetId);
    try {
      const { session } = await getSessionAction();
      const userId = session?.user?.id;

      const formData = new FormData();
      formData.append('id', uploadTargetId.toString());
      formData.append('file', file);
      if (userId) formData.append('userId', userId);

      const res = await uploadFinalAction(formData);
      if (res.success) {
        alert('Berkas final berhasil diunggah!');
        await fetchStatusData();
      } else {
        alert('Gagal upload: ' + (res.error || 'Terjadi kesalahan'));
      }
    } catch (err) {
      alert('Terjadi kesalahan koneksi');
    } finally {
      setActionLoading(null);
      setUploadTargetId(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const getStatusText = (level: number) => {
    return DATA_SURAT_LEVEL_DICT[level] || 'Tidak Diketahui';
  };

  const getStatusColor = (level: number) => {
    switch (level) {
      case 0: return 'bg-gray-100 text-gray-800';
      case 1: return 'bg-orange-100 text-orange-800';
      case 2: return 'bg-blue-100 text-blue-800';
      case 3: return 'bg-red-100 text-red-800';
      case 4: return 'bg-yellow-100 text-yellow-800';
      case 5: return 'bg-purple-100 text-purple-800';
      case 6: return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Pagination & Filtering Logic
  const filteredRequests = requests.filter(req => {
    const matchNik = filterNik === '' || req.nik.includes(filterNik);
    const matchLevel = filterLevel === 'all' || req.level.toString() === filterLevel;
    return matchNik && matchLevel;
  });

  const itemsPerPage = 10;
  const totalPages = Math.ceil(filteredRequests.length / itemsPerPage);
  const paginatedRequests = filteredRequests.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <main className="min-h-screen bg-gray-50 pb-20">
      {/* Page Title */}
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="mb-2">
            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-2">Monitoring Surat</h1>
            <p className="text-white/90 text-lg max-w-2xl">Pantau seluruh permohonan surat keterangan masuk secara komprehensif</p>
          </div>
        </div>
      </div>

      <section className="px-6 py-12 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-5xl">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Pemantauan Status Permohonan</h2>
              <div className="text-sm font-semibold text-[#0f766e] bg-teal-50 px-3 py-1 rounded-full">
                Peran: {profile?.role || 'Guest'}
              </div>
            </div>
            {loading ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="animate-spin text-[#0f766e]" size={32} />
              </div>
            ) : (
              <div className="grid gap-4">
                <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl border border-gray-200 mb-2">
                  <input
                    type="text"
                    placeholder="Cari berdasarkan NIK..."
                    value={filterNik}
                    onChange={(e) => {
                      setFilterNik(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="flex-1 px-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0f766e] focus:outline-none"
                  />
                  <select
                    value={filterLevel}
                    onChange={(e) => {
                      setFilterLevel(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="px-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0f766e] focus:outline-none"
                  >
                    <option value="all">Semua Status</option>
                    <option value="0">Draft/Masuk</option>
                    <option value="1">Verifikasi Kadus</option>
                    <option value="2">Diproses</option>
                    <option value="3">Dibatalkan</option>
                    <option value="4">Disetujui</option>
                    <option value="5">Dicetak/Final</option>
                    <option value="6">Selesai</option>
                  </select>
                </div>
                {filteredRequests.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 bg-white">
                    <FileText size={48} className="mx-auto mb-4 opacity-20" />
                    <p>Tidak ada data permohonan surat yang sesuai filter.</p>
                  </div>
                ) : (
                  <>
                    {paginatedRequests.map((req) => (
                      <div key={req.id} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:shadow-md">
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">

                          <div className="flex items-start gap-4 flex-1">
                            <div className="h-12 w-12 rounded-full bg-[#0f766e]/10 flex items-center justify-center text-[#0f766e] flex-shrink-0">
                              <FileText size={24} />
                            </div>
                            <div className="w-full">
                              <div className="flex items-center gap-3">
                                <h3 className="font-bold text-gray-900 text-lg">{req.master?.title || 'Surat Keterangan'}</h3>
                                {!req.final && (
                                  <button
                                    onClick={() => handlePreviewSurat(req)}
                                    disabled={actionLoading === req.id}
                                    className="inline-flex items-center gap-1 text-[10px] bg-white text-gray-700 px-2 py-1 rounded hover:bg-gray-50 transition-colors border border-gray-200 shadow-sm disabled:opacity-50"
                                    title="Preview Surat"
                                  >
                                    <FileText size={12} />
                                    {actionLoading === req.id ? 'Loading...' : 'Preview Surat'}
                                  </button>
                                )}
                              </div>
                              <p className="text-xs text-gray-500 mb-3">ID Surat: {req.id} • Dibuat: {new Date(req.created_at).toLocaleString('id-ID')}</p>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm bg-gray-50 p-4 rounded-lg border border-gray-100">
                                <div>
                                  <span className="text-gray-500 block text-xs">Pemohon (NIK)</span>
                                  {profile?.role === 'operator' || profile?.role === 'admin' || profile?.role === 'administrator' ? (
                                    <a
                                      href={req.penduduk_detail?.id ? `/operator/data-penduduk/${req.penduduk_detail.id}` : '#'}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="font-semibold text-[#0f766e] hover:underline"
                                    >
                                      {req.nik}
                                    </a>
                                  ) : (
                                    <span className="font-semibold text-gray-800">{req.nik}</span>
                                  )}
                                </div>
                                <div>
                                  <span className="text-gray-500 block text-xs">Nama Lengkap</span>
                                  <span className="font-semibold text-gray-800">{req.field?.nama || '-'}</span>
                                </div>
                                <div className="md:col-span-2">
                                  <span className="text-gray-500 block text-xs mb-1">Berkas Lampiran</span>
                                  {Object.keys(req.field || {}).filter(k => k.startsWith('file_')).length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                      {Object.keys(req.field).filter(k => k.startsWith('file_')).map(k => (
                                        <a key={k} href={req.field[k]} download={k.replace('file_', '')} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] bg-white border border-gray-200 px-2 py-1 rounded text-[#0f766e] hover:bg-teal-50 hover:border-teal-200 transition-colors">
                                          <Paperclip size={12} />
                                          {k.replace('file_', '')}
                                        </a>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-xs text-gray-400 italic">Tidak ada berkas lampiran</span>
                                  )}
                                </div>
                                {req.komentar && (
                                  <div className="md:col-span-2 mt-2">
                                    <span className="text-gray-500 block text-xs mb-1">Komentar / Catatan</span>
                                    <div className="bg-orange-50 border border-orange-100 p-2 rounded text-xs text-orange-800">
                                      {req.komentar}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {req.final && req.level !== 3 && (
                                <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <span className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                    <CheckCircle size={16} className="text-green-600" /> Dokumen Final Tersedia
                                  </span>
                                  <a href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/jlke_data_surat/${req.final}`} target="_blank" rel="noreferrer" className="bg-[#0f766e] hover:bg-[#0d615a] text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors w-fit">
                                    <Download size={16} /> Unduh Surat Resmi
                                  </a>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-start lg:items-end gap-3 min-w-[200px]">
                            {/* Status Badge with manual override for Operator */}
                            {isDebugMode && (profile?.role === 'operator' || profile?.role === 'administrator') ? (
                              <div className="relative group w-full lg:w-auto">
                                <select
                                  disabled={actionLoading === req.id}
                                  value={req.level}
                                  onChange={(e) => handleAction(req.id, 'manual', parseInt(e.target.value))}
                                  className={`w-full appearance-none cursor-pointer px-4 py-2 pr-8 rounded-full text-xs font-bold font-mono outline-none border transition-colors ${getStatusColor(req.level)} border-transparent hover:border-gray-300`}
                                >
                                  {[0, 1, 2, 3, 4, 5, 6].map(lvl => (
                                    <option key={lvl} value={lvl}>{getStatusText(lvl)}</option>
                                  ))}
                                </select>
                                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-50" />
                              </div>
                            ) : (
                              <div className={`px-4 py-1.5 rounded-full text-xs font-bold ${getStatusColor(req.level)}`}>
                                {getStatusText(req.level)}
                              </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex flex-wrap lg:justify-end gap-2 mt-2 w-full">
                              {/* Operator: Buat Komentar */}
                              {isAllowedAccess('komentar', profile, req, profile?.role || '').success && (
                                <button onClick={() => handleKomentar(req.id, req.komentar)} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50">
                                  Buat Komentar
                                </button>
                              )}

                              {/* Operator/Kadus: Verifikasi Kadus */}
                              {isAllowedAccess('verifikasi_kadus', profile, req, profile?.role || '').success && (
                                <>
                                  <a href={`/layanan/surat-keterangan/edit/${req.id}`} className="flex-1 lg:flex-none text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 px-3 py-2 rounded-lg font-semibold transition-colors flex items-center justify-center gap-1">
                                    <Settings size={14} /> Edit
                                  </a>
                                  <button onClick={() => handleAction(req.id, 'verifikasi_kadus')} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-orange-500 text-white px-3 py-2 rounded-lg font-semibold hover:bg-orange-600 transition-colors disabled:opacity-50">
                                    Verifikasi Kadus
                                  </button>
                                </>
                              )}

                              {/* Operator: Proses */}
                              {isAllowedAccess('proses', profile, req, profile?.role || '').success && (
                                <button onClick={() => handleAction(req.id, 'proses')} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-blue-600 text-white px-3 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50">
                                  Proses Berkas
                                </button>
                              )}

                              {/* Warga/Operator: Batal */}
                              {isAllowedAccess('batal', profile, req, profile?.role || '').success && (
                                <button onClick={() => handleAction(req.id, 'batal')} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-red-100 text-red-700 hover:bg-red-200 px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50">
                                  Batalkan
                                </button>
                              )}

                              {/* Kepala Desa: Setujui */}
                              {isAllowedAccess('setujui', profile, req, profile?.role || '').success && profile?.role === 'kepala-desa' && (
                                <button onClick={() => handleAction(req.id, 'setujui')} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-yellow-500 text-white hover:bg-yellow-600 px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1">
                                  <Check size={14} /> Setujui
                                </button>
                              )}

                              {/* Operator: Download Final */}
                              {isAllowedAccess('upload', profile, req, profile?.role || '').success && (
                                <button onClick={() => handleDownloadFinal(req)} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-[#0f766e] text-white hover:bg-teal-700 px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1">
                                  <DownloadIcon size={14} /> Download Final
                                </button>
                              )}

                              {/* Operator: Upload Final */}
                              {isAllowedAccess('upload', profile, req, profile?.role || '').success && (
                                <button onClick={() => triggerUpload(req.id)} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-[#0f766e] text-white hover:bg-teal-700 px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1">
                                  <Upload size={14} /> Upload Final
                                </button>
                              )}

                              {/* Operator: Selesai */}
                              {isAllowedAccess('selesai', profile, req, profile?.role || '').success && (
                                <button onClick={() => handleAction(req.id, 'selesai')} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-green-600 text-white hover:bg-green-700 px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1">
                                  <CheckCircle size={14} /> Serahkan / Selesai
                                </button>
                              )}

                              {/* State: Selesai */}
                              {req.level === 6 && (
                                <div className="text-xs text-green-700 font-bold bg-green-50 px-3 py-2 rounded-lg flex items-center gap-1 border border-green-100 w-full lg:w-auto justify-center">
                                  <CheckCircle size={14} /> Dokumen Selesai
                                </div>
                              )}

                              {/* Display Final Document */}
                              {req.final && (
                                <div className="w-full lg:w-auto text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded-lg border flex items-center gap-2">
                                  <FileText size={14} className="text-gray-400" />
                                  {req.final.split('/').pop()}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between bg-white px-4 py-3 border border-gray-200 rounded-xl mt-4">
                        <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                          <div>
                            <p className="text-sm text-gray-700">
                              Menampilkan <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> hingga <span className="font-medium">{Math.min(currentPage * itemsPerPage, filteredRequests.length)}</span> dari <span className="font-medium">{filteredRequests.length}</span> data
                            </p>
                          </div>
                          <div>
                            <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                              <button
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                              >
                                <span className="sr-only">Previous</span>
                                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                              </button>
                              {[...Array(totalPages)].map((_, i) => (
                                <button
                                  key={i + 1}
                                  onClick={() => setCurrentPage(i + 1)}
                                  className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${currentPage === i + 1
                                    ? 'z-10 bg-[#0f766e] border-[#0f766e] text-white'
                                    : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                                    }`}
                                >
                                  {i + 1}
                                </button>
                              ))}

                              <button
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                              >
                                <span className="sr-only">Next</span>
                                <ChevronRight className="h-5 w-5" aria-hidden="true" />
                              </button>
                            </nav>
                          </div>
                        </div>
                        {/* Mobile Pagination */}
                        <div className="flex flex-1 justify-between sm:hidden">
                          <button
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                            className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                          >
                            Sebelumnya
                          </button>
                          <button
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                            disabled={currentPage === totalPages}
                            className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                          >
                            Selanjutnya
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Hidden File Input for Upload Final */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleUploadFile}
        accept=".pdf,.doc,.docx,image/*"
        className="hidden"
      />

      {/* Preview Modal for Template Docx */}
      {previewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-4xl h-[85vh] rounded-2xl shadow-xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
              <h2 className="text-lg font-bold text-gray-800">Preview Template Dokumen (.docx)</h2>
              <button
                onClick={() => setPreviewUrl(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={24} />
              </button>
            </div>
            <div className="flex-1 bg-gray-100 p-2 relative">
              <iframe
                src={`https://docs.google.com/gview?url=${encodeURIComponent(previewUrl)}&embedded=true`}
                className="w-full h-full rounded bg-white shadow-sm"
                title="Document Preview"
              />
            </div>
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end shrink-0">
              <a
                href={previewUrl}
                download
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 bg-[#0f766e] text-white px-5 py-2.5 rounded-lg font-bold hover:bg-[#0d645d] transition-colors"
              >
                <FileText size={18} />
                Download Original File
              </a>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function SuratKeteranganStatus() {
  return (
    <Suspense fallback={<div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-teal-600 mb-4"/> Memuat data...</div>}>
      <SuratKeteranganStatusContent />
    </Suspense>
  );
}
