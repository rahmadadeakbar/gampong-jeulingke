export interface ProfilDesa {
  sejarah: string;
  batasWilayah: {
    utara: string;
    selatan: string;
    barat: string;
    timur: string;
  };
  dusun: string[];
  fasilitas: {
    pendidikan: { nama: string; jumlah: number }[];
    kesehatan: { nama: string; jumlah: number }[];
    ekonomi: { nama: string; jumlah: number }[];
    infrastruktur: { nama: string; kondisi: string }[];
  };
}
