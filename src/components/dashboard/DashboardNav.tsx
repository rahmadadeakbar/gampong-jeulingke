'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { 
  ChevronDown, 
  ChevronRight, 
  X, 
  Menu as MenuIcon, 
  Home, 
  Check, 
  Users, 
  FileText, 
  Building2, 
  Layers,
  DollarSign
} from 'lucide-react';
import { getMenusByRole, type MenuGroup } from '@/lib/menus';
import { getCurrentProfileAction } from '@/actions/auth.action';

const itemDescriptions: Record<string, string> = {
  // Penduduk
  "Data Dusun": "Daftar wilayah dusun, RT, dan RW",
  "Data Penduduk": "Database induk kependudukan warga desa",
  // Umum & Profil
  "Website Profil": "Kelola informasi website profil gampong",
  "Profil Desa": "Informasi sejarah, visi, misi, dan demografi",
  "Pelayanan Desa": "Daftar standar pelayanan & persyaratan",
  "Offline": "Inspeksi database lokal Dexie.js & penjelajah data JSON",
  // Kelembagaan
  "Perangkat Desa": "Struktur aparatur & kepegawaian gampong",
  "Agenda Desa": "Jadwal kegiatan & agenda resmi gampong",
  "Agenda & Kegiatan": "Jadwal kegiatan musyawarah & gotong royong",
  "Berita & Pengumuman": "Publikasi warta & pengumuman warga",
  "Warta & Berita": "Kabar berita terkini gampong Jeulingke",
  "Kelola Aset": "Daftar inventaris & aset milik gampong",
  "Kelola Galeri": "Dokumentasi kegiatan & foto gampong",
  "Galeri Foto": "Koleksi foto kegiatan dan program desa",
  "Kontak & Pengaduan": "Layanan aspirasi & kontak pamong gampong",
  // Manajemen & Keuangan
  "Role Pengguna": "Hak akses akun operator & staf",
  "Dashboard Keuangan": "Ringkasan APBG, pendapatan, dan realisasi",
  "Laporan & Dokumen APBG": "Arsip dokumen dan laporan pertanggungjawaban APBG",
  "Input Anggaran APBG": "Formulir pencatatan anggaran & perubahan APBG",
  "Laporan Keuangan": "Transparansi APBG & anggaran gampong",
  "Input Data APBG": "Formulir pencatatan anggaran & realisasi belanja",
  "Layanan Surat": "Katalog jenis surat permohonan warga",
  // Buat Surat & Layanan
  "Permohonan Masuk": "Daftar pengajuan surat keterangan baru dari warga",
  "Permohonan Saya": "Daftar riwayat dan status surat pengajuan Anda",
  "Katalog Pelayanan": "Daftar standar pelayanan & persyaratan surat",
  "Buat Surat Baru": "Formulir pembuatan surat warga",
  "Ajukan Surat Baru": "Ajukan permohonan surat keterangan resmi",
  "Master Surat": "Template & konfigurasi surat desa",
  "Master Template": "Pengaturan format dan template surat desa",
  "Tracking Surat": "Pantau status permohonan & tandatangan",
  "Status Permohonan": "Lacak progres verifikasi dan penerbitan surat",
  "Surat Offline": "Draft surat tersimpan lokal di browser",
  // System
  "Detail Informasi": "Identitas instansi & informasi sistem",
  "Audit Trail": "Riwayat perubahan & integritas data",
  "Log Aktifitas": "Catatan log aktivitas pengguna",
  // Monitoring & Tandatangan
  "Verifikasi Surat": "Pemeriksaan & paraf permohonan surat",
  "Tanda Tangan": "Persetujuan TTE & pengesahan kades",
  "Tanda Tangan Surat": "Persetujuan TTE digital oleh Kepala Desa",
};

const getInitialRole = (currentPath: string): string => {
  if (typeof window !== 'undefined') {
    try {
      const meta = sessionStorage.getItem('user_profile_meta');
      if (meta) {
        const parsed = JSON.parse(meta);
        if (parsed?.role) return parsed.role;
      }
      const session = localStorage.getItem('user_session');
      if (session) {
        const parsed = JSON.parse(session);
        if (parsed?.role) return parsed.role;
      }
    } catch {}
  }
  const firstSeg = currentPath.split('/')[1];
  const known = ['administrator', 'operator', 'kepala-desa', 'sekretaris-desa', 'kaur-keuangan', 'petugas-layanan', 'warga'];
  if (known.includes(firstSeg)) return firstSeg;
  return 'warga';
};

export default function DashboardNav() {
  const pathname = usePathname();
  const [userRole, setUserRole] = useState<string>(() => getInitialRole(pathname));
  const [menus, setMenus] = useState<MenuGroup[]>(() => getMenusByRole(getInitialRole(pathname)));
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileSheetGroup, setMobileSheetGroup] = useState<MenuGroup | 'ALL' | null>(null);
  const [prevPathname, setPrevPathname] = useState(pathname);

  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpenGroup(null);
    setMobileSheetGroup(null);
  }

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.dropdown-container')) {
        setOpenGroup(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenGroup(null);
        setMobileSheetGroup(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    async function loadRealSession() {
      try {
        const result = await getCurrentProfileAction();
        if (result.success && result.profile) {
          const role = result.profile.role || 'warga';
          setUserRole(role);
          const roleMenus = getMenusByRole(role);
          if (roleMenus.length > 0) {
            setMenus(roleMenus);
          }
          return;
        }
      } catch (error) {
        console.warn('Gagal memuat profil online, mencoba fallback user_session lokal:', error);
      }

      // Fallback lokal jika offline
      const localData = localStorage.getItem('user_session');
      if (localData) {
        try {
          const parsed = JSON.parse(localData);
          if (parsed && parsed.role) {
            setUserRole(parsed.role);
            const roleMenus = getMenusByRole(parsed.role);
            if (roleMenus.length > 0) {
              setMenus(roleMenus);
            }
          }
        } catch {}
      }
    }
    
    loadRealSession();
  }, []);

  const knownRoleSegments = ['administrator', 'operator', 'kepala-desa', 'sekretaris-desa', 'kaur-keuangan', 'petugas-layanan', 'warga'];
  // Base path selalu diarahkan ke dashboard role pengguna yang sedang login
  const activeRole = userRole || (knownRoleSegments.includes(pathname.split('/')[1]) ? pathname.split('/')[1] : 'warga');
  const basePath = `/${activeRole}`;
  const isDashboard = pathname === basePath;

  // Shortcut group finder
  const pendudukGroup = menus.find((m) => m.title.toLowerCase().includes('penduduk')) || null;
  const suratGroup = menus.find((m) => m.title.toLowerCase().includes('surat')) || null;
  const kelembagaanGroup = menus.find((m) => m.title.toLowerCase().includes('kelembagaan')) || null;
  const keuanganGroup = menus.find((m) => m.title.toLowerCase().includes('keuangan')) || null;

  const isPendudukActive = Boolean(
    pendudukGroup?.items.some((item) => item.href && (pathname === item.href || pathname.startsWith(item.href + '/')))
  );
  const isSuratActive = Boolean(
    suratGroup?.items.some((item) => item.href && (pathname === item.href || pathname.startsWith(item.href + '/')))
  );
  const isKelembagaanActive = Boolean(
    kelembagaanGroup?.items.some((item) => item.href && (pathname === item.href || pathname.startsWith(item.href + '/')))
  );
  const isKeuanganActive = Boolean(
    keuanganGroup?.items.some((item) => item.href && (pathname === item.href || pathname.startsWith(item.href + '/')))
  );

  return (
    <>
      {/* ========================================================= */}
      {/* 1. DESKTOP TOP NAVIGATION BAR                             */}
      {/* ========================================================= */}
      <nav className="hidden md:block sticky top-14 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-lg">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-1.5 py-2.5 overflow-visible relative">
            <Link
              href={basePath}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap flex-shrink-0 flex items-center gap-1.5 ${
                isDashboard
                  ? 'text-white bg-[#0f766e] shadow-xs'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Home size={15} />
              <span>Dashboard</span>
            </Link>

            {menus.map((menu, index) => {
              const isGroupActive = menu.items.some(
                (item) => item.href && (pathname === item.href || pathname.startsWith(item.href + '/'))
              );
              const isOpen = openGroup === menu.title;
              const isLastTwo = index >= menus.length - 2;

              return (
                <div 
                  key={menu.title} 
                  className="dropdown-container relative flex-shrink-0"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setOpenGroup(prev => prev === menu.title ? null : menu.title);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer select-none ${
                      isOpen
                        ? 'text-[#0f766e] bg-[#0f766e]/15 font-semibold ring-1 ring-[#0f766e]/25 shadow-xs'
                        : isGroupActive
                        ? 'text-[#0f766e] bg-[#0f766e]/10 font-semibold'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <span>{menu.title}</span>
                    <ChevronDown
                      size={14}
                      className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#0f766e]' : 'text-gray-400'}`}
                    />
                  </button>

                  {isOpen && (
                    <div 
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute ${isLastTwo ? 'right-0' : 'left-0'} top-full mt-1.5 w-64 bg-white border border-gray-200 rounded-xl shadow-2xl p-1.5 z-[100] animate-in fade-in zoom-in-95 duration-150`}
                    >
                      <div className="px-3 py-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100 mb-1">
                        Menu {menu.title}
                      </div>
                      {menu.items.map((item) => {
                        const Icon = item.icon;
                        const isActive = item.href && (pathname === item.href || pathname.startsWith(item.href + '/'));

                        if (item.href) {
                          return (
                            <Link
                              key={item.label}
                              href={item.href}
                              onClick={() => setOpenGroup(null)}
                              className={`flex items-start gap-2.5 w-full text-left px-3 py-2 rounded-lg text-sm transition-all ${
                                isActive
                                  ? 'bg-[#0f766e]/10 text-[#0f766e] font-semibold'
                                  : 'text-gray-700 hover:bg-gray-50 hover:text-[#0f766e]'
                              }`}
                            >
                              <span className={`p-1 rounded-md shrink-0 mt-0.5 ${isActive ? 'bg-[#0f766e] text-white' : 'bg-gray-100 text-gray-600'}`}>
                                {Icon ? <Icon size={14} /> : <Layers size={14} />}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="leading-tight text-xs font-semibold">{item.label}</p>
                                {itemDescriptions[item.label] && (
                                  <p className="text-[10px] text-gray-400 leading-tight mt-0.5 truncate">{itemDescriptions[item.label]}</p>
                                )}
                              </div>
                            </Link>
                          );
                        }

                        return (
                          <div
                            key={item.label}
                            className="flex items-start gap-2.5 w-full text-left px-3 py-2 rounded-lg text-sm text-gray-400 cursor-not-allowed opacity-75"
                          >
                            <span className="p-1 rounded-md bg-gray-100 text-gray-400 shrink-0 mt-0.5">
                              {Icon ? <Icon size={14} /> : <Layers size={14} />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between">
                                <p className="leading-tight text-xs font-medium">{item.label}</p>
                                <span className="text-[9px] bg-gray-100 text-gray-500 px-1.5 py-0.2 rounded font-medium">Segera</span>
                              </div>
                              {itemDescriptions[item.label] && (
                                <p className="text-[10px] text-gray-400 leading-tight mt-0.5 truncate">{itemDescriptions[item.label]}</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </nav>

      {/* ========================================================= */}
      {/* 2. MOBILE TOP HORIZONTAL CHIP BAR (LANGSUNG TERLIHAT)     */}
      {/* ========================================================= */}
      <nav 
        aria-label="Mobile Secondary Navigation"
        className="md:hidden sticky top-14 z-30 border-b border-gray-200 bg-white/95 backdrop-blur-md px-3 py-2 shadow-xs"
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth">
          {/* Dashboard Chip */}
          <Link
            href={basePath}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
              isDashboard
                ? 'bg-[#0f766e] text-white shadow-xs'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Home size={13} />
            <span>Dashboard</span>
          </Link>

          {/* Group Chips: e.g. Penduduk, Umum, Kelembagaan, dll. */}
          {menus.map((menu) => {
            const isGroupActive = menu.items.some(
              (item) => item.href && (pathname === item.href || pathname.startsWith(item.href + '/'))
            );
            const Icon = menu.items[0]?.icon;

            return (
              <button
                key={menu.title}
                type="button"
                onClick={() => setMobileSheetGroup(menu)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  isGroupActive
                    ? 'bg-[#0f766e] text-white font-semibold shadow-xs ring-1 ring-[#0f766e]'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {Icon && <Icon size={13} className={isGroupActive ? 'text-white' : 'text-gray-500'} />}
                <span>{menu.title}</span>
                <ChevronDown size={12} className={isGroupActive ? 'text-white/80' : 'text-gray-400'} />
              </button>
            );
          })}

          {/* All Menus Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileSheetGroup('ALL')}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 bg-teal-50 text-[#0f766e] border border-teal-200 hover:bg-teal-100 transition-all cursor-pointer"
          >
            <MenuIcon size={13} />
            <span>Semua Menu</span>
          </button>
        </div>
      </nav>

      {/* ========================================================= */}
      {/* 3. MOBILE BOTTOM FIXED NAVIGATION BAR                     */}
      {/* ========================================================= */}
      <nav 
        aria-label="Mobile Primary Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-[80] bg-white border-t border-gray-200 pb-safe pt-1 shadow-[0_-4px_25px_rgba(0,0,0,0.08)]"
      >
        <div className="flex justify-around items-center h-14 w-full px-2 max-w-lg mx-auto">
          {/* Home */}
          <Link
            href={basePath}
            onClick={() => setMobileSheetGroup(null)}
            className={`flex-1 flex flex-col items-center justify-center h-full cursor-pointer transition-colors ${
              isDashboard ? 'text-[#0f766e] font-semibold' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Home size={20} className={isDashboard ? 'stroke-[2.5]' : 'stroke-2'} />
            <span className="text-[11px] font-medium mt-1 leading-none">Home</span>
          </Link>

          {/* Shortcut 1: Penduduk (Direct trigger to submenu) */}
          {pendudukGroup && (
            <button
              type="button"
              onClick={() => setMobileSheetGroup(pendudukGroup)}
              className={`flex-1 flex flex-col items-center justify-center h-full cursor-pointer transition-colors ${
                isPendudukActive ? 'text-[#0f766e] font-semibold' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Users size={20} className={isPendudukActive ? 'stroke-[2.5]' : 'stroke-2'} />
              <span className="text-[11px] font-medium mt-1 leading-none">Penduduk</span>
            </button>
          )}

          {/* Shortcut 2: Buat Surat / Surat Menyurat */}
          {suratGroup && (
            <button
              type="button"
              onClick={() => setMobileSheetGroup(suratGroup)}
              className={`flex-1 flex flex-col items-center justify-center h-full cursor-pointer transition-colors ${
                isSuratActive ? 'text-[#0f766e] font-semibold' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <FileText size={20} className={isSuratActive ? 'stroke-[2.5]' : 'stroke-2'} />
              <span className="text-[11px] font-medium mt-1 leading-none">Surat</span>
            </button>
          )}

          {/* Shortcut 3: Kelembagaan (or fallback to another menu) */}
          {kelembagaanGroup && (
            <button
              type="button"
              onClick={() => setMobileSheetGroup(kelembagaanGroup)}
              className={`flex-1 flex flex-col items-center justify-center h-full cursor-pointer transition-colors ${
                isKelembagaanActive ? 'text-[#0f766e] font-semibold' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Building2 size={20} className={isKelembagaanActive ? 'stroke-[2.5]' : 'stroke-2'} />
              <span className="text-[11px] font-medium mt-1 leading-none">Kelembagaan</span>
            </button>
          )}

          {/* Shortcut 4: Keuangan (khusus role Kaur Keuangan) */}
          {keuanganGroup && (
            <button
              type="button"
              onClick={() => setMobileSheetGroup(keuanganGroup)}
              className={`flex-1 flex flex-col items-center justify-center h-full cursor-pointer transition-colors ${
                isKeuanganActive ? 'text-[#0f766e] font-semibold' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <DollarSign size={20} className={isKeuanganActive ? 'stroke-[2.5]' : 'stroke-2'} />
              <span className="text-[11px] font-medium mt-1 leading-none">Keuangan</span>
            </button>
          )}

          {/* Full Menu Sheet Button */}
          <button
            type="button"
            onClick={() => setMobileSheetGroup('ALL')}
            className={`flex-1 flex flex-col items-center justify-center h-full cursor-pointer transition-colors ${
              mobileSheetGroup === 'ALL' ? 'text-[#0f766e] font-semibold' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <MenuIcon size={20} className="stroke-2" />
            <span className="text-[11px] font-medium mt-1 leading-none">Menu</span>
          </button>
        </div>
      </nav>

      {/* ========================================================= */}
      {/* 4. MOBILE BOTTOM SHEET MODAL (SUBMENU & ALL MENUS)        */}
      {/* ========================================================= */}
      {mobileSheetGroup && (
        <div className="md:hidden fixed inset-0 z-[120]">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-200 animate-in fade-in"
            onClick={() => setMobileSheetGroup(null)}
          />

          {/* Drawer Sheet */}
          <div className="fixed inset-x-0 bottom-0 z-[130] max-h-[85vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-250">
            {/* Handle Drag Bar */}
            <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mt-3 mb-1 shrink-0" />

            {/* Header */}
            <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between shrink-0 bg-gray-50/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-100/70 text-[#0f766e] flex items-center justify-center shrink-0">
                  {mobileSheetGroup === 'ALL' ? (
                    <MenuIcon size={20} />
                  ) : mobileSheetGroup.title.toLowerCase().includes('penduduk') ? (
                    <Users size={20} />
                  ) : mobileSheetGroup.title.toLowerCase().includes('surat') ? (
                    <FileText size={20} />
                  ) : (
                    <Layers size={20} />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base leading-tight">
                    {mobileSheetGroup === 'ALL' ? 'Navigasi Lengkap' : `Menu ${mobileSheetGroup.title}`}
                  </h3>
                  <p className="text-xs text-gray-500 leading-tight mt-0.5">
                    {mobileSheetGroup === 'ALL' 
                      ? 'Pilih layanan atau halaman gampong' 
                      : `Submenu kependudukan & layanan ${mobileSheetGroup.title.toLowerCase()}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileSheetGroup(null)}
                className="p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition-colors cursor-pointer"
                aria-label="Tutup menu"
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-4 overflow-y-auto space-y-3 max-h-[70vh] pb-10">
              {/* CASE A: Single Group (e.g. Penduduk) */}
              {mobileSheetGroup !== 'ALL' && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-1">
                    Daftar Submenu {mobileSheetGroup.title}
                  </div>
                  {mobileSheetGroup.items.map((item) => {
                    const ItemIcon = item.icon;
                    const isActive = item.href && (pathname === item.href || pathname.startsWith(item.href + '/'));

                    if (item.href) {
                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={() => setMobileSheetGroup(null)}
                          className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                            isActive
                              ? 'bg-teal-50/90 border-[#0f766e]/30 shadow-xs ring-1 ring-[#0f766e]/20'
                              : 'bg-white border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              isActive ? 'bg-[#0f766e] text-white shadow-xs' : 'bg-gray-100 text-gray-700'
                            }`}>
                              {ItemIcon ? <ItemIcon size={18} /> : <Layers size={18} />}
                            </div>
                            <div className="min-w-0">
                              <p className={`text-sm font-semibold truncate ${isActive ? 'text-[#0f766e]' : 'text-gray-900'}`}>
                                {item.label}
                              </p>
                              <p className="text-xs text-gray-500 leading-tight mt-0.5 truncate">
                                {itemDescriptions[item.label] || 'Akses modul halaman'}
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 pl-2">
                            {isActive ? (
                              <span className="flex items-center gap-1 text-[11px] font-bold bg-[#0f766e] text-white px-2.5 py-1 rounded-full">
                                <Check size={12} />
                                Aktif
                              </span>
                            ) : (
                              <ChevronRight size={18} className="text-gray-400" />
                            )}
                          </div>
                        </Link>
                      );
                    }

                    // Disabled / Segera Hadir Item
                    return (
                      <div
                        key={item.label}
                        className="flex items-center justify-between p-3.5 rounded-2xl border border-gray-100 bg-gray-50/70 opacity-70"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-gray-200/60 text-gray-400 flex items-center justify-center shrink-0">
                            {ItemIcon ? <ItemIcon size={18} /> : <Layers size={18} />}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-gray-600 truncate">{item.label}</p>
                            <p className="text-xs text-gray-400 leading-tight mt-0.5 truncate">
                              {itemDescriptions[item.label] || 'Fitur dalam pengembangan'}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-semibold bg-gray-200 text-gray-600 px-2.5 py-1 rounded-full shrink-0">
                          Segera Hadir
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* CASE B: ALL MENUS (Navigasi Lengkap) */}
              {mobileSheetGroup === 'ALL' && (
                <div className="space-y-4">
                  {/* Quick Home */}
                  <Link
                    href={basePath}
                    onClick={() => setMobileSheetGroup(null)}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl border ${
                      isDashboard
                        ? 'bg-teal-50 border-[#0f766e]/30 font-semibold text-[#0f766e]'
                        : 'bg-white border-gray-200 text-gray-900'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#0f766e] text-white flex items-center justify-center shrink-0">
                      <Home size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold">Halaman Dashboard</p>
                      <p className="text-xs text-gray-500">Beranda ringkasan statistik & aktivitas</p>
                    </div>
                  </Link>

                  {/* All Menu Groups */}
                  {menus.map((menu) => (
                    <div key={menu.title} className="rounded-2xl border border-gray-200 bg-gray-50/50 p-3">
                      <div className="text-xs font-bold text-[#0f766e] uppercase tracking-wider mb-2 px-1 flex items-center justify-between">
                        <span>{menu.title}</span>
                        <span className="text-[10px] font-normal text-gray-400">{menu.items.length} submenu</span>
                      </div>
                      <div className="space-y-1.5">
                        {menu.items.map((item) => {
                          const ItemIcon = item.icon;
                          const isActive = item.href && (pathname === item.href || pathname.startsWith(item.href + '/'));

                          if (item.href) {
                            return (
                              <Link
                                key={item.label}
                                href={item.href}
                                onClick={() => setMobileSheetGroup(null)}
                                className={`flex items-center justify-between px-3 py-2.5 rounded-xl transition-all ${
                                  isActive
                                    ? 'bg-[#0f766e] text-white font-semibold shadow-xs'
                                    : 'bg-white border border-gray-200/80 text-gray-800 hover:bg-gray-100'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {ItemIcon && <ItemIcon size={16} className={isActive ? 'text-white' : 'text-gray-500'} />}
                                  <span className="text-xs font-medium truncate">{item.label}</span>
                                </div>
                                {isActive ? (
                                  <Check size={14} className="text-white shrink-0" />
                                ) : (
                                  <ChevronRight size={14} className="text-gray-400 shrink-0" />
                                )}
                              </Link>
                            );
                          }

                          return (
                            <div
                              key={item.label}
                              className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-gray-100/60 text-gray-400 opacity-75"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {ItemIcon && <ItemIcon size={16} />}
                                <span className="text-xs truncate">{item.label}</span>
                              </div>
                              <span className="text-[9px] font-medium bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded">
                                Segera
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
