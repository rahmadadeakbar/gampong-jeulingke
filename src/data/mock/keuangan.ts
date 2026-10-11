export interface KeuanganData {
  tahun: number;
  apbgTotal: number;
  pemasukan: {
    danaDesa: number;
    alokasiDanaGampong: number;
    bagiHasilPajak: number;
    pendapatanAsliGampong: number;
  };
  pengeluaran: {
    pemerintahan: number;
    pembangunan: number;
    pembinaanKemasyarakatan: number;
    pemberdayaanMasyarakat: number;
    penanggulanganBencana: number;
  };
  berkasLaporanName: string;
}

export const defaultKeuanganData: KeuanganData = {
  tahun: 2026,
  apbgTotal: 1200000000, // Rp 1.2 Miliar
  pemasukan: {
    danaDesa: 800000000, // Rp 800 Juta
    alokasiDanaGampong: 250000000, // Rp 250 Juta
    bagiHasilPajak: 100000000, // Rp 100 Juta
    pendapatanAsliGampong: 50000000, // Rp 50 Juta
  },
  pengeluaran: {
    pemerintahan: 350000000, // Rp 350 Juta
    pembangunan: 300000000, // Rp 300 Juta
    pembinaanKemasyarakatan: 100000000, // Rp 100 Juta
    pemberdayaanMasyarakat: 80000000, // Rp 80 Juta
    penanggulanganBencana: 20000000, // Rp 20 Juta
  },
  berkasLaporanName: "Laporan_Keuangan_Jeulingke_2026.pdf",
};
