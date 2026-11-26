'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Clock,
  MapPin,
  ChevronRight,
  Search,
  X,
  Grid,
  List as ListIcon,
  ImageIcon,
  Sparkles,
  CalendarCheck,
  Eye,
  ExternalLink,
  Share2,
  Globe,
  Lock,
  Shield,
} from 'lucide-react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { getAllAgendaAction } from '@/actions/agenda.action';
import { getCurrentProfileAction } from '@/actions/auth.action';
import {
  stripHtml,
  formatAgendaDate,
  isAgendaUpcoming,
  isAgendaPublished,
  cleanAgendaDescription,
} from '@/lib/formatters';

interface AgendaItem {
  uid: string;
  id?: string | number;
  title: string;
  deskripsi: string;
  date: string;
  interval?: string;
  lokasi?: string;
  image?: string | null;
  gambar?: string | null;
  is_published?: boolean;
  status?: string;
}

export default function AgendaPage() {
  const [items, setItems] = useState<AgendaItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('cached_agenda');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch { }
    }
    return [];
  });
  const [loading, setLoading] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('cached_agenda');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return false;
        }
      } catch { }
    }
    return true;
  });
  const [userRole, setUserRole] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'semua' | 'upcoming' | 'past'>('semua');
  const [selectedPublishFilter, setSelectedPublishFilter] = useState<'all' | 'published' | 'unpublished'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedAgenda, setSelectedAgenda] = useState<AgendaItem | null>(null);

  const isPerangkat = [
    'administrator',
    'operator',
    'kepala-desa',
    'sekretaris-desa',
    'petugas-layanan',
    'kaur-keuangan',
  ].includes(userRole || '');

  useEffect(() => {
    getCurrentProfileAction()
      .then((res) => {
        if (res.success && res.profile?.role) {
          setUserRole(res.profile.role);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    // Helper timeout race 4 detik
    const timeoutPromise = <T,>(promise: Promise<T>, ms: number = 4000): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT_4S')), ms)),
      ]);

    const fetchAgenda = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setLoading(false);
        return;
      }
      try {
        const { data, error, success } = await timeoutPromise(getAllAgendaAction(), 4000);
        if (!success) throw new Error(error);
        if (data && data.length > 0) {
          setItems(data);
          if (typeof window !== 'undefined') {
            localStorage.setItem('cached_agenda', JSON.stringify(data));
          }
        }
      } catch (e: unknown) {
        const err = e as Error;
        if (err?.message === 'TIMEOUT_4S') {
          console.warn('[AgendaPage] Server timeout > 4s saat memuat agenda.');
        } else {
          console.warn('[AgendaPage] Failed to fetch agenda online, tetap memakai cache lokal:', e);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchAgenda();
  }, []);

  // Statistik status agenda
  const agendaStats = useMemo(() => {
    let upcoming = 0;
    let past = 0;
    let published = 0;
    let unpublished = 0;

    // Untuk warga umum, hanya hitung yang berstatus dipublikasikan
    const baseItems = isPerangkat ? items : items.filter(isAgendaPublished);

    baseItems.forEach((item) => {
      if (isAgendaUpcoming(item.date)) {
        upcoming++;
      } else {
        past++;
      }
      if (isAgendaPublished(item)) {
        published++;
      } else {
        unpublished++;
      }
    });

    return {
      total: baseItems.length,
      upcoming,
      past,
      published,
      unpublished,
    };
  }, [items, isPerangkat]);

  // Filter agenda berdasarkan status & query pencarian & akses perangkat
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const pub = isAgendaPublished(item);

      // Jika bukan perangkat desa, hanya agenda yang dipublikasikan yang dapat dilihat
      if (!isPerangkat && !pub) {
        return false;
      }

      // Filter khusus publikasi jika pengguna adalah perangkat desa
      if (isPerangkat) {
        if (selectedPublishFilter === 'published' && !pub) return false;
        if (selectedPublishFilter === 'unpublished' && pub) return false;
      }

      // 1. Filter status agenda (Mendatang / Selesai)
      if (selectedFilter === 'upcoming' && !isAgendaUpcoming(item.date)) {
        return false;
      }
      if (selectedFilter === 'past' && isAgendaUpcoming(item.date)) {
        return false;
      }

      // 2. Filter query pencarian
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      const matchTitle = item.title && item.title.toLowerCase().includes(q);
      const matchDesc = item.deskripsi && item.deskripsi.toLowerCase().includes(q);
      const matchLoc = item.lokasi && item.lokasi.toLowerCase().includes(q);
      const matchDate = item.date && item.date.toLowerCase().includes(q);
      return matchTitle || matchDesc || matchLoc || matchDate;
    });
  }, [items, searchQuery, selectedFilter, selectedPublishFilter, isPerangkat]);

  return (
    <main className="w-full bg-[#f8fafc] text-foreground min-h-screen flex flex-col">
      <PublicHeader />

      {/* Breadcrumb Bar */}
      <section className="w-full border-b border-gray-200/80 bg-white/80 backdrop-blur-md px-4 sm:px-6 lg:px-8 xl:px-12 py-3.5 sticky top-0 z-20 shadow-xs">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <Link href="/" className="text-gray-500 hover:text-[#0f766e] transition-colors font-medium">
              Beranda
            </Link>
            <ChevronRight size={14} className="text-gray-400" />
            <span className="text-[#0f766e] font-semibold">Agenda Kegiatan Desa</span>
          </div>
          <span className="text-xs text-gray-400 hidden sm:inline-flex items-center gap-1.5 font-medium">
            <CalendarCheck size={14} className="text-[#0f766e]" />
            Kalender Agenda Gampong
          </span>
        </div>
      </section>

      {/* Hero Header Section */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#064e47] via-[#0f766e] to-[#0c5d56] px-4 sm:px-6 lg:px-8 xl:px-12 py-14 sm:py-20 lg:py-24 text-white">
        {/* Glow ambient background effects */}
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-96 h-96 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-16 -ml-16 w-96 h-96 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />

        <div className="relative mx-auto max-w-7xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-emerald-200 text-xs sm:text-sm font-semibold mb-6 border border-white/15">
            <Sparkles size={15} className="text-amber-300 animate-pulse" />
            Jadwal Acara & Program Kerja Gampong
          </div>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight max-w-4xl">
            Agenda & Kegiatan Desa
          </h1>
          <p className="mt-4 sm:mt-6 max-w-2xl text-base sm:text-lg text-emerald-100/90 leading-relaxed">
            Pantau jadwal musyawarah desa, program gotong royong, kegiatan sosial keagamaan, dan acara kemasyarakatan terkini.
          </p>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-10 sm:py-16 flex-1">
        <div className="mx-auto max-w-7xl space-y-8 sm:space-y-10">

          {/* Akses Khusus Perangkat Desa Banner & Filter */}
          {isPerangkat && (
            <div className="bg-gradient-to-r from-teal-900 to-emerald-900 text-white rounded-2xl p-4 sm:p-5 shadow-sm border border-teal-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/15 rounded-xl text-teal-200 shrink-0">
                  <Shield size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold">Akses Perangkat Desa ({userRole})</p>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-500 text-white">
                      Internal Aktif
                    </span>
                  </div>
                  <p className="text-xs text-teal-200/90 mt-0.5">
                    Anda memiliki hak akses untuk memantau agenda publik di Beranda dan agenda internal rapat perangkat desa.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 bg-black/25 p-1 rounded-xl self-start sm:self-auto border border-white/10 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedPublishFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedPublishFilter === 'all'
                      ? 'bg-white text-teal-950 shadow-xs'
                      : 'text-teal-200 hover:text-white'
                  }`}
                >
                  Semua ({agendaStats.total})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPublishFilter('published')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedPublishFilter === 'published'
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'text-teal-200 hover:text-white'
                  }`}
                >
                  <Globe size={12} />
                  <span>Publik ({agendaStats.published})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPublishFilter('unpublished')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedPublishFilter === 'unpublished'
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'text-teal-200 hover:text-white'
                  }`}
                >
                  <Lock size={12} />
                  <span>Internal ({agendaStats.unpublished})</span>
                </button>
              </div>
            </div>
          )}

          {/* Interactive Controls Bar: Status Filter + Search + View Switcher */}
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/90 p-3.5 sm:p-4 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5 sm:gap-4">
            
            {/* Status Filter Pills (Stay in one neat row without wrapping; smooth horizontal scroll on mobile) */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedFilter('semua')}
                className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                  selectedFilter === 'semua'
                    ? 'bg-[#0f766e] text-white shadow-sm shadow-[#0f766e]/30'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                }`}
              >
                <CalendarCheck size={14} />
                <span>Semua Agenda</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    selectedFilter === 'semua' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {agendaStats.total}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFilter('upcoming')}
                className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                  selectedFilter === 'upcoming'
                    ? 'bg-[#0f766e] text-white shadow-sm shadow-[#0f766e]/30'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                }`}
              >
                <Clock size={14} />
                <span>Mendatang</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    selectedFilter === 'upcoming' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {agendaStats.upcoming}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFilter('past')}
                className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                  selectedFilter === 'past'
                    ? 'bg-[#0f766e] text-white shadow-sm shadow-[#0f766e]/30'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                }`}
              >
                <Sparkles size={14} />
                <span>Selesai</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    selectedFilter === 'past' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {agendaStats.past}
                </span>
              </button>
            </div>

            {/* Search Input Box & View Switcher */}
            <div className="flex items-center gap-2.5 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-72 md:w-80 lg:w-80">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari agenda, lokasi, atau tanggal..."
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
                  title="Tampilan Kisi"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'grid' ? 'bg-white text-[#0f766e] shadow-xs' : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  <Grid size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  title="Tampilan Daftar"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'list' ? 'bg-white text-[#0f766e] shadow-xs' : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  <ListIcon size={15} />
                </button>
              </div>
            </div>

          </div>

          {/* Active Filter Bar Indicator (if active) */}
          {(searchQuery || selectedFilter !== 'semua') && (
            <div className="flex items-center justify-between bg-emerald-50/70 border border-emerald-100 px-4 py-2.5 rounded-xl text-xs sm:text-sm text-[#0f766e]">
              <div className="flex items-center gap-2">
                <span className="font-semibold">Filter aktif:</span>
                {selectedFilter !== 'semua' && (
                  <span className="px-2 py-0.5 rounded-md bg-white border border-emerald-200 font-bold text-xs">
                    {selectedFilter === 'upcoming' ? 'Status: Mendatang' : 'Status: Selesai'}
                  </span>
                )}
                {searchQuery && (
                  <span className="px-2 py-0.5 rounded-md bg-white border border-emerald-200 font-medium text-xs">
                    Kata kunci: &ldquo;{searchQuery}&rdquo;
                  </span>
                )}
                <span className="text-gray-500 text-xs hidden sm:inline">
                  (Ditemukan {filteredItems.length} agenda)
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedFilter('semua');
                }}
                className="text-xs font-bold hover:underline cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="py-20 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 border-4 border-[#0f766e]/20 border-t-[#0f766e] rounded-full animate-spin mb-4" />
              <p className="text-gray-600 font-medium animate-pulse">Memuat kalender agenda kegiatan...</p>
            </div>
          )}

          {/* Empty State */}
          {!loading && filteredItems.length === 0 && (
            <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-12 sm:p-16 text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#0f766e] flex items-center justify-center mx-auto mb-4">
                <Calendar size={32} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Tidak Ada Agenda Ditemukan</h3>
              <p className="text-gray-500 max-w-md mx-auto mb-6 text-sm">
                {searchQuery || selectedFilter !== 'semua'
                  ? `Tidak ada agenda kegiatan yang cocok dengan kriteria pencarian atau filter saat ini. Coba gunakan kata kunci atau filter lain.`
                  : 'Saat ini belum ada jadwal agenda atau kegiatan desa yang diagendakan.'}
              </p>
              {(searchQuery || selectedFilter !== 'semua') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedFilter('semua');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f766e] text-white text-sm font-semibold hover:bg-[#0c5d56] transition-colors shadow-sm cursor-pointer"
                >
                  Reset Filter & Pencarian
                </button>
              )}
            </div>
          )}

          {/* Render Mode: GRID (Proportionate 3 Columns on Large Screens) */}
          {!loading && filteredItems.length > 0 && viewMode === 'grid' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {filteredItems.map((item) => {
                const upcoming = isAgendaUpcoming(item.date);
                const formattedDate = formatAgendaDate(item.date);
                const plainDesc = stripHtml(item.deskripsi);

                return (
                  <article
                    key={item.uid || item.id}
                    onClick={() => setSelectedAgenda(item)}
                    className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-xs hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col overflow-hidden group cursor-pointer"
                  >
                    {/* Card Cover Image */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50/70 to-teal-100/60 text-[#0f766e]">
                          <ImageIcon size={44} className="opacity-30 mb-2" />
                          <span className="text-xs font-semibold text-gray-400">Dokumentasi Acara</span>
                        </div>
                      )}

                      {/* Floating Date Badge */}
                      <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#0f766e] text-xs font-bold shadow-xs border border-black/5">
                        <Calendar size={13} className="text-[#0f766e]" />
                        <span>{formattedDate}</span>
                      </div>

                      {/* Floating Status Badges */}
                      <div className="absolute top-3.5 right-3.5 flex flex-col items-end gap-1.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-md shadow-xs border ${
                          upcoming
                            ? 'bg-emerald-600/90 text-white border-white/20'
                            : 'bg-gray-800/80 text-gray-200 border-white/10'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${upcoming ? 'bg-amber-300 animate-pulse' : 'bg-gray-400'}`} />
                          {upcoming ? 'Mendatang' : 'Selesai'}
                        </span>

                        {isPerangkat && (
                          isAgendaPublished(item) ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/95 text-emerald-800 shadow-xs border border-emerald-200">
                              <Globe size={10} />
                              <span>Publik</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white shadow-xs border border-amber-600">
                              <Lock size={10} />
                              <span>Internal</span>
                            </span>
                          )
                        )}
                      </div>
                    </div>

                    {/* Card Content Body */}
                    <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                      <div>
                        {/* Interval Time Badge */}
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-[#0f766e] text-xs font-semibold border border-emerald-100 mb-3">
                          <Clock size={13} />
                          <span>{item.interval || 'Waktu Tentatif'}</span>
                        </div>

                        {/* Title */}
                        <h3 className="text-lg sm:text-xl font-bold text-gray-900 group-hover:text-[#0f766e] transition-colors leading-snug line-clamp-2">
                          {item.title}
                        </h3>

                        {/* Location with Pin */}
                        <div className="flex items-start gap-2 text-xs sm:text-sm text-gray-600 mt-3 mb-2 font-medium">
                          <MapPin size={16} className="text-amber-500 shrink-0 mt-0.5" />
                          <span className="line-clamp-1">{item.lokasi || 'Lokasi Terpusat di Desa'}</span>
                        </div>

                        {/* Description Excerpt */}
                        <p className="text-gray-500 text-xs sm:text-sm leading-relaxed line-clamp-3 mt-2">
                          {plainDesc || 'Tidak ada keterangan tambahan.'}
                        </p>
                      </div>

                      {/* Card Footer Action */}
                      <div className="pt-4 mt-6 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-[#0f766e]">
                        <span className="inline-flex items-center gap-1 group-hover:underline">
                          <Eye size={14} />
                          Lihat Detail Agenda
                        </span>
                        <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Render Mode: LIST / TIMELINE (Proportional Structured Layout) */}
          {!loading && filteredItems.length > 0 && viewMode === 'list' && (
            <div className="space-y-4 sm:space-y-6">
              {filteredItems.map((item) => {
                const upcoming = isAgendaUpcoming(item.date);
                const formattedDate = formatAgendaDate(item.date);
                const plainDesc = stripHtml(item.deskripsi);

                return (
                  <article
                    key={item.uid || item.id}
                    onClick={() => setSelectedAgenda(item)}
                    className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-xs hover:shadow-xl hover:border-emerald-200 transition-all duration-300 overflow-hidden group cursor-pointer"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
                      {/* Left: Event Image / Thumbnail (4 of 12 columns on desktop) */}
                      <div className="md:col-span-4 lg:col-span-4 relative aspect-[16/10] md:aspect-auto min-h-[200px] md:min-h-full bg-gray-100 overflow-hidden">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full min-h-[190px] flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50/80 via-teal-50/50 to-emerald-100/60 text-[#0f766e] p-6 text-center">
                            <div className="w-12 h-12 rounded-xl bg-white/80 shadow-xs flex items-center justify-center mb-2 text-[#0f766e]">
                              <Calendar size={24} />
                            </div>
                            <span className="text-xs font-bold text-[#0f766e]">Agenda Gampong</span>
                            <span className="text-[11px] text-gray-400 mt-0.5">Dokumentasi Acara</span>
                          </div>
                        )}

                        {/* Status Badge Over Image */}
                        <div className="absolute top-3.5 left-3.5">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shadow-xs backdrop-blur-md border ${
                            upcoming
                              ? 'bg-emerald-600/90 text-white border-white/20'
                              : 'bg-gray-800/80 text-gray-200 border-white/10'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${upcoming ? 'bg-amber-300 animate-pulse' : 'bg-gray-400'}`} />
                            {upcoming ? 'Mendatang' : 'Terlaksana'}
                          </span>
                        </div>
                      </div>

                      {/* Right: Event Information (8 of 12 columns on desktop) */}
                      <div className="md:col-span-8 lg:col-span-8 p-5 sm:p-7 flex flex-col justify-between min-w-0">
                        <div>
                          {/* Badges / Chips Row */}
                          <div className="flex flex-wrap items-center gap-2.5 mb-3">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#0f766e] text-xs font-bold border border-emerald-100">
                              <Calendar size={13} className="text-[#0f766e]" />
                              {formattedDate}
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold">
                              <Clock size={13} className="text-gray-500" />
                              {item.interval || 'Waktu Tentatif'}
                            </span>
                            {isPerangkat && (
                              isAgendaPublished(item) ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                  <Globe size={11} />
                                  <span>Publik (Beranda)</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  <Lock size={11} />
                                  <span>Internal Perangkat</span>
                                </span>
                              )
                            )}
                          </div>

                          {/* Title */}
                          <h3 className="text-xl sm:text-2xl font-bold text-gray-900 group-hover:text-[#0f766e] transition-colors leading-snug line-clamp-2">
                            {item.title}
                          </h3>

                          {/* Location with Pin */}
                          <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-700 font-medium mt-2.5 mb-2.5">
                            <MapPin size={16} className="text-amber-500 shrink-0" />
                            <span className="line-clamp-1">{item.lokasi || 'Lokasi Terpusat di Desa'}</span>
                          </div>

                          {/* Description Excerpt */}
                          <p className="text-gray-600 text-xs sm:text-sm leading-relaxed line-clamp-2 sm:line-clamp-3">
                            {plainDesc || 'Tidak ada deskripsi tambahan untuk agenda kegiatan ini.'}
                          </p>
                        </div>

                        {/* Card Footer Action */}
                        <div className="pt-4 mt-5 border-t border-gray-100 flex items-center justify-between text-xs">
                          <span className="text-gray-400 font-medium hidden sm:inline-block">
                            Diagendakan oleh Pemerintah Gampong
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#0f766e] group-hover:gap-2.5 transition-all ml-auto sm:ml-0">
                            Buka Detail Lengkap
                            <ChevronRight size={15} />
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

        </div>
      </section>

      {/* Interactive Detail Modal Dialog */}
      {selectedAgenda && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setSelectedAgenda(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-150 flex flex-col relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header & Close Button */}
            <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0f766e]" />
                <h3 className="text-base font-bold text-gray-900">Rincian Agenda Kegiatan</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAgenda(null)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 space-y-6">
              {/* Event Image */}
              {selectedAgenda.image && (
                <div className="aspect-video w-full rounded-2xl overflow-hidden bg-gray-100">
                  <img
                    src={selectedAgenda.image}
                    alt={selectedAgenda.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Title & Status Badges */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {isAgendaPublished(selectedAgenda) ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <Globe size={13} className="text-emerald-600" />
                      <span>Dipublikasikan di Beranda</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      <Lock size={13} className="text-amber-600" />
                      <span>Internal (Khusus Perangkat Desa)</span>
                    </span>
                  )}

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                      isAgendaUpcoming(selectedAgenda.date)
                        ? 'bg-teal-50 text-[#0f766e] border-teal-200'
                        : 'bg-gray-100 text-gray-700 border-gray-200'
                    }`}
                  >
                    {isAgendaUpcoming(selectedAgenda.date) ? 'Kegiatan Mendatang' : 'Kegiatan Selesai'}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-950 leading-tight">
                  {selectedAgenda.title}
                </h2>
              </div>

              {/* Quick Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-gray-50 border border-gray-150 text-sm">
                <div className="flex items-start gap-3">
                  <Calendar size={18} className="text-[#0f766e] mt-0.5 shrink-0" />
                  <div>
                    <span className="text-xs text-gray-400 block font-medium">Tanggal Pelaksanaan</span>
                    <strong className="text-gray-800">{formatAgendaDate(selectedAgenda.date)}</strong>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock size={18} className="text-[#0f766e] mt-0.5 shrink-0" />
                  <div>
                    <span className="text-xs text-gray-400 block font-medium">Waktu / Pukul</span>
                    <strong className="text-gray-800">{selectedAgenda.interval || 'Sesuai Jadwal'}</strong>
                  </div>
                </div>

                <div className="sm:col-span-2 flex items-start gap-3 pt-3 border-t border-gray-200/70">
                  <MapPin size={18} className="text-amber-500 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <span className="text-xs text-gray-400 block font-medium">Lokasi / Tempat Acara</span>
                    <strong className="text-gray-800 block mb-1">{selectedAgenda.lokasi || 'Lokasi Terpusat di Desa'}</strong>
                    {selectedAgenda.lokasi && (
                      <a
                        href={`https://maps.google.com/?q=${encodeURIComponent(selectedAgenda.lokasi)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#0f766e] font-semibold hover:underline"
                      >
                        Petunjuk Arah Google Maps
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Full Description */}
              <div>
                <h4 className="text-sm font-bold text-gray-900 mb-2">Deskripsi & Keterangan Acara:</h4>
                {selectedAgenda.deskripsi ? (
                  <div
                    className="article-content bg-gray-50/60 p-4 rounded-xl border border-gray-150 text-gray-700 text-sm sm:text-base leading-relaxed whitespace-pre-line"
                    dangerouslySetInnerHTML={{ __html: cleanAgendaDescription(selectedAgenda.deskripsi) }}
                  />
                ) : (
                  <p className="text-gray-500 text-sm italic">
                    Tidak ada deskripsi tambahan untuk agenda ini.
                  </p>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-5 sm:px-8 sm:py-4 border-t border-gray-100 bg-gray-50/70 rounded-b-3xl flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const shareText = `*Agenda Gampong Jeulingke: ${selectedAgenda.title}*\nTanggal: ${formatAgendaDate(selectedAgenda.date)}\nWaktu: ${selectedAgenda.interval || '-'}\nLokasi: ${selectedAgenda.lokasi || '-'}\n\nLihat selengkapnya di portal Gampong Jeulingke.`;
                  window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                <Share2 size={15} />
                Bagikan ke WhatsApp
              </button>
              <button
                type="button"
                onClick={() => setSelectedAgenda(null)}
                className="px-6 py-2.5 rounded-xl bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm font-semibold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <PublicFooter />
    </main>
  );
}