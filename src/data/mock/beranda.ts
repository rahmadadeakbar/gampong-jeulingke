import { Users, Home, MapPinned, FileText, GraduationCap, Heart, CheckCircle, Briefcase, Info, Newspaper, Calendar, Image as ImageIcon, Phone } from 'lucide-react';

export const navigation = [
  { label: "Beranda", href: "/", icon: Home },
  { label: "Profil Desa", href: "/profil-desa", icon: Info },
  { label: "Layanan", href: "/layanan", icon: Briefcase },
  { label: "Berita", href: "/berita", icon: Newspaper },
  { label: "Agenda", href: "/agenda", icon: Calendar },
  { label: "Galeri", href: "/galeri", icon: ImageIcon },
  { label: "Kontak", href: "/kontak", icon: Phone },
];

export const desaInfo = {
  name: "Gampong Jeulingke",
  fullName: "Gampong Jeulingke",
  motto: "Desa Maju, Digital, dan Bersatu",
  kecamatan: "Syiah Kuala",
  kota: "Banda Aceh",
  alamat: "Jl. Mesjid lr. Jeumpa No. 7",
  kodePOS: "6303024",
  telepon: "(0651) 6303024",
  email: "gampong.jeulingke@bandaaceh.go.id",
  website: "gampongjeulingke.bandaaceh.go.id",
};

export const jamKantor = [
  { hari: "Senin - Jumat", jam: "08:00 - 16:00" },
  { hari: "Sabtu", jam: "08:00 - 12:00" },
  { hari: "Minggu & Libur Nasional", jam: "Tutup" },
];

export const heroContent = {
  title: "Gampong Jeulingke",
  subtitle: "Desa Digital yang Maju, Transparan, dan Berdaya",
  description:
    "Portal informasi resmi Gampong Jeulingke menyediakan layanan publik berkualitas, transparan, dan mudah diakses oleh seluruh masyarakat desa.",
};

export const profileStats = [
  { icon: Users, label: "Jumlah Penduduk", value: "3.245", subtitle: "jiwa" },
  { icon: Home, label: "Kepala Keluarga", value: "812", subtitle: "KK" },
  { icon: MapPinned, label: "Dusun", value: "4", subtitle: "dusun" },
  { icon: FileText, label: "RT/RW", value: "16/4", subtitle: "unit" },
  { icon: GraduationCap, label: "SD Negeri", value: "2", subtitle: "sekolah" },
  { icon: Heart, label: "Posyandu", value: "6", subtitle: "unit" },
];

export const mainServices = [
  {
    title: "Surat Keterangan",
    description: "Layanan administrasi surat keterangan untuk keperluan warga",
    icon: FileText,
  },
  {
    title: "Bantuan Sosial",
    description: "Informasi dan pendaftaran program bantuan sosial desa",
    icon: Heart,
  },
  {
    title: "Perizinan",
    description: "Layanan perizinan usaha dan kegiatan masyarakat",
    icon: CheckCircle,
  },
  {
    title: "Kesehatan",
    description: "Program kesehatan masyarakat dan data posyandu",
    icon: Heart,
  },
  {
    title: "Pendidikan",
    description: "Program pendidikan dan beasiswa untuk anak desa",
    icon: GraduationCap,
  },
  {
    title: "Pemberdayaan UMKM",
    description: "Program pengembangan usaha mikro, kecil, menengah",
    icon: Briefcase,
  },
];

export const newsItems = [
  {
    title: "Peluncuran Portal Informasi Gampong Jeulingke Resmi",
    excerpt:
      "Portal informasi digital diluncurkan untuk meningkatkan transparansi dan aksesibilitas layanan publik kepada masyarakat.",
    category: "Berita Utama",
    date: "22 Apr 2026",
  },
  {
    title: "Program Pemberdayaan UMKM Dimulai Bulan Mei",
    excerpt:
      "Program pelatihan gratis dan bantuan modal untuk mendukung pengusaha lokal Gampong Jeulingke.",
    category: "Program",
    date: "20 Apr 2026",
  },
  {
    title: "Rapat Musyawarah Perencanaan Pembangunan Desa Tahun 2026",
    excerpt:
      "Rapat bersama aparatur desa, tokoh masyarakat untuk merencanakan pembangunan infrastruktur desa.",
    category: "Pemerintahan",
    date: "18 Apr 2026",
  },
];

export const mockAgendaItems = [
  {
    date: "26 Apr 2026",
    title: "Rapat Koordinasi Aparatur Desa",
    time: "09:00 - 11:00",
    location: "Kantor Keuchik",
    description: "Rapat rutin koordinasi aparatur desa membahas program bulanan dan evaluasi kegiatan minggu sebelumnya.",
  },
  {
    date: "28 Apr 2026",
    title: "Kegiatan Posyandu Balita Bulan April",
    time: "08:00 - 12:00",
    location: "Rumah Kreatif Ibu",
    description: "Penimbangan balita, pemberian imunisasi rutin bulanan, dan konsultasi kesehatan ibu dan anak.",
  },
  {
    date: "02 Mei 2026",
    title: "Patroli Keamanan Malam Bersama Warga",
    time: "20:00 - 22:00",
    location: "Wilayah Gampong",
    description: "Kegiatan rutin patroli keamanan untuk menjaga ketentraman dan ketertiban di wilayah gampong.",
  },
  {
    date: "05 Mei 2026",
    title: "Pelatihan UMKM Pengolahan Hasil Pertanian",
    time: "13:00 - 16:00",
    location: "Kantor Keuchik",
    description: "Pelatihan gratis pengolahan hasil pertanian untuk pengusaha lokal dengan instruktur berpengalaman.",
  },
  {
    date: "08 Mei 2026",
    title: "Pengajian dan Ceramah Agama Rutin",
    time: "19:00 - 20:30",
    location: "Mesjid Gampong",
    description: "Kegiatan pengajian dan ceramah agama bulanan untuk warga dengan pembicara tamu yang berpengetahuan.",
  },
  {
    date: "12 Mei 2026",
    title: "Kunjungan Pemeriksaan Kesehatan Ibu Hamil",
    time: "10:00 - 13:00",
    location: "Kantor Keuchik",
    description: "Pemeriksaan kesehatan gratis untuk ibu hamil oleh bidan desa termasuk konsultasi dan penyuluhan.",
  },
];

export const mockGalleryItems = [
  { title: "Kantor Keuchik", category: "Infrastruktur", description: "Gedung kantor keuchik yang berfungsi sebagai pusat administrasi desa." },
  { title: "Mesjid Jeulingke", category: "Keagamaan", description: "Masjid utama desa sebagai pusat kegiatan spiritual masyarakat." },
  { title: "Lapangan Desa", category: "Olahraga", description: "Lapangan serbaguna untuk kegiatan olahraga dan acara desa." },
  { title: "Taman Bermain Anak", category: "Fasilitas Umum", description: "Taman bermain yang aman untuk anak-anak di desa." },
  { title: "Jalan Desa", category: "Infrastruktur", description: "Jalan desa yang telah diperbaiki untuk kemudahan akses warga." },
  { title: "Sarana Kesehatan", category: "Kesehatan", description: "Posyandu dan sarana kesehatan dasar untuk layanan kesehatan warga." },
  { title: "Perpustakaan Desa", category: "Pendidikan", description: "Perpustakaan desa untuk mendukung akses warga terhadap informasi dan pengetahuan." },
  { title: "Pasar Desa", category: "Ekonomi", description: "Pasar tradisional sebagai pusat transaksi ekonomi lokal masyarakat." },
  { title: "Gudang Penyimpanan", category: "Infrastruktur", description: "Gudang penyimpanan untuk kebutuhan logistik desa." },
];
