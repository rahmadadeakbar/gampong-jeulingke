'use client';

import { useState, useEffect } from 'react';
import { 
  getAsetCategoriesAction, 
  getAssetsAction, 
  saveAsetCategoryAction, 
  deleteAsetCategoryAction, 
  saveAssetAction, 
  deleteAssetAction 
} from '@/actions/aset.action';
import { 
  Loader2, 
  Plus, 
  Trash2, 
  X, 
  Save, 
  Edit3, 
  Image as ImageIcon, 
  Search, 
  Filter, 
  Calendar, 
  Building2, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles,
  Layers,
  FolderPlus,
  RefreshCw
} from 'lucide-react';
import Image from 'next/image';

export default function AsetPage() {
  const [activeTab, setActiveTab] = useState<'aset' | 'kategori'>('aset');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Data states
  const [categories, setCategories] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);

  // Category Form State
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);

  // Asset Form State
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [assetTitle, setAssetTitle] = useState('');
  const [assetCatId, setAssetCatId] = useState<number | ''>('');
  const [assetDate, setAssetDate] = useState('');
  const [assetIsActive, setAssetIsActive] = useState(true);
  const [assetQuality, setAssetQuality] = useState(100);
  const [assetFile, setAssetFile] = useState<File | null>(null);
  const [assetPreview, setAssetPreview] = useState<string | null>(null);
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [editingAssetImage, setEditingAssetImage] = useState<string | null>(null);

  // Filters
  const [filterTitle, setFilterTitle] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCondition, setFilterCondition] = useState<string>('all');

  useEffect(() => {
    setIsMounted(true);
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const catRes = await getAsetCategoriesAction();
      if (!catRes.success) throw new Error(catRes.error);
      setCategories(catRes.data || []);

      const assetRes = await getAssetsAction();
      if (!assetRes.success) throw new Error(assetRes.error);
      setAssets(assetRes.data || []);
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
      const res = await saveAsetCategoryAction(editingCatId, catName);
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
    if (!window.confirm("Hapus kategori ini? Semua aset di dalamnya akan kehilangan kategori (NULL).")) return;
    try {
      const res = await deleteAsetCategoryAction(id);
      if (!res.success) throw new Error(res.error);
      fetchData();
    } catch (err: any) {
      alert("Gagal menghapus: " + err.message);
    }
  };

  // --- Asset Handlers ---
  const handleSaveAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetTitle || assetCatId === '') return alert('Judul dan Kategori wajib diisi!');
    setSaving(true);
    try {
      let imageFormData: FormData | undefined;
      if (assetFile) {
        imageFormData = new FormData();
        imageFormData.append('file', assetFile);
      }

      const payload = {
        title: assetTitle,
        category_id: assetCatId,
        digunakan: assetDate || null,
        is_active: assetIsActive,
        quality: assetQuality,
        image: editingAssetImage
      };

      if (!editingAssetId && !assetFile) throw new Error("Gambar wajib diupload untuk aset baru.");
      
      const res = await saveAssetAction(editingAssetId, payload, imageFormData);
      if (!res.success) throw new Error(res.error);
      
      setIsAssetModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAsset = async (id: string) => {
    if (!window.confirm("Hapus aset ini secara permanen?")) return;
    try {
      const res = await deleteAssetAction(id);
      if (!res.success) throw new Error(res.error);
      fetchData();
    } catch (err: any) {
      alert("Gagal menghapus: " + err.message);
    }
  };

  if (!isMounted) return null;

  // Filter logic
  const filteredAssets = assets.filter(a => {
    const matchTitle = !filterTitle || a.title?.toLowerCase().includes(filterTitle.toLowerCase());
    const matchCategory = filterCategory === 'all' || String(a.category_id) === filterCategory;
    const matchStatus = filterStatus === 'all' || (filterStatus === 'active' ? a.is_active : !a.is_active);
    
    let matchCondition = true;
    if (filterCondition === 'excellent') matchCondition = (a.quality || 0) >= 90;
    else if (filterCondition === 'good') matchCondition = (a.quality || 0) >= 70 && (a.quality || 0) < 90;
    else if (filterCondition === 'poor') matchCondition = (a.quality || 0) < 70;

    return matchTitle && matchCategory && matchStatus && matchCondition;
  });

  // Calculate statistics
  const totalAssetsCount = assets.length;
  const activeAssetsCount = assets.filter(a => a.is_active).length;
  const highQualityCount = assets.filter(a => (a.quality || 0) >= 90).length;
  const categoriesCount = categories.length;

  return (
    <main className="min-h-screen bg-slate-50/70 pb-16">
      
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE HEADER BANNER WITH STAT METRICS                              */}
      {/* ========================================================================= */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-800 to-teal-900 text-white shadow-md border-b border-teal-700/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
            
            {/* Title & Description */}
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-semibold uppercase tracking-wider mb-2">
                <Building2 size={13} />
                <span>Kelembagaan &bull; Inventaris Aset</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
                Kelola Data Aset Desa
              </h1>
              <p className="text-sm text-emerald-100/80 mt-1 max-w-2xl leading-relaxed">
                Manajemen inventaris sarana prasarana, fasilitas umum, dan kendaraan dinas Pemerintah Gampong Jeulingke.
              </p>
            </div>

            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15 text-center min-w-[100px]">
                <div className="text-xs text-emerald-200 font-medium">Total Aset</div>
                <div className="text-xl sm:text-2xl font-black text-white mt-0.5">{totalAssetsCount}</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15 text-center min-w-[100px]">
                <div className="text-xs text-emerald-200 font-medium">Aset Aktif</div>
                <div className="text-xl sm:text-2xl font-black text-emerald-300 mt-0.5">{activeAssetsCount}</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15 text-center min-w-[100px]">
                <div className="text-xs text-emerald-200 font-medium">Kondisi Prima</div>
                <div className="text-xl sm:text-2xl font-black text-amber-300 mt-0.5">{highQualityCount}</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15 text-center min-w-[100px]">
                <div className="text-xs text-emerald-200 font-medium">Kategori</div>
                <div className="text-xl sm:text-2xl font-black text-white mt-0.5">{categoriesCount}</div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. MAIN BODY CONTENT                                                      */}
      {/* ========================================================================= */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-6">
        
        {/* Segmented Controls (Modern Tabs) */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-2 border-b border-slate-200">
          <div className="inline-flex p-1 bg-slate-200/80 rounded-xl border border-slate-300 shadow-inner">
            <button
              onClick={() => setActiveTab('aset')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'aset'
                  ? 'bg-white text-teal-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers size={16} className={activeTab === 'aset' ? 'text-teal-700' : 'text-slate-400'} />
              <span>Daftar Aset</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                activeTab === 'aset' ? 'bg-teal-100 text-teal-800' : 'bg-slate-300 text-slate-700'
              }`}>
                {totalAssetsCount}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('kategori')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'kategori'
                  ? 'bg-white text-teal-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderPlus size={16} className={activeTab === 'kategori' ? 'text-teal-700' : 'text-slate-400'} />
              <span>Kategori Aset</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                activeTab === 'kategori' ? 'bg-teal-100 text-teal-800' : 'bg-slate-300 text-slate-700'
              }`}>
                {categoriesCount}
              </span>
            </button>
          </div>

          {/* Quick Add Button */}
          {activeTab === 'aset' ? (
            <button
              onClick={() => {
                setAssetTitle('');
                setAssetCatId('');
                setAssetDate('');
                setAssetIsActive(true);
                setAssetQuality(100);
                setAssetFile(null);
                setAssetPreview(null);
                setEditingAssetId(null);
                setEditingAssetImage(null);
                setIsAssetModalOpen(true);
              }}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all cursor-pointer transform hover:-translate-y-0.5"
            >
              <Plus size={18} />
              <span>Tambah Aset Baru</span>
            </button>
          ) : (
            <button
              onClick={() => {
                setCatName('');
                setEditingCatId(null);
                setIsCatModalOpen(true);
              }}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all cursor-pointer transform hover:-translate-y-0.5"
            >
              <Plus size={18} />
              <span>Tambah Kategori Baru</span>
            </button>
          )}
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: DAFTAR ASET                                                        */}
        {/* ========================================================================= */}
        {activeTab === 'aset' && (
          <div className="space-y-6">
            
            {/* Filter Toolbar */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3">
              
              {/* Search Field */}
              <div className="relative flex-1 w-full">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Cari nama atau judul aset desa..." 
                  className="w-full pl-10.5 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-teal-600 focus:border-transparent outline-none transition-all"
                  value={filterTitle}
                  onChange={(e) => setFilterTitle(e.target.value)}
                />
                {filterTitle && (
                  <button 
                    onClick={() => setFilterTitle('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Dropdown Filters */}
              <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                {/* Category Filter */}
                <div className="relative flex-1 sm:flex-initial">
                  <select 
                    className="w-full sm:w-auto pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-700 focus:ring-2 focus:ring-teal-600 outline-none cursor-pointer"
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                  >
                    <option value="all">Semua Kategori</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.kategori}</option>
                    ))}
                  </select>
                </div>

                {/* Status Filter */}
                <div className="relative flex-1 sm:flex-initial">
                  <select 
                    className="w-full sm:w-auto pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-700 focus:ring-2 focus:ring-teal-600 outline-none cursor-pointer"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="all">Semua Status</option>
                    <option value="active">Aktif Beroperasi</option>
                    <option value="inactive">Non-Aktif / Rusak</option>
                  </select>
                </div>

                {/* Condition Filter */}
                <div className="relative flex-1 sm:flex-initial">
                  <select 
                    className="w-full sm:w-auto pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-700 focus:ring-2 focus:ring-teal-600 outline-none cursor-pointer"
                    value={filterCondition}
                    onChange={(e) => setFilterCondition(e.target.value)}
                  >
                    <option value="all">Semua Kondisi</option>
                    <option value="excellent">Sangat Baik (≥90%)</option>
                    <option value="good">Baik (70–89%)</option>
                    <option value="poor">Perlu Perbaikan (&lt;70%)</option>
                  </select>
                </div>

                {/* Reset Filter Button */}
                {(filterTitle || filterCategory !== 'all' || filterStatus !== 'all' || filterCondition !== 'all') && (
                  <button
                    onClick={() => {
                      setFilterTitle('');
                      setFilterCategory('all');
                      setFilterStatus('all');
                      setFilterCondition('all');
                    }}
                    title="Reset Filter"
                    className="p-2 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    <RefreshCw size={15} />
                  </button>
                )}
              </div>

            </div>

            {/* Asset Cards Grid */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-200">
                <Loader2 className="animate-spin text-teal-600 mb-2" size={36} />
                <p className="text-xs text-slate-500 font-medium">Memuat data inventaris aset...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredAssets.map((a) => {
                  const quality = Number(a.quality) || 100;
                  const isExcellent = quality >= 90;
                  const isGood = quality >= 70 && quality < 90;

                  return (
                    <div 
                      key={a.id} 
                      className="bg-white rounded-2xl shadow-sm hover:shadow-xl border border-slate-200/90 overflow-hidden flex flex-col group transition-all duration-300 hover:-translate-y-1"
                    >
                      {/* Image Header with Scrim and Badges */}
                      <div className="aspect-[16/10] relative bg-slate-100 overflow-hidden">
                        {a.image ? (
                          <img 
                            src={a.image} 
                            alt={a.title || 'Aset'} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-100">
                            <ImageIcon size={44} className="opacity-40 mb-1" />
                            <span className="text-xs font-medium">Tidak ada foto</span>
                          </div>
                        )}

                        {/* Top Gradient Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none" />

                        {/* Status Badge (Top-Left) */}
                        <div className="absolute top-3 left-3 z-10">
                          {a.is_active ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-600/95 text-white shadow-md backdrop-blur-sm">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-200 animate-pulse"></span>
                              Aktif
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-600/95 text-white shadow-md backdrop-blur-sm">
                              <AlertCircle size={12} />
                              Non-Aktif
                            </span>
                          )}
                        </div>

                        {/* Quality Condition Badge (Top-Right) */}
                        <div className="absolute top-3 right-3 z-10">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black shadow-md backdrop-blur-sm text-white ${
                            isExcellent ? 'bg-emerald-600/90' : isGood ? 'bg-teal-600/90' : 'bg-amber-600/90'
                          }`}>
                            <Sparkles size={12} />
                            {quality}% Kondisi
                          </span>
                        </div>

                        {/* Category Tag on bottom of image */}
                        <div className="absolute bottom-3 left-3 z-10">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/90 text-teal-900 backdrop-blur-sm shadow-sm">
                            {a.jlke_assets_categories?.kategori || 'Tanpa Kategori'}
                          </span>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="font-extrabold text-slate-900 text-base sm:text-lg leading-snug line-clamp-2 group-hover:text-teal-700 transition-colors" title={a.title}>
                            {a.title}
                          </h3>

                          {/* Metadata Date */}
                          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 font-medium">
                            <Calendar size={14} className="text-teal-600 flex-shrink-0" />
                            <span>Mulai Digunakan: <strong className="text-slate-700">{a.digunakan || 'Belum Dicatat'}</strong></span>
                          </div>
                        </div>

                        {/* Card Actions (Footer) */}
                        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2.5">
                          <button
                            onClick={() => {
                              setAssetTitle(a.title || '');
                              setAssetCatId(a.category_id || '');
                              setAssetDate(a.digunakan || '');
                              setAssetIsActive(a.is_active);
                              setAssetQuality(a.quality || 100);
                              setAssetFile(null);
                              setAssetPreview(a.image);
                              setEditingAssetId(a.id);
                              setEditingAssetImage(a.image);
                              setIsAssetModalOpen(true);
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 font-bold text-xs sm:text-sm border border-slate-200 transition-all cursor-pointer"
                          >
                            <Edit3 size={15} />
                            <span>Edit Aset</span>
                          </button>

                          <button
                            onClick={() => handleDeleteAsset(a.id)}
                            className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs sm:text-sm border border-rose-200 transition-all cursor-pointer"
                            title="Hapus aset"
                          >
                            <Trash2 size={15} />
                            <span>Hapus</span>
                          </button>
                        </div>

                      </div>
                    </div>
                  );
                })}

                {/* Empty Search Results */}
                {filteredAssets.length === 0 && assets.length > 0 && (
                  <div className="col-span-full py-16 text-center bg-white border-2 border-dashed border-slate-200 rounded-2xl">
                    <Filter size={36} className="mx-auto text-slate-300 mb-2" />
                    <h4 className="font-bold text-slate-800 text-base">Tidak ada aset yang sesuai kriteria</h4>
                    <p className="text-xs text-slate-500 mt-1">Coba ubah kata kunci pencarian atau sesuaikan filter kategori dan status.</p>
                  </div>
                )}

                {/* No Data Registered */}
                {assets.length === 0 && (
                  <div className="col-span-full py-16 text-center bg-white border border-slate-200 rounded-2xl">
                    <Building2 size={48} className="mx-auto text-slate-300 mb-3" />
                    <h4 className="font-bold text-slate-800 text-lg">Belum ada inventaris aset terdaftar</h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">Klik tombol &ldquo;Tambah Aset Baru&rdquo; di atas untuk mulai mencatat sarana prasarana dan fasilitas desa.</p>
                  </div>
                )}
              </div>
            )}

          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: KATEGORI ASET                                                      */}
        {/* ========================================================================= */}
        {activeTab === 'kategori' && (
          <div className="space-y-6">
            {loading ? (
              <div className="flex justify-center py-16 bg-white rounded-2xl border border-slate-200">
                <Loader2 className="animate-spin text-teal-600" size={32} />
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
                    <FolderPlus size={18} className="text-teal-700" />
                    Daftar Kategori Inventaris Aset
                  </h3>
                  <span className="text-xs font-semibold text-slate-500">
                    Total {categories.length} Kategori
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-100 text-slate-700 text-xs uppercase font-extrabold border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-3.5 w-20 text-center">ID</th>
                        <th className="px-6 py-3.5">Nama Kategori</th>
                        <th className="px-6 py-3.5">Jumlah Aset Terdaftar</th>
                        <th className="px-6 py-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {categories.map((c) => {
                        const count = assets.filter(a => a.category_id === c.id).length;
                        return (
                          <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-6 py-4 font-mono font-bold text-slate-500 text-center">{c.id}</td>
                            <td className="px-6 py-4 font-bold text-slate-900 text-sm">
                              {c.kategori}
                            </td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200">
                                <CheckCircle2 size={13} className="text-teal-600" />
                                {count} Aset
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right space-x-2">
                              <button 
                                onClick={() => { 
                                  setCatName(c.kategori); 
                                  setEditingCatId(c.id); 
                                  setIsCatModalOpen(true); 
                                }} 
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <Edit3 size={14} />
                                <span>Edit</span>
                              </button>
                              <button 
                                onClick={() => handleDeleteCategory(c.id)} 
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <Trash2 size={14} />
                                <span>Hapus</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {categories.length === 0 && (
                        <tr>
                          <td colSpan={4} className="text-center py-12 text-slate-500">
                            Belum ada kategori yang dibuat.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

              </div>
            )}
          </div>
        )}

      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: TAMBAH / EDIT KATEGORI                                           */}
      {/* ========================================================================= */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <FolderPlus size={18} className="text-teal-700" />
                {editingCatId ? 'Edit Kategori Aset' : 'Tambah Kategori Baru'}
              </h2>
              <button onClick={() => setIsCatModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1.5">Nama Kategori</label>
                <input 
                  required 
                  type="text" 
                  value={catName} 
                  onChange={(e) => setCatName(e.target.value)} 
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20" 
                  placeholder="Contoh: Infrastruktur / Kendaraan Dinas" 
                />
              </div>
              <div className="pt-2 flex justify-end gap-2.5">
                <button 
                  type="button" 
                  onClick={() => setIsCatModalOpen(false)} 
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button 
                  disabled={saving} 
                  type="submit" 
                  className="bg-teal-700 hover:bg-teal-800 text-white px-5 py-2 rounded-xl font-semibold text-xs flex items-center gap-2 shadow-md cursor-pointer"
                >
                  {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} 
                  Simpan Kategori
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: TAMBAH / EDIT ASET                                               */}
      {/* ========================================================================= */}
      {isAssetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 my-8">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50 sticky top-0 z-10">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <Building2 size={18} className="text-teal-700" />
                {editingAssetId ? 'Edit Data Aset Desa' : 'Tambah Aset Desa Baru'}
              </h2>
              <button onClick={() => setIsAssetModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveAsset} className="p-6 space-y-5">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1.5">Judul / Nama Aset *</label>
                  <input 
                    required 
                    type="text" 
                    value={assetTitle} 
                    onChange={(e) => setAssetTitle(e.target.value)} 
                    placeholder="Contoh: Gedung Serbaguna Desa"
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1.5">Kategori Aset *</label>
                  <select 
                    required 
                    value={assetCatId} 
                    onChange={(e) => setAssetCatId(Number(e.target.value))} 
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 bg-white"
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.kategori}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1.5">Tanggal Digunakan / Diperoleh</label>
                  <input 
                    type="date" 
                    value={assetDate} 
                    onChange={(e) => setAssetDate(e.target.value)} 
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 bg-white" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1.5">Status Operasional</label>
                  <select 
                    value={assetIsActive ? '1' : '0'} 
                    onChange={(e) => setAssetIsActive(e.target.value === '1')} 
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 bg-white"
                  >
                    <option value="1">Aktif Beroperasi</option>
                    <option value="0">Non-Aktif / Rusak</option>
                  </select>
                </div>
              </div>

              {/* Quality Range Slider */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-bold uppercase text-slate-700">Kondisi / Kualitas Aset</label>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                    assetQuality >= 90 ? 'bg-emerald-100 text-emerald-800' : assetQuality >= 70 ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {assetQuality}% &bull; {assetQuality >= 90 ? 'Sangat Baik' : assetQuality >= 70 ? 'Baik' : 'Perlu Perbaikan'}
                  </span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={assetQuality} 
                  onChange={(e) => setAssetQuality(Number(e.target.value))} 
                  className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-700" 
                />
              </div>

              {/* Image Upload Dropzone */}
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1.5">
                  Foto Dokumentasi Aset {editingAssetId && '(Opsional jika tidak diubah)'}
                </label>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setAssetFile(f);
                      setAssetPreview(URL.createObjectURL(f));
                    }
                  }} 
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-800 hover:file:bg-teal-100 cursor-pointer" 
                />
                {assetPreview && (
                  <div className="mt-3 relative aspect-video w-full max-w-sm rounded-xl overflow-hidden border border-slate-300 shadow-inner">
                    <img src={assetPreview} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2.5">
                <button 
                  type="button" 
                  onClick={() => setIsAssetModalOpen(false)} 
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button 
                  disabled={saving} 
                  type="submit" 
                  className="bg-teal-700 hover:bg-teal-800 text-white px-5 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 shadow-md cursor-pointer"
                >
                  {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} 
                  Simpan Data Aset
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </main>
  );
}
