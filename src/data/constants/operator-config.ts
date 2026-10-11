import { desaInfo, heroContent } from '@/data/mock/beranda';

export interface DataItem {
  id: string;
  title?: string;
  subtitle?: string;
  description?: string;
  content?: string;
  date?: string;
  category?: string;
  location?: string;
  image?: string;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  hours?: string;
  time?: string;
  excerpt?: string;
}

export interface DataSection {
  key: string;
  label: string;
  iconName: string;
  fields: string[];
  defaultData: DataItem;
}

export const dataSectionsConfig: DataSection[] = [
  {
    key: 'beranda',
    label: 'Beranda',
    iconName: 'FileText',
    fields: ['title', 'subtitle', 'description'],
    defaultData: {
      id: 'beranda-1',
      title: heroContent.title,
      subtitle: heroContent.subtitle,
      description: heroContent.description,
    },
  },
  {
    key: 'layanan',
    label: 'Layanan',
    iconName: 'Briefcase',
    fields: ['title', 'description'],
    defaultData: {
      id: `layanan-new`,
      title: '',
      description: '',
    },
  },
  {
    key: 'berita',
    label: 'Berita',
    iconName: 'FileText',
    fields: ['title', 'excerpt', 'content', 'category', 'date'],
    defaultData: {
      id: `berita-new`,
      title: '',
      excerpt: '',
      content: '',
      category: 'Berita Umum',
      date: new Date().toLocaleDateString('id-ID'),
    },
  },
  {
    key: 'agenda',
    label: 'Agenda',
    iconName: 'Calendar',
    fields: ['title', 'date', 'time', 'location', 'description'],
    defaultData: {
      id: `agenda-new`,
      title: '',
      date: '',
      time: '09:00',
      location: '',
      description: '',
    },
  },
  {
    key: 'galeri',
    label: 'Galeri',
    iconName: 'MapPin',
    fields: ['title', 'category', 'description'],
    defaultData: {
      id: `galeri-new`,
      title: '',
      category: 'Kegiatan',
      description: '',
    },
  },
  {
    key: 'kontak',
    label: 'Kontak',
    iconName: 'Phone',
    fields: ['name', 'phone', 'email', 'address'],
    defaultData: {
      id: 'kontak-1',
      name: desaInfo.name,
      phone: desaInfo.telepon,
      email: desaInfo.email,
      address: desaInfo.alamat,
    },
  },
  {
    key: 'tentang',
    label: 'Tentang',
    iconName: 'FileText',
    fields: ['title', 'description', 'content'],
    defaultData: {
      id: 'tentang-1',
      title: desaInfo.fullName,
      description: desaInfo.motto,
      content: `Lokasi: ${desaInfo.alamat}, ${desaInfo.kecamatan}, ${desaInfo.kota}`,
    },
  },
];

export const systemInfoFields = [
  { slug: 'logo', label: 'Logo Gampong', type: 'file' },
  { slug: 'nopict', label: 'Gambar Default (No Picture)', type: 'file' },
  { slug: 'title', label: 'Judul Website', type: 'text' },
  { slug: 'subtitle', label: 'Sub-judul Website', type: 'text' },
  { slug: 'label', label: 'Label/Slogan', type: 'text' },
  { slug: 'email', label: 'Email Gampong', type: 'email' },
  { slug: 'telp', label: 'Nomor Telepon (Kantor)', type: 'text' },
  { slug: 'whatsapp', label: 'Nomor WhatsApp', type: 'text' },
  { slug: 'website', label: 'Website Resmi', type: 'text' },
  { slug: 'alamat', label: 'Alamat Lengkap', type: 'textarea' },
  { slug: 'deskripsi', label: 'Deskripsi Gampong', type: 'html' },
  { slug: 'visi', label: 'Visi Gampong', type: 'html' },
  { slug: 'misi', label: 'Misi Gampong (HTML list)', type: 'html' },
];
