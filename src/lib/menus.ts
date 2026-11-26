import { 
  Globe, ClipboardList, 
  Map, Users, Activity, 
  UserCircle, Calendar, Newspaper, Box, Image as ImageIcon,
  Shield, DollarSign, FileText, 
  FilePlus, Layers, MapPin, Search, CheckCircle,
  PenTool, Inbox, Database
} from 'lucide-react';
import React from 'react';

export interface MenuItem {
  label: string;
  href: string | null;
  icon?: React.ElementType;
}

export interface MenuGroup {
  title: string;
  items: MenuItem[];
}

/**
 * Menu konfigurasi per-role.
 * Setiap role memiliki daftar menu yang sesuai dengan hak aksesnya.
 */

export const operatorMenus: MenuGroup[] = [
  {
    title: "Umum",
    items: [
      { label: "Website Profil", href: "/operator/profil-desa", icon: Globe },
      { label: "Pelayanan Desa", href: "/operator/layanan", icon: ClipboardList },
      { label: "Offline", href: "/operator/offline", icon: Database },
    ],
  },
  {
    title: "Penduduk",
    items: [
      { label: "Data Dusun", href: "/operator/data-dusun", icon: Map },
      { label: "Data Penduduk", href: "/operator/data-penduduk", icon: Users },
    ],
  },
  {
    title: "Kelembagaan",
    items: [
      { label: "Perangkat Desa", href: "/operator/pejabat", icon: UserCircle },
      { label: "Agenda Desa", href: "/operator/kelembagaan/agenda-desa", icon: Calendar },
      { label: "Berita & Pengumuman", href: "/operator/berita", icon: Newspaper },
      { label: "Kelola Aset", href: "/operator/aset", icon: Box },
      { label: "Kelola Galeri", href: "/operator/galeri", icon: ImageIcon },
    ],
  },
  {
    title: "Manajemen",
    items: [
      { label: "Role Pengguna", href: "/operator/manajemen/role-pengguna", icon: Shield },
      { label: "Laporan Keuangan", href: "/operator/manajemen/laporan-keuangan", icon: DollarSign },
      { label: "Layanan Surat", href: "/layanan/surat", icon: FileText },
    ],
  },
  {
    title: "Buat Surat",
    items: [
      { label: "Buat Surat Baru", href: "/layanan/surat", icon: FilePlus },
      { label: "Master Surat", href: "/operator/buat-surat/master-surat", icon: Layers },
      { label: "Tracking Surat", href: "/layanan/surat-keterangan/status", icon: Search },
      { label: "Surat Offline", href: "/layanan/surat-offline", icon: Inbox },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Detail Informasi", href: "/operator/system/detail-informasi", icon: MapPin },
      { label: "Audit Trail", href: "/operator/system/audit-trail", icon: Activity },
      { label: "Log Aktifitas", href: "/operator/system/log-aktifitas", icon: ClipboardList },
    ],
  },
];

export const kepalaDesaMenus: MenuGroup[] = [
  {
    title: "Persetujuan Surat",
    items: [
      { label: "Tanda Tangan Surat", href: "/tandatangan", icon: PenTool },
      { label: "Verifikasi Surat", href: "/monitoring/surat-keterangan", icon: CheckCircle },
      { label: "Layanan Surat", href: "/layanan/surat", icon: FileText },
      { label: "Tracking Surat", href: "/layanan/surat-keterangan/status", icon: Search },
    ],
  },
  {
    title: "Penduduk",
    items: [
      { label: "Data Dusun", href: "/operator/data-dusun", icon: Map },
      { label: "Data Penduduk", href: "/operator/data-penduduk", icon: Users },
    ],
  },
  {
    title: "Kelembagaan & Transparansi",
    items: [
      { label: "Laporan Keuangan", href: "/operator/manajemen/laporan-keuangan", icon: DollarSign },
      { label: "Perangkat Desa", href: "/operator/pejabat", icon: UserCircle },
      { label: "Agenda Desa", href: "/operator/kelembagaan/agenda-desa", icon: Calendar },
      { label: "Berita & Pengumuman", href: "/operator/berita", icon: Newspaper },
      { label: "Kelola Aset", href: "/operator/aset", icon: Box },
    ],
  },
];

export const sekretarisDesaMenus: MenuGroup[] = [
  {
    title: "Administrasi Surat",
    items: [
      { label: "Verifikasi Surat", href: "/monitoring/surat-keterangan", icon: CheckCircle },
      { label: "Layanan Surat", href: "/layanan/surat", icon: FileText },
      { label: "Master Surat", href: "/operator/buat-surat/master-surat", icon: Layers },
      { label: "Tracking Surat", href: "/layanan/surat-keterangan/status", icon: Search },
      { label: "Surat Offline", href: "/layanan/surat-offline", icon: Inbox },
    ],
  },
  {
    title: "Penduduk",
    items: [
      { label: "Data Dusun", href: "/operator/data-dusun", icon: Map },
      { label: "Data Penduduk", href: "/operator/data-penduduk", icon: Users },
    ],
  },
  {
    title: "Kelembagaan & Arsip",
    items: [
      { label: "Perangkat Desa", href: "/operator/pejabat", icon: UserCircle },
      { label: "Agenda Desa", href: "/operator/kelembagaan/agenda-desa", icon: Calendar },
      { label: "Berita & Pengumuman", href: "/operator/berita", icon: Newspaper },
      { label: "Kelola Aset", href: "/operator/aset", icon: Box },
    ],
  },
];

export const kaurKeuanganMenus: MenuGroup[] = [
  {
    title: "Keuangan Desa",
    items: [
      { label: "Dashboard Keuangan", href: "/kaur-keuangan", icon: DollarSign },
      { label: "Laporan & Dokumen APBG", href: "/kaur-keuangan?tab=upload", icon: FileText },
      { label: "Input Anggaran APBG", href: "/kaur-keuangan?tab=budget", icon: ClipboardList },
    ],
  },
  {
    title: "Informasi & Publikasi",
    items: [
      { label: "Perangkat Desa", href: "/profil-desa", icon: UserCircle },
      { label: "Agenda Kegiatan", href: "/agenda", icon: Calendar },
      { label: "Berita & Pengumuman", href: "/berita", icon: Newspaper },
      { label: "Galeri Foto", href: "/galeri", icon: ImageIcon },
    ],
  },
];

export const petugasLayananMenus: MenuGroup[] = [
  {
    title: "Pelayanan Surat",
    items: [
      { label: "Permohonan Masuk", href: "/petugas-layanan", icon: Inbox },
      { label: "Buat Surat Baru", href: "/layanan/surat", icon: FilePlus },
      { label: "Tracking Surat", href: "/layanan/surat-keterangan/status", icon: Search },
      { label: "Surat Offline", href: "/layanan/surat-offline", icon: ClipboardList },
      { label: "Master Surat", href: "/operator/buat-surat/master-surat", icon: Layers },
    ],
  },
  {
    title: "Penduduk",
    items: [
      { label: "Data Penduduk", href: "/operator/data-penduduk", icon: Users },
      { label: "Data Dusun", href: "/operator/data-dusun", icon: Map },
    ],
  },
];

export const wargaMenus: MenuGroup[] = [
  {
    title: "Layanan Persuratan",
    items: [
      { label: "Permohonan Saya", href: "/warga", icon: ClipboardList },
      { label: "Ajukan Surat Baru", href: "/layanan/surat", icon: FilePlus },
      { label: "Status Permohonan", href: "/layanan/surat-keterangan/status", icon: Search },
      { label: "Katalog Pelayanan", href: "/layanan", icon: FileText },
    ],
  },
  {
    title: "Informasi Desa",
    items: [
      { label: "Profil Desa", href: "/profil-desa", icon: Globe },
      { label: "Agenda & Kegiatan", href: "/agenda", icon: Calendar },
      { label: "Berita & Pengumuman", href: "/berita", icon: Newspaper },
      { label: "Galeri Foto", href: "/galeri", icon: ImageIcon },
      { label: "Kontak & Pengaduan", href: "/kontak", icon: UserCircle },
    ],
  },
];

export const administratorMenus: MenuGroup[] = operatorMenus;

/**
 * Mendapatkan menu berdasarkan role user.
 * Digunakan oleh DashboardNav untuk render menu yang sesuai.
 */
export function getMenusByRole(role: string): MenuGroup[] {
  switch (role) {
    case 'administrator':
      return administratorMenus;
    case 'operator':
      return operatorMenus;
    case 'kepala-desa':
      return kepalaDesaMenus;
    case 'sekretaris-desa':
      return sekretarisDesaMenus;
    case 'kaur-keuangan':
      return kaurKeuanganMenus;
    case 'petugas-layanan':
      return petugasLayananMenus;
    case 'warga':
      return wargaMenus;
    default:
      return [];
  }
}

/**
 * @deprecated Gunakan getMenusByRole() untuk mendapatkan menu per-role.
 * Dipertahankan untuk backward compatibility.
 */
export const activeMenus = operatorMenus;
