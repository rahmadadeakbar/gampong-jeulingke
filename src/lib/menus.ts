import { 
  BarChart, Globe, ClipboardList, Briefcase, 
  Map, Users, UserMinus, Activity, 
  UserCircle, Calendar, Newspaper, Box, Image as ImageIcon,
  Shield, DollarSign, FileText, 
  FilePlus, Layers, MapPin, Search, PlusCircle, CheckCircle, Clock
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
      { label: "Statistik Desa", href: "/operator/statistik-desa", icon: BarChart },
      { label: "Website Profil", href: "/operator/profil-desa", icon: Globe },
      { label: "Pelayanan Desa", href: "/operator/layanan", icon: ClipboardList },
      { label: "Administrasi Desa", href: null, icon: Briefcase },
    ],
  },
  {
    title: "Penduduk",
    items: [
      { label: "Data Dusun", href: "/operator/data-dusun", icon: Map },
      { label: "Data Penduduk", href: "/operator/data-penduduk", icon: Users },
      { label: "Mutasi Penduduk", href: null, icon: UserMinus },
      { label: "Statistik Demografi", href: null, icon: Activity },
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
    title: "Penduduk",
    items: [
      { label: "Data Dusun", href: "/operator/data-dusun", icon: Map },
      { label: "Data Penduduk", href: "/operator/data-penduduk", icon: Users },
    ],
  },
  {
    title: "Monitoring",
    items: [
      { label: "Verifikasi Surat", href: "/monitoring/surat-keterangan", icon: CheckCircle },
      { label: "Layanan Surat", href: "/layanan/surat", icon: FileText },
    ],
  },
  {
    title: "Kelembagaan",
    items: [
      { label: "Perangkat Desa", href: "/profil-desa", icon: UserCircle },
      { label: "Agenda Desa", href: "/agenda", icon: Calendar },
      { label: "Berita & Pengumuman", href: "/berita", icon: Newspaper },
    ],
  },
];

export const sekretarisDesaMenus: MenuGroup[] = [
  {
    title: "Penduduk",
    items: [
      { label: "Data Dusun", href: "/operator/data-dusun", icon: Map },
      { label: "Data Penduduk", href: "/operator/data-penduduk", icon: Users },
    ],
  },
  {
    title: "Monitoring",
    items: [
      { label: "Verifikasi Surat", href: "/monitoring/surat-keterangan", icon: CheckCircle },
    ],
  },
  {
    title: "Kelembagaan",
    items: [
      { label: "Perangkat Desa", href: "/profil-desa", icon: UserCircle },
      { label: "Agenda Desa", href: "/agenda", icon: Calendar },
      { label: "Berita & Pengumuman", href: "/berita", icon: Newspaper },
    ],
  },
];

export const kaurKeuanganMenus: MenuGroup[] = [
  {
    title: "Keuangan",
    items: [
      { label: "Laporan Keuangan", href: "/operator/manajemen/laporan-keuangan", icon: DollarSign },
    ],
  },
  {
    title: "Kelembagaan",
    items: [
      { label: "Perangkat Desa", href: "/profil-desa", icon: UserCircle },
      { label: "Agenda Desa", href: "/agenda", icon: Calendar },
    ],
  },
];

export const petugasLayananMenus: MenuGroup[] = [
  {
    title: "Layanan",
    items: [
      { label: "Layanan Surat", href: "/layanan/surat", icon: FileText },
      { label: "Tracking Surat", href: "/layanan/surat-keterangan/status", icon: Search },
    ],
  },
  {
    title: "Penduduk",
    items: [
      { label: "Data Penduduk", href: "/operator/data-penduduk", icon: Users },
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
    default:
      return [];
  }
}

/**
 * @deprecated Gunakan getMenusByRole() untuk mendapatkan menu per-role.
 * Dipertahankan untuk backward compatibility.
 */
export const activeMenus = operatorMenus;
