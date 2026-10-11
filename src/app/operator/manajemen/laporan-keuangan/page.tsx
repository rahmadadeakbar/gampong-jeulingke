'use client';
import { getUserAction } from '@/actions/auth.action';

import { useState, useEffect } from 'react';
import { Trash2, Plus, FileText, UploadCloud, X, ArrowLeft, DollarSign, Edit2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { getAllLaporanKeuanganAction, saveLaporanKeuanganAction, deleteLaporanKeuanganAction } from '@/actions/keuangan.action';

export default function LaporanKeuanganPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  
  // Form State
  const [title, setTitle] = useState('');
  const [seri, setSeri] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const router = useRouter();

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: pData, success, error } = await getAllLaporanKeuanganAction();
      if (!success) throw new Error(error);
      setData(pData || []);
    } catch (error: any) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !seri) {
      alert("Harap lengkapi judul dan seri");
      return;
    }
    if (!editId && !file) {
      alert("Harap pilih file dokumen");
      return;
    }
    
    setUploading(true);
    try {
      const { user, error: authError } = await getUserAction();
      if (authError || !user) throw new Error("Silakan login kembali");

      let fileFormData: FormData | undefined;
      
      if (file) {
        fileFormData = new FormData();
        fileFormData.append('file', file);
      }

      const payload: any = {
        title,
        seri,
        description,
      };

      if (editId) {
        payload.id = editId;
      }

      const { success, error } = await saveLaporanKeuanganAction(payload, fileFormData);

      if (!success) throw new Error(error || "Gagal menyimpan data laporan");

      closeModal();
      fetchData();
      
    } catch (error: any) {
      alert(error.message);
    } finally {
      setUploading(false);
    }
  };

  const openEditModal = (item: any) => {
    setEditId(item.id);
    setTitle(item.title);
    setSeri(item.seri);
    setDescription(item.description || '');
    setFile(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditId(null);
    setTitle('');
    setSeri('');
    setDescription('');
    setFile(null);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Yakin ingin menghapus laporan ini?")) return;

    try {
      const { user, error: authError } = await getUserAction();
      if (authError || !user) throw new Error("Silakan login kembali");

      const { success, error } = await deleteLaporanKeuanganAction(id);

      if (!success) throw new Error(error || "Gagal menghapus data");

      fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0f766e] to-[#084d48] px-6 py-10 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                <DollarSign size={28} className="text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold font-sans">Laporan Keuangan</h1>
                <p className="text-white/80 text-sm">Manajemen dokumen pelaporan keuangan gampong</p>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-3">
              <button 
                onClick={() => {
                  closeModal();
                  setShowModal(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-white text-[#0f766e] px-5 py-2.5 text-sm font-bold shadow-md hover:bg-gray-100 transition-all"
              >
                <Plus size={18} /> Tambah Data
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="mx-auto max-w-7xl px-6 py-8 sm:px-8 lg:px-12">

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">Memuat data...</div>
        ) : (
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 text-gray-700 uppercase">
              <tr>
                <th className="px-6 py-4 font-semibold">Tahun/Seri</th>
                <th className="px-6 py-4 font-semibold">Judul Laporan</th>
                <th className="px-6 py-4 font-semibold">Deskripsi</th>
                <th className="px-6 py-4 font-semibold text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-bold">{item.seri}</td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-900">{item.title}</div>
                    <a href={item.file} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-1">
                      <FileText size={14} /> Lihat File
                    </a>
                  </td>
                  <td className="px-6 py-4">{item.description}</td>
                  <td className="px-6 py-4 text-center space-x-2 whitespace-nowrap">
                    <button 
                      onClick={() => openEditModal(item)}
                      className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors inline-block"
                      title="Edit"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(item.id)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors inline-block"
                      title="Hapus"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                    Belum ada data laporan keuangan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal Add */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-y-auto max-h-[90vh] shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">{editId ? 'Edit Laporan' : 'Upload Laporan Baru'}</h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpload} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tahun / Seri</label>
                <input 
                  type="text" 
                  value={seri}
                  onChange={(e) => setSeri(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-[#0f766e] focus:border-transparent outline-none"
                  placeholder="Contoh: 2026 atau Tahap I"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Judul Laporan</label>
                <input 
                  type="text" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-[#0f766e] focus:border-transparent outline-none"
                  placeholder="Realisasi APBG Tahun 2026"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi Singkat</label>
                <textarea 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-[#0f766e] focus:border-transparent outline-none h-24 resize-none"
                  placeholder="Opsional..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  File Dokumen (PDF/JPG) {editId && <span className="text-gray-400 font-normal text-xs">(Opsional jika tidak diubah)</span>}
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition-colors cursor-pointer relative">
                  <input 
                    type="file" 
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    accept=".pdf,.jpg,.jpeg,.png"
                    {...(!editId && { required: true })}
                  />
                  <div className="flex flex-col items-center justify-center text-gray-500 gap-2 pointer-events-none">
                    <UploadCloud size={24} />
                    <span className="text-sm font-medium">
                      {file ? file.name : "Klik atau seret file ke sini"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={closeModal}
                  className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  disabled={uploading}
                  className="flex-1 px-4 py-2 bg-[#0f766e] text-white rounded-lg font-medium hover:bg-[#084d48] transition-colors disabled:opacity-50"
                >
                  {uploading ? 'Menyimpan...' : (editId ? 'Perbarui Laporan' : 'Simpan Laporan')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </main>
  );
}
