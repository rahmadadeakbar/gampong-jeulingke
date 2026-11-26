'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  Calendar,
  Search,
  X,
  Clock,
  User,
  ArrowRight,
  Sparkles,
  Newspaper,
  Layers,
  Bell,
  LayoutGrid,
  List,
} from 'lucide-react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { getAllBeritaAction } from '@/actions/berita.action';
import { beritaDb, type LocalDataBerita } from '@/lib/beritaDb';

// Helper: Hapus tag HTML dari teks agar kutipan kartu rapi dan tidak bocor sintaks tag
function stripHtml(html: string = ''): string {
  if (!html) return '';
  return html
    .replace(/<[^>]*>?/gm, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

// Helper: Hitung estimasi waktu baca artikel
function getReadingTime(text: string = ''): string {
  const words = stripHtml(text).split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} mnt baca`;
}

// Helper: Format tanggal publikasi warta secara murni (idempotent)
function formatNewsDate(dateStr?: string, format: 'long' | 'short' = 'short'): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    year: 'numeric',
    month: format === 'long' ? 'long' : 'short',
    day: 'numeric',
  });
}

export default function BeritaPage() {
  const [items, setItems] = useState<LocalDataBerita[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'semua' | 'berita' | 'pengumuman'>('semua');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    // Helper: Timeout race 4 detik (perlakukan sebagai offline jika server lambat > 4 detik)
    const timeoutPromise = <T,>(promise: Promise<T>, ms: number = 4000): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT_4S')), ms)),
      ]);

    // 1. Tampilkan data dari IndexedDB local_data_berita melalui Dexie.js terlebih dahulu
    if (beritaDb) {
      beritaDb.local_data_berita
        .toArray()
        .then((cached) => {
          if (cached && cached.length > 0) {
            setItems(cached);
            setLoading(false);
          }
        })
        .catch((err) => {
          console.warn('[BeritaPage] Gagal memuat cache local_data_berita dari Dexie:', err);
        });
    }

    // 2. Download dari server dengan fungsi getAllBeritaAction() -> simpan ke indexdb local_data_berita melalui dexie.js
    const fetchBerita = async () => {
      try {
        const { data, error, success } = await timeoutPromise(getAllBeritaAction(), 4000);
        if (success && data) {
          if (beritaDb && data.length > 0) {
            const db = beritaDb;
            try {
              await db.transaction('rw', db.local_data_berita, async () => {
                await db.local_data_berita.clear();
                await db.local_data_berita.bulkAdd(data);
              });
            } catch (err) {
              console.warn('[BeritaPage] Gagal menyimpan ke IndexedDB local_data_berita:', err);
            }
          }
          setItems(data);
        } else if (error) {
          console.warn('[BeritaPage] Error response dari server:', error);
        }
      } catch (e: unknown) {
        const err = e as Error;
        if (err?.message === 'TIMEOUT_4S') {
          console.warn('[BeritaPage] Server timeout > 4s, fallback ke offline IndexedDB cache.');
        } else {
          console.error('[BeritaPage] Error saat fetch berita:', e);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchBerita();
  }, []);

  // Hitung jumlah artikel per kategori secara dinamis
  const categoryStats = useMemo(() => {
    const total = items.length;
    const pengumuman = items.filter(
      (i) =>
        i.title?.toLowerCase().includes('pengumuman') ||
        (i.category && i.category.toLowerCase().includes('pengumuman'))
    ).length;
    const berita = total - pengumuman;
    return { total, berita, pengumuman };
  }, [items]);

  // Filter warta berdasarkan kata kunci pencarian dan kategori terpilih
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchQuery =
        !searchQuery ||
        (item.title && item.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));

      let matchCategory = true;
      if (selectedCategory === 'pengumuman') {
        matchCategory =
          (item.title && item.title.toLowerCase().includes('pengumuman')) ||
          (item.category && item.category.toLowerCase().includes('pengumuman'));
      } else if (selectedCategory === 'berita') {
        matchCategory =
          !item.title?.toLowerCase().includes('pengumuman') &&
          (!item.category || !item.category.toLowerCase().includes('pengumuman'));
      }

      return matchQuery && matchCategory;
    });
  }, [items, searchQuery, selectedCategory]);

  // Pisahkan Berita Utama (Headline) jika tidak sedang memfilter query
  const headlineItem =
    !searchQuery && selectedCategory === 'semua' && filteredItems.length > 0 ? filteredItems[0] : null;
  const gridItems = headlineItem ? filteredItems.slice(1) : filteredItems;

  return (
    <main className="w-full bg-[#f8fafc] text-foreground min-h-screen flex flex-col">
      <PublicHeader />

      {/* Breadcrumb Navigation Bar */}
      <section className="w-full border-b border-gray-200/80 bg-white/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 xl:px-12 py-3 sticky top-0 z-20 shadow-xs">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <Link href="/" className="text-gray-500 hover:text-[#0f766e] transition-colors font-medium">
              Beranda
            </Link>
            <ChevronRight size={14} className="text-gray-400" />
            <span className="text-[#0f766e] font-semibold">Warta & Berita Desa</span>
          </div>
          <span className="text-xs text-gray-400 hidden sm:inline-flex items-center gap-1.5 font-medium">
            <Newspaper size={14} className="text-[#0f766e]" />
            Portal Publikasi Resmi Gampong
          </span>
        </div>
      </section>

      {/* Hero Header Section */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#053b36] via-[#0f766e] to-[#0a4d46] px-4 sm:px-6 lg:px-8 xl:px-12 py-10 sm:py-14 lg:py-16 text-white">
        {/* Glow ambient background effects */}
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-80 h-80 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-80 h-80 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />

        <div className="relative mx-auto max-w-7xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-emerald-200 text-xs sm:text-sm font-semibold mb-4 border border-white/15">
            <Sparkles size={14} className="text-amber-300 animate-pulse" />
            Informasi Terkini & Transparansi Publik
          </div>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                Warta, Berita & Pengumuman Desa
              </h1>
              <p className="mt-3 sm:mt-4 text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-2xl">
                Ikuti perkembangan pembangunan, kegiatan kemasyarakatan, dan transparansi kebijakan pemerintahan desa secara aktual, resmi, dan terpercaya.
              </p>
            </div>

            {/* Quick summary chips */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center min-w-[100px]">
                <p className="text-[11px] text-emerald-200 font-medium">Total Publikasi</p>
                <p className="text-lg sm:text-xl font-extrabold text-white">{categoryStats.total}</p>
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center min-w-[100px]">
                <p className="text-[11px] text-emerald-200 font-medium">Pengumuman</p>
                <p className="text-lg sm:text-xl font-extrabold text-white">{categoryStats.pengumuman}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 flex-1">
        <div className="mx-auto max-w-7xl space-y-8 sm:space-y-10">

          {/* Interactive Search & Filter Controls Toolbar */}
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/90 p-3.5 sm:p-4 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5 sm:gap-4">
            
            {/* Category Filter Pills (Stay in one neat row without wrapping; smooth horizontal scroll on mobile) */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedCategory('semua')}
                className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                  selectedCategory === 'semua'
                    ? 'bg-[#0f766e] text-white shadow-sm shadow-[#0f766e]/30'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                }`}
              >
                <Layers size={14} />
                <span>Semua Warta</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    selectedCategory === 'semua' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {categoryStats.total}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedCategory('berita')}
                className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                  selectedCategory === 'berita'
                    ? 'bg-[#0f766e] text-white shadow-sm shadow-[#0f766e]/30'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                }`}
              >
                <Newspaper size={14} />
                <span>Berita Desa</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    selectedCategory === 'berita' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {categoryStats.berita}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedCategory('pengumuman')}
                className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                  selectedCategory === 'pengumuman'
                    ? 'bg-[#0f766e] text-white shadow-sm shadow-[#0f766e]/30'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                }`}
              >
                <Bell size={14} />
                <span>Pengumuman</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    selectedCategory === 'pengumuman' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {categoryStats.pengumuman}
                </span>
              </button>
            </div>

            {/* Search Box & View Switcher */}
            <div className="flex items-center gap-2.5 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-72 md:w-80 lg:w-80">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul atau isi warta..."
                  className="w-full pl-10.5 pr-9 py-2 rounded-xl border border-gray-200 bg-gray-50/70 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0f766e]/25 focus:border-[#0f766e] transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 cursor-pointer"
                    title="Hapus pencarian"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* View Switcher */}
              <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-xl border border-gray-200/60 shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'grid' ? 'bg-white text-[#0f766e] shadow-xs' : 'text-gray-500 hover:text-gray-800'
                  }`}
                  title="Tampilan Kisi"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'list' ? 'bg-white text-[#0f766e] shadow-xs' : 'text-gray-500 hover:text-gray-800'
                  }`}
                  title="Tampilan Daftar"
                >
                  <List size={15} />
                </button>
              </div>
            </div>

          </div>

          {/* Active Filter Bar Indicator */}
          {searchQuery && (
            <div className="flex items-center justify-between bg-emerald-50/70 border border-emerald-100 px-4 py-2.5 rounded-xl text-xs sm:text-sm text-[#0f766e]">
              <div className="flex items-center gap-2">
                <Search size={14} />
                <span>
                  Menampilkan hasil untuk pencarian &ldquo;<strong>{searchQuery}</strong>&rdquo; ({filteredItems.length} warta)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-semibold underline hover:text-[#0c5d56] cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="py-20 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 border-4 border-[#0f766e]/20 border-t-[#0f766e] rounded-full animate-spin mb-4" />
              <p className="text-gray-600 font-medium animate-pulse text-sm">Memuat katalog berita dan pengumuman...</p>
            </div>
          )}

          {/* Empty State */}
          {!loading && filteredItems.length === 0 && (
            <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-12 sm:p-16 text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#0f766e] flex items-center justify-center mx-auto mb-4">
                <Newspaper size={32} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Tidak Ada Warta Ditemukan</h3>
              <p className="text-gray-500 max-w-md mx-auto mb-6 text-sm leading-relaxed">
                {searchQuery
                  ? `Tidak ada artikel yang cocok dengan kata kunci "${searchQuery}". Coba kata kunci lain atau bersihkan pencarian.`
                  : 'Belum ada warta atau pengumuman yang dipublikasikan pada kategori ini.'}
              </p>
              {(searchQuery || selectedCategory !== 'semua') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('semua');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f766e] text-white text-sm font-semibold hover:bg-[#0c5d56] transition-colors shadow-sm cursor-pointer"
                >
                  Reset Filter & Pencarian
                </button>
              )}
            </div>
          )}

          {/* Content When Ready */}
          {!loading && filteredItems.length > 0 && (
            <div className="space-y-10 sm:space-y-12">
              
              {/* Featured Headline Article (Berita Utama) - Proporsional & Seimbang */}
              {headlineItem && (
                <div className="relative group">
                  <div className="bg-white rounded-3xl border border-gray-200/90 shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden">
                    <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                      
                      {/* Headline Image (lg: 7 cols) */}
                      <div className="lg:col-span-7 relative min-h-[260px] sm:min-h-[340px] lg:min-h-[380px] bg-slate-900 overflow-hidden">
                        <Link href={`/berita/${headlineItem.id}`} className="block w-full h-full relative group/img">
                          {headlineItem.gambar ? (
                            <img
                              src={headlineItem.gambar}
                              alt={headlineItem.title}
                              className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-700"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#064e47] to-[#0f766e] text-white p-8">
                              <Newspaper size={64} className="opacity-40 mb-2" />
                              <span className="text-sm font-semibold opacity-70">Warta Gampong</span>
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 lg:hidden" />
                          <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0f766e] text-white text-xs font-bold shadow-md">
                            <Sparkles size={13} className="text-amber-300" />
                            Berita Utama
                          </div>
                        </Link>
                      </div>

                      {/* Headline Details (lg: 5 cols) */}
                      <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between bg-white">
                        <div>
                          <div className="flex items-center flex-wrap gap-2.5 mb-4 text-xs">
                            <span className="font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-[#0f766e] border border-emerald-100">
                              {headlineItem.title?.toLowerCase().includes('pengumuman') ? 'Pengumuman' : 'Warta Terkini'}
                            </span>
                            <span className="inline-flex items-center gap-1 text-gray-500 font-medium">
                              <Calendar size={13} className="text-gray-400" />
                              <span>{formatNewsDate(headlineItem.created_at, 'long')}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 text-gray-400 font-medium">
                              <Clock size={13} />
                              {getReadingTime(headlineItem.description)}
                            </span>
                          </div>

                          <Link href={`/berita/${headlineItem.id}`} className="group/title block">
                            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-gray-950 group-hover/title:text-[#0f766e] transition-colors leading-snug tracking-tight">
                              {headlineItem.title}
                            </h2>
                          </Link>

                          <p className="text-gray-600 text-sm sm:text-base leading-relaxed mt-4 line-clamp-4">
                            {stripHtml(headlineItem.description)}
                          </p>
                        </div>

                        <div className="pt-6 mt-6 border-t border-gray-100 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-[#0f766e]/10 text-[#0f766e] flex items-center justify-center font-bold">
                              <User size={15} />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-gray-800">Admin Gampong</p>
                              <p className="text-[11px] text-gray-400">Publikasi Resmi</p>
                            </div>
                          </div>

                          <Link
                            href={`/berita/${headlineItem.id}`}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f766e] hover:bg-[#0c5d56] text-white text-xs sm:text-sm font-bold shadow-sm transition-all hover:gap-3 cursor-pointer"
                          >
                            Baca Selengkapnya
                            <ArrowRight size={15} />
                          </Link>
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              )}

              {/* Grid of Other Articles (Proportionate Layout) */}
              {gridItems.length > 0 && (
                <div>
                  {headlineItem && (
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                          Warta & Pengumuman Lainnya
                        </h3>
                        <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                          Arsip informasi dan pengumuman kegiatan kemasyarakatan desa
                        </p>
                      </div>
                      <span className="text-xs font-semibold px-3 py-1 rounded-full bg-gray-100 text-gray-600">
                        {gridItems.length} Publikasi
                      </span>
                    </div>
                  )}

                  {/* Grid View Mode */}
                  {viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                      {gridItems.map((news) => {
                        const isPengumuman =
                          news.title?.toLowerCase().includes('pengumuman') ||
                          (news.category && news.category.toLowerCase().includes('pengumuman'));
                        const plainExcerpt = stripHtml(news.description);

                        return (
                          <article
                            key={news.id}
                            className="bg-white rounded-2xl border border-gray-200/90 shadow-xs hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col overflow-hidden group"
                          >
                            {/* Card Image Thumbnail */}
                            <Link href={`/berita/${news.id}`} className="block relative aspect-[16/10] w-full overflow-hidden bg-gray-100">
                              {news.gambar ? (
                                <img
                                  src={news.gambar}
                                  alt={news.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center bg-emerald-50/60 text-[#0f766e]">
                                  <Newspaper size={40} className="opacity-35 mb-1" />
                                  <span className="text-xs font-semibold opacity-60">Warta Desa</span>
                                </div>
                              )}
                              <div className="absolute top-3 left-3">
                                <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full backdrop-blur-md shadow-xs border ${
                                  isPengumuman
                                    ? 'bg-amber-500 text-white border-amber-600/30'
                                    : 'bg-white/95 text-[#0f766e] border-black/5'
                                }`}>
                                  {isPengumuman ? 'Pengumuman' : 'Berita Desa'}
                                </span>
                              </div>
                            </Link>

                            {/* Card Content Body */}
                            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                              <div>
                                <div className="flex items-center justify-between text-xs text-gray-400 mb-2.5 font-medium">
                                  <span className="inline-flex items-center gap-1.5">
                                    <Calendar size={13} className="text-[#0f766e]" />
                                    <span>{formatNewsDate(news.created_at, 'short')}</span>
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Clock size={12} />
                                    {getReadingTime(news.description)}
                                  </span>
                                </div>

                                <Link href={`/berita/${news.id}`} className="block group/title">
                                  <h4 className="text-base sm:text-lg font-bold text-gray-900 group-hover/title:text-[#0f766e] transition-colors leading-snug line-clamp-2 min-h-[2.8rem]">
                                    {news.title}
                                  </h4>
                                </Link>

                                <p className="text-gray-600 text-xs sm:text-sm leading-relaxed mt-2.5 line-clamp-3">
                                  {plainExcerpt}
                                </p>
                              </div>

                              {/* Card Footer */}
                              <div className="pt-4 mt-5 border-t border-gray-100 flex items-center justify-between text-xs">
                                <span className="text-gray-400 font-medium">Admin Gampong</span>
                                <Link
                                  href={`/berita/${news.id}`}
                                  className="inline-flex items-center gap-1 font-bold text-[#0f766e] hover:text-[#0c5d56] group-hover:translate-x-0.5 transition-all"
                                >
                                  Baca Selengkapnya
                                  <ChevronRight size={14} />
                                </Link>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    /* List View Mode (Clean Horizontal Rows for Desktop) */
                    <div className="space-y-4">
                      {gridItems.map((news) => {
                        const isPengumuman =
                          news.title?.toLowerCase().includes('pengumuman') ||
                          (news.category && news.category.toLowerCase().includes('pengumuman'));
                        const plainExcerpt = stripHtml(news.description);

                        return (
                          <article
                            key={news.id}
                            className="bg-white rounded-2xl border border-gray-200/90 shadow-xs hover:shadow-md transition-all duration-300 p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-5 group"
                          >
                            <Link
                              href={`/berita/${news.id}`}
                              className="relative aspect-[16/10] sm:aspect-square sm:w-44 lg:w-48 shrink-0 rounded-xl overflow-hidden bg-gray-100"
                            >
                              {news.gambar ? (
                                <img
                                  src={news.gambar}
                                  alt={news.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center bg-emerald-50/60 text-[#0f766e]">
                                  <Newspaper size={36} className="opacity-40 mb-1" />
                                  <span className="text-xs font-semibold opacity-60">Warta Desa</span>
                                </div>
                              )}
                              <span className={`absolute top-2.5 left-2.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                                isPengumuman ? 'bg-amber-500 text-white' : 'bg-white/95 text-[#0f766e] shadow-xs'
                              }`}>
                                {isPengumuman ? 'Pengumuman' : 'Berita'}
                              </span>
                            </Link>

                            <div className="flex-1 flex flex-col justify-between">
                              <div>
                                <div className="flex items-center gap-3 text-xs text-gray-400 mb-2 font-medium">
                                  <span className="inline-flex items-center gap-1 text-[#0f766e]">
                                    <Calendar size={13} />
                                    <span>{formatNewsDate(news.created_at, 'short')}</span>
                                  </span>
                                  <span>•</span>
                                  <span className="inline-flex items-center gap-1">
                                    <Clock size={12} />
                                    {getReadingTime(news.description)}
                                  </span>
                                </div>

                                <Link href={`/berita/${news.id}`}>
                                  <h4 className="text-base sm:text-lg font-bold text-gray-900 group-hover:text-[#0f766e] transition-colors leading-snug">
                                    {news.title}
                                  </h4>
                                </Link>

                                <p className="text-gray-600 text-xs sm:text-sm leading-relaxed mt-2 line-clamp-2">
                                  {plainExcerpt}
                                </p>
                              </div>

                              <div className="pt-3 mt-4 border-t border-gray-100 flex items-center justify-between text-xs">
                                <span className="text-gray-400 font-medium">Publikasi: Pemerintah Gampong</span>
                                <Link
                                  href={`/berita/${news.id}`}
                                  className="inline-flex items-center gap-1.5 font-bold text-[#0f766e] hover:gap-2 transition-all"
                                >
                                  Baca Selengkapnya
                                  <ArrowRight size={14} />
                                </Link>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                </div>
              )}

            </div>
          )}

        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
