export interface AgendaItem {
  id: string;
  date: string;
  title: string;
  time: string;
  tempat: string;
  deskripsi: string;
}

export const defaultAgendaItems: AgendaItem[] = [
  {
    id: "A-1",
    date: "26 Apr 2026",
    title: "Rapat Koordinasi Aparatur Desa",
    time: "09:00 - 11:00",
    tempat: "Kantor Keuchik",
    deskripsi: "Rapat rutin koordinasi aparatur desa membahas program bulanan dan evaluasi kegiatan minggu sebelumnya.",
  },
  {
    id: "A-2",
    date: "28 Apr 2026",
    title: "Kegiatan Posyandu Balita Bulan April",
    time: "08:00 - 12:00",
    tempat: "Rumah Kreatif Ibu",
    deskripsi: "Penimbangan balita, pemberian imunisasi rutin bulanan, dan konsultasi kesehatan ibu dan anak.",
  },
  {
    id: "A-3",
    date: "02 Mei 2026",
    title: "Patroli Keamanan Malam Bersama Warga",
    time: "20:00 - 22:00",
    tempat: "Wilayah Gampong",
    deskripsi: "Kegiatan rutin patroli keamanan untuk menjaga ketentraman dan ketertiban di wilayah gampong.",
  },
  {
    id: "A-4",
    date: "05 Mei 2026",
    title: "Pelatihan UMKM Pengolahan Hasil Pertanian",
    time: "13:00 - 16:00",
    tempat: "Kantor Keuchik",
    deskripsi: "Pelatihan gratis pengolahan hasil pertanian untuk pengusaha lokal dengan instruktur berpengalaman.",
  },
  {
    id: "A-5",
    date: "08 Mei 2026",
    title: "Pengajian dan Ceramah Agama Rutin",
    time: "19:00 - 20:30",
    tempat: "Mesjid Gampong",
    deskripsi: "Kegiatan pengajian dan ceramah agama bulanan untuk warga dengan pembicara tamu yang berpengetahuan.",
  },
  {
    id: "A-6",
    date: "12 Mei 2026",
    title: "Kunjungan Pemeriksaan Kesehatan Ibu Hamil",
    time: "10:00 - 13:00",
    tempat: "Kantor Keuchik",
    deskripsi: "Pemeriksaan kesehatan gratis untuk ibu hamil oleh bidan desa termasuk konsultasi dan penyuluhan.",
  },
];
