// Aggregat Statistik Publik Gampong
// Data dummy sementara. Ketika data real sudah tersedia di database,
// cukup ganti nilai-nilai di bawah ini atau hubungkan lewat API.

export interface StatistikDatum {
  name: string;
  value: number;
}

export const defaultMonografi = {
  totalJiwa: -1,
  kk: -1,
  lakiLaki: -1,
  perempuan: -1,
};

export const kelompokUsiaDefault: StatistikDatum[] = [
  { name: "Balita (0-5)", value: 387 },
  { name: "Anak (6-12)", value: 452 },
  { name: "Remaja (13-17)", value: 335 },
  { name: "Dewasa (18-59)", value: 1610 },
  { name: "Lansia (60+)", value: 461 },
];

export const persebaranDusunDefault: StatistikDatum[] = [
  { name: "Dusun Jeumpa", value: 1035 },
  { name: "Dusun Mesjid", value: 956 },
  { name: "Dusun Beurawe", value: 689 },
  { name: "Dusun Meurandeh", value: 565 },
];

export const agamaDefault: StatistikDatum[] = [
  { name: "Islam", value: 3188 },
  { name: "Kristen Protestan", value: 33 },
  { name: "Katolik", value: 12 },
  { name: "Budha", value: 9 },
  { name: "Hindu", value: 3 },
];

export const statusPernikahanDefault: StatistikDatum[] = [
  { name: "Belum Kawin", value: 1186 },
  { name: "Kawin", value: 1756 },
  { name: "Cerai Hidup", value: 189 },
  { name: "Cerai Mati", value: 114 },
];

export const tingkatPendidikanDefault: StatistikDatum[] = [
  { name: "Belum Sekolah", value: 463 },
  { name: "SD / Sederajat", value: 812 },
  { name: "SMP / Sederajat", value: 594 },
  { name: "SMA / Sederajat", value: 882 },
  { name: "Diploma (D1-D3)", value: 176 },
  { name: "Sarjana / Pascasarjana", value: 318 },
];

// Catatan: jumlah penderita kronis bisa tumpang tindih,
// sehingga tidak harus berjumlah sama dengan total penduduk.
export const penyakitKronisDefault: StatistikDatum[] = [
  { name: "Tidak Ada Keluhan", value: 2715 },
  { name: "Hipertensi", value: 158 },
  { name: "Diabetes Melitus", value: 96 },
  { name: "Asam Urat", value: 72 },
  { name: "Penyakit Lambung", value: 74 },
  { name: "Kolesterol", value: 63 },
  { name: "Jantung", value: 23 },
];

export const asetFasilitasDefault = {
  total: 48,
  aktif: 44,
  kondisiBaik: 41,
  detail: [
    { name: "Gedung & Sarana", value: 12 },
    { name: "Jalan & Jembatan", value: 15 },
    { name: "Air Bersih & Sanitasi", value: 9 },
    { name: "Fasilitas Ibadah", value: 4 },
    { name: "Kesehatan & Pendidikan", value: 8 },
  ],
};
