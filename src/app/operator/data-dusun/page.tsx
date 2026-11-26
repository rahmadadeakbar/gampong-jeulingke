'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft,
  Map,
  Plus,
  Edit2,
  Trash2,
  Search,
  CheckCircle,
  XCircle,
  Loader2,
  MapPin
} from 'lucide-react';
import { getAllDusunAction, saveDusunAction, deleteDusunAction } from '@/actions/dusun.action';
import { getPendudukByNikAction } from '@/actions/penduduk.action';

export default function DataDusunPage() {
  const [dusuns, setDusuns] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form States
  const [editId, setEditId] = useState<string | null>(null);
  const [namaDusun, setNamaDusun] = useState('');
  
  // NIK Search (Kadus)
  const [searchNik, setSearchNik] = useState('');
  const [isSearchingNik, setIsSearchingNik] = useState(false);
  const [kadusData, setKadusData] = useState<any>(null);
  const [nikError, setNikError] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchDusuns();
  }, []);

  const fetchDusuns = async () => {
    setIsLoading(true);
    try {
      const { data, success, error } = await getAllDusunAction();
      if (!success) throw new Error(error);
      setDusuns(data || []);
    } catch (error) {
      console.error('Error fetching dusun:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchNik = async () => {
    if (!searchNik || searchNik.length < 16) {
      setNikError('Masukkan NIK valid (16 digit)');
      return;
    }
    
    setIsSearchingNik(true);
    setNikError('');
    try {
      const { data, success } = await getPendudukByNikAction(searchNik);
        
      if (!success || !data) {
        setNikError('Data NIK tidak ditemukan.');
        setKadusData(null);
      } else {
        setKadusData(data);
      }
    } catch (err) {
      setNikError('Terjadi kesalahan saat mencari NIK.');
    } finally {
      setIsSearchingNik(false);
    }
  };

  const openModal = (dusun: any = null) => {
    if (dusun) {
      setEditId(dusun.id);
      setNamaDusun(dusun.nama);
      if (dusun.kadus_rel) {
        setKadusData(dusun.kadus_rel);
        setSearchNik(dusun.kadus_rel.nik);
      } else {
        setKadusData(null);
        setSearchNik('');
      }
    } else {
      setEditId(null);
      setNamaDusun('');
      setKadusData(null);
      setSearchNik('');
      setNikError('');
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaDusun.trim()) return;
    
    setIsSubmitting(true);
    try {
      const payload: any = {
        nama: namaDusun,
        kadus: kadusData?.id || null
      };

      if (editId) {
        payload.id = editId;
      }

      const { success, error } = await saveDusunAction(payload);
      if (!success) throw new Error(error);
      
      setIsModalOpen(false);
      fetchDusuns();
    } catch (error: any) {
      alert(`Gagal menyimpan: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus Dusun ini?')) return;
    try {
      const { success, error } = await deleteDusunAction(id);
      if (!success) throw new Error(error);
      fetchDusuns();
    } catch (error: any) {
      alert(`Gagal menghapus: ${error.message}`);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0f766e] to-[#084d48] px-6 py-10 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                <Map size={28} className="text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold font-sans">Data Dusun</h1>
                <p className="text-white/80 text-sm">Manajemen kewilayahan dusun dan pimpinan Kepala Dusun</p>
              </div>
            </div>
            
            <button 
              onClick={() => openModal()}
              className="inline-flex items-center gap-2 rounded-lg bg-white text-[#0f766e] px-5 py-2.5 text-sm font-bold shadow-md hover:bg-gray-100 transition-all"
            >
              <Plus size={18} /> Tambah Dusun
            </button>
          </div>
        </div>
      </header>

      <section className="px-6 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          {isLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="animate-spin text-[#0f766e]" size={32} />
            </div>
          ) : dusuns.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
              <MapPin size={48} className="mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-bold text-gray-900">Belum Ada Data Dusun</h3>
              <p className="text-gray-500 mt-2">Silakan klik tombol "Tambah Dusun" untuk merekam wilayah.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-600 font-medium">
                    <tr>
                      <th className="px-6 py-4">Nama Dusun</th>
                      <th className="px-6 py-4">Kepala Dusun (Kadus)</th>
                      <th className="px-6 py-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {dusuns.map((dusun) => (
                      <tr key={dusun.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 font-bold text-gray-900">{dusun.nama}</td>
                        <td className="px-6 py-4">
                          {dusun.kadus_rel ? (
                            <div>
                              <div className="font-semibold text-gray-800">{dusun.kadus_rel.nama}</div>
                              <div className="text-xs text-gray-500">
                                NIK: <a href={`/operator/data-penduduk/${dusun.kadus_rel.id}`} target="_blank" rel="noreferrer" className="text-[#0f766e] hover:underline font-semibold">{dusun.kadus_rel.nik}</a>
                              </div>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-yellow-100 text-yellow-800">
                              Belum Ditugaskan
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button onClick={() => openModal(dusun)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                              <Edit2 size={16} />
                            </button>
                            <button onClick={() => handleDelete(dusun.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Modal Tambah/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-lg text-gray-900">
                {editId ? 'Edit Data Dusun' : 'Tambah Dusun Baru'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <XCircle size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Nama Dusun <span className="text-red-500">*</span></label>
                <input 
                  required
                  type="text"
                  value={namaDusun}
                  onChange={(e) => setNamaDusun(e.target.value)}
                  placeholder="Contoh: Dusun Timur"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e] focus:outline-none transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Pilih Kepala Dusun (Opsional)</label>
                
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                      <input
                        type="text"
                        maxLength={16}
                        value={searchNik}
                        onChange={(e) => setSearchNik(e.target.value.replace(/\D/g, ''))}
                        placeholder="Masukkan NIK Penduduk..."
                        className="w-full rounded-lg border border-gray-300 pl-10.5 pr-4 py-2.5 text-sm focus:border-[#0f766e] focus:outline-none transition-all"
                        readOnly={!!kadusData}
                      />
                    </div>
                    {!kadusData ? (
                      <button
                        type="button"
                        onClick={handleSearchNik}
                        disabled={isSearchingNik || searchNik.length < 16}
                        className="bg-[#0f766e] text-white px-4 py-2.5 rounded-lg text-sm font-bold hover:bg-[#0d645d] disabled:opacity-50 whitespace-nowrap"
                      >
                        {isSearchingNik ? 'Mencari...' : 'Cari'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setKadusData(null);
                          setSearchNik('');
                        }}
                        className="bg-red-50 text-red-600 px-4 py-2.5 rounded-lg text-sm font-bold hover:bg-red-100 whitespace-nowrap border border-red-200"
                      >
                        Batal
                      </button>
                    )}
                  </div>
                  
                  {nikError && <p className="text-red-500 text-xs mt-2 font-medium">{nikError}</p>}
                  
                  {kadusData && (
                    <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-green-900">{kadusData.nama}</div>
                        <div className="text-xs text-green-700">NIK: {kadusData.nik}</div>
                      </div>
                      <CheckCircle className="text-green-600" size={20} />
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-lg text-gray-600 font-bold hover:bg-gray-100 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-lg bg-[#0f766e] text-white font-bold hover:bg-[#0d645d] transition-colors shadow-md disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                  Simpan Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
