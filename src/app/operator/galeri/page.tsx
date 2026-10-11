'use client';

import { useState, useEffect } from 'react';
import { getGaleriCategoriesAction, getGalleriesAction, saveGaleriCategoryAction, deleteGaleriCategoryAction, saveGalleryAction, deleteGalleryAction } from '@/actions/galeri.action';
import { Loader2, Plus, Trash2, X, Save, Edit2, Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';

export default function GalleryPage() {
  const [activeTab, setActiveTab] = useState<'galeri' | 'kategori'>('galeri');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Data states
  const [categories, setCategories] = useState<any[]>([]);
  const [galleries, setGalleries] = useState<any[]>([]);

  // Category Form State
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);

  // Gallery Form State
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
  const [galTitle, setGalTitle] = useState('');
  const [galDesc, setGalDesc] = useState('');
  const [galCatId, setGalCatId] = useState<number | ''>('');
  const [galDate, setGalDate] = useState('');
  const [galIsActive, setGalIsActive] = useState(true);
  const [galFile, setGalFile] = useState<File | null>(null);
  const [galPreview, setGalPreview] = useState<string | null>(null);
  const [editingGalId, setEditingGalId] = useState<string | null>(null);
  const [editingGalImage, setEditingGalImage] = useState<string | null>(null);

  // Filters
  const [filterTitle, setFilterTitle] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    setIsMounted(true);
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch Categories
      const catRes = await getGaleriCategoriesAction();
      if (!catRes.success) throw new Error(catRes.error);
      setCategories(catRes.data || []);

      // Fetch Galleries
      const galRes = await getGalleriesAction();
      if (!galRes.success) throw new Error(galRes.error);
      setGalleries(galRes.data || []);
    } catch (err: any) {
      alert("Gagal memuat data: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // --- Category Handlers ---
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName) return;
    setSaving(true);
    try {
      const res = await saveGaleriCategoryAction(editingCatId, catName);
      if (!res.success) throw new Error(res.error);
      setIsCatModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert("Gagal menyimpan kategori: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!window.confirm("Hapus kategori ini? Galeri di dalamnya akan menjadi (Tanpa Kategori).")) return;
    try {
      const res = await deleteGaleriCategoryAction(id);
      if (!res.success) throw new Error(res.error);
      fetchData();
    } catch (err: any) {
      alert("Gagal menghapus: " + err.message);
    }
  };

  // --- Gallery Handlers ---
  const handleSaveGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galTitle || !galDate) return alert('Judul dan Tanggal wajib diisi!');
    setSaving(true);
    try {
      let imageFormData: FormData | undefined;
      if (galFile) {
        imageFormData = new FormData();
        imageFormData.append('file', galFile);
      }

      const payload = {
        title: galTitle,
        category_id: galCatId,
        date: galDate || null,
        is_active: galIsActive,
        image: editingGalImage
      };

      if (!editingGalId && !galFile) throw new Error("Gambar wajib diupload untuk galeri baru.");
      
      const res = await saveGalleryAction(editingGalId, payload, imageFormData);
      if (!res.success) throw new Error(res.error);
      
      setIsGalleryModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteGallery = async (id: string) => {
    if (!window.confirm("Hapus foto/galeri ini?")) return;
    try {
      const res = await deleteGalleryAction(id);
      if (!res.success) throw new Error(res.error);
      fetchData();
    } catch (err: any) {
      alert("Gagal menghapus: " + err.message);
    }
  };

  if (!isMounted) return null;

  const filteredGalleries = galleries.filter(g => {
    const matchTitle = !filterTitle || g.title.toLowerCase().includes(filterTitle.toLowerCase());
    const matchCategory = filterCategory === 'all' || String(g.category_id) === filterCategory;
    const matchStatus = filterStatus === 'all' || (filterStatus === 'active' ? g.is_active : !g.is_active);
    return matchTitle && matchCategory && matchStatus;
  });

  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-8">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-3xl font-bold text-white">Kelola Galeri</h1>
          <p className="text-white/80 mt-2">Manajemen Foto dan Dokumentasi Kegiatan</p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-6 mt-6">
        <div className="flex gap-4 border-b border-gray-200 mb-6">
          <button
            onClick={() => setActiveTab('galeri')}
            className={`pb-3 px-4 font-semibold ${activeTab === 'galeri' ? 'border-b-2 border-[#0f766e] text-[#0f766e]' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Daftar Galeri
          </button>
          <button
            onClick={() => setActiveTab('kategori')}
            className={`pb-3 px-4 font-semibold ${activeTab === 'kategori' ? 'border-b-2 border-[#0f766e] text-[#0f766e]' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Kategori Galeri
          </button>
        </div>

        {/* TAB: KATEGORI */}
        {activeTab === 'kategori' && (
          <div>
            <div className="flex justify-end mb-4">
              <button
                onClick={() => { setCatName(''); setEditingCatId(null); setIsCatModalOpen(true); }}
                className="flex items-center gap-2 bg-[#0f766e] hover:bg-[#0d6961] text-white px-4 py-2 rounded-lg"
              >
                <Plus size={18} /> Tambah Kategori
              </button>
            </div>
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="animate-spin text-gray-400" size={32} /></div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left text-sm text-gray-600">
                  <thead className="bg-gray-50 text-gray-900 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 font-semibold">ID</th>
                      <th className="px-6 py-4 font-semibold">Kategori</th>
                      <th className="px-6 py-4 font-semibold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {categories.map((c) => (
                      <tr key={c.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">{c.id}</td>
                        <td className="px-6 py-4 font-medium text-gray-900">{c.kategori}</td>
                        <td className="px-6 py-4 text-right">
                          <button onClick={() => { setCatName(c.kategori); setEditingCatId(c.id); setIsCatModalOpen(true); }} className="text-blue-600 hover:text-blue-800 mr-4">Edit</button>
                          <button onClick={() => handleDeleteCategory(c.id)} className="text-red-600 hover:text-red-800">Hapus</button>
                        </td>
                      </tr>
                    ))}
                    {categories.length === 0 && (
                      <tr><td colSpan={3} className="text-center py-8 text-gray-500">Tidak ada kategori.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB: GALERI */}
        {activeTab === 'galeri' && (
          <div>
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
              <div className="flex flex-col sm:flex-row flex-1 gap-3 w-full lg:w-auto">
                <input 
                  type="text" 
                  placeholder="Cari judul galeri..." 
                  className="px-4 py-2 border rounded-lg flex-1 min-w-0 text-sm focus:ring-2 focus:ring-[#0f766e] focus:border-transparent outline-none"
                  value={filterTitle}
                  onChange={(e) => setFilterTitle(e.target.value)}
                />
                <select 
                  className="px-4 py-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-[#0f766e] focus:border-transparent outline-none"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="all">Semua Kategori</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.kategori}</option>
                  ))}
                </select>
                <select 
                  className="px-4 py-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-[#0f766e] focus:border-transparent outline-none"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">Semua Status</option>
                  <option value="active">Aktif</option>
                  <option value="inactive">Non-Aktif</option>
                </select>
              </div>
              <button
                onClick={() => {
                  setGalTitle(''); setGalDesc(''); setGalCatId(''); setGalDate(''); setGalIsActive(true); setGalFile(null); setGalPreview(null); setEditingGalId(null); setEditingGalImage(null); setIsGalleryModalOpen(true);
                }}
                className="flex items-center gap-2 bg-[#0f766e] hover:bg-[#0d6961] text-white px-5 py-2.5 rounded-lg shrink-0 w-full sm:w-auto justify-center font-medium transition-colors"
              >
                <Plus size={18} /> Tambah Foto
              </button>
            </div>
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="animate-spin text-gray-400" size={32} /></div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredGalleries.map((g) => (
                  <div key={g.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden group">
                    <div className="aspect-[4/3] relative bg-gray-100">
                      {g.image ? (
                        <Image src={g.image} alt={g.title} fill className="object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400"><ImageIcon size={48} /></div>
                      )}
                      {!g.is_active && (
                        <div className="absolute top-2 left-2 bg-red-600/90 text-white text-xs font-bold px-2 py-1 rounded-full">
                          Disembunyikan
                        </div>
                      )}
                    </div>
                    <div className="p-5">
                      <h3 className="font-bold text-gray-900 truncate" title={g.title}>{g.title}</h3>
                      <p className="text-sm text-[#0f766e] font-medium mt-1">{g.jlke_galleries_categories?.kategori || 'Tanpa Kategori'}</p>
                      <p className="text-xs text-gray-500 mt-2">Tanggal: {g.tgl_keg}</p>
                      <div className="mt-4 pt-4 border-t border-gray-100 flex gap-2">
                        <button
                          onClick={() => {
                            setGalTitle(g.title); setGalDesc(g.description || ''); setGalCatId(g.category_id || ''); setGalDate(g.tgl_keg); setGalIsActive(g.is_active); setGalFile(null); setGalPreview(g.image); setEditingGalId(g.id); setEditingGalImage(g.image); setIsGalleryModalOpen(true);
                          }}
                          className="flex-1 bg-blue-50 text-blue-600 py-1.5 rounded-lg text-sm font-semibold hover:bg-blue-100 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteGallery(g.id)}
                          className="flex-1 bg-red-50 text-red-600 py-1.5 rounded-lg text-sm font-semibold hover:bg-red-100 transition-colors"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {filteredGalleries.length === 0 && galleries.length > 0 && (
                  <div className="col-span-full py-12 text-center text-gray-500 bg-white border border-dashed rounded-xl">
                    Tidak ada galeri yang sesuai kriteria pencarian.
                  </div>
                )}
                {galleries.length === 0 && (
                  <div className="col-span-full py-12 text-center text-gray-500">
                    <ImageIcon size={48} className="mx-auto mb-4 opacity-20" />
                    Belum ada galeri.
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL KATEGORI */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">{editingCatId ? 'Edit Kategori' : 'Tambah Kategori'}</h2>
              <button onClick={() => setIsCatModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="p-6">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Kategori</label>
                <input required type="text" value={catName} onChange={(e) => setCatName(e.target.value)} className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e]" placeholder="Contoh: Infrastruktur" />
              </div>
              <button disabled={saving} type="submit" className="w-full bg-[#0f766e] hover:bg-[#0d6961] text-white py-2 rounded-lg font-semibold flex justify-center items-center gap-2">
                {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />} Simpan
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL GALERI */}
      {isGalleryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-xl">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
              <h2 className="text-xl font-bold text-gray-900">{editingGalId ? 'Edit Galeri' : 'Tambah Galeri'}</h2>
              <button onClick={() => setIsGalleryModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSaveGallery} className="p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Judul / Kegiatan</label>
                  <input required type="text" value={galTitle} onChange={(e) => setGalTitle(e.target.value)} className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                  <select value={galCatId} onChange={(e) => setGalCatId(Number(e.target.value) || '')} className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e]">
                    <option value="">-- Tanpa Kategori --</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.kategori}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Kegiatan</label>
                  <input required type="date" value={galDate} onChange={(e) => setGalDate(e.target.value)} className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tampilkan ke Publik?</label>
                  <select value={galIsActive ? '1' : '0'} onChange={(e) => setGalIsActive(e.target.value === '1')} className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e]">
                    <option value="1">Ya, Tampilkan</option>
                    <option value="0">Tidak, Sembunyikan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi (Opsional)</label>
                <textarea rows={3} value={galDesc} onChange={(e) => setGalDesc(e.target.value)} className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e]"></textarea>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Foto {editingGalId && '(Opsional, jika ingin mengubah)'}</label>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setGalFile(f);
                      setGalPreview(URL.createObjectURL(f));
                    }
                  }} 
                  className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#0f766e]/10 file:text-[#0f766e] hover:file:bg-[#0f766e]/20" 
                />
                {galPreview && (
                  <div className="mt-4 relative aspect-video w-full max-w-sm rounded-lg overflow-hidden border border-gray-200">
                    <img src={galPreview} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button type="button" onClick={() => setIsGalleryModalOpen(false)} className="px-5 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-semibold">Batal</button>
                <button disabled={saving} type="submit" className="bg-[#0f766e] hover:bg-[#0d6961] text-white px-5 py-2 rounded-lg font-semibold flex justify-center items-center gap-2">
                  {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />} Simpan Galeri
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </main>
  );
}
