// Master Dictionary untuk Atribut Kependudukan
// Sesuai dengan spesifikasi Gampong Digital Blueprint

export const GENDER_DICT: Record<number, string> = {
  1: 'Laki-laki',
  2: 'Perempuan',
};

export const STATUS_KAWIN_DICT: Record<number, string> = {
  0: 'Belum Kawin',
  1: 'Kawin',
  2: 'Cerai Hidup',
  3: 'Cerai Mati',
};

export const AKTA_DICT: Record<number, string> = {
  0: 'Tidak Ada',
  1: 'Ada',
};

export const KLAIN_FSK_DICT: Record<number, string> = {
  0: 'Tidak Ada',
  1: 'Ada',
};

export const PNYDNG_CCT_DICT: Record<number, string> = {
  0: 'Tidak Ada',
  1: 'Ada',
};

export const AGAMA_DICT: Record<number, string> = {
  1: 'Islam',
  2: 'Kristen',
  3: 'Hindu',
  4: 'Budha',
  5: 'Katolik',
  6: 'Konghucu',
};

export const PDDK_AKHIR_DICT: Record<number, string> = {
  0: 'Tidak Bersekolah',
  1: 'Lulus SD / Sederajat',
  2: 'Lulus SMP / Sederajat',
  3: 'Lulus SMA / Sederajat',
  4: 'Diploma (D1-D4)',
  5: 'Sarjana (S1)',
  6: 'Magister (S2) / Doktor (S3)',
  7: 'Profesor',
};

export const IS_WARGA_DICT: Record<number, string> = {
  0: 'Bukan Warga / Titipan',
  1: 'Warga Terdaftar',
};

export const DATA_SURAT_LEVEL_DICT: Record<number, string> = {
  0: 'Draft',
  1: 'Verifikasi Kadus',
  2: 'Proses',
  3: 'Dibatalkan',
  4: 'Disetujui',
  5: 'Dicetak',
  6: 'Diambil'
};

/**
 * Helper function to safely get dictionary label
 */
export function getDictLabel(dict: Record<number, string>, key: number | string | null | undefined): string {
  if (key === null || key === undefined || key === '') return '-';
  const parsedKey = typeof key === 'string' ? parseInt(key, 10) : key;
  return dict[parsedKey] || '-';
}

/**
 * Helper function to generate options array from dictionary
 */
export function getDictOptions(dict: Record<number, string>): { value: number; label: string }[] {
  return Object.entries(dict).map(([value, label]) => ({
    value: Number(value),
    label,
  }));
}

/**
 * Helper function to get dictionary ID by label
 */
export function getDictIdByLabel(dict: Record<number, string>, label: string): number | null {
  const searchLabel = label.toLowerCase();
  const entry = Object.entries(dict).find(([, val]) => val.toLowerCase() === searchLabel);
  return entry ? Number(entry[0]) : null;
}

export const KATEGORI_GALERI_OPTIONS = [
  { value: 'kegiatan', label: 'Kegiatan' },
  { value: 'fasilitas', label: 'Fasilitas' },
  { value: 'keagamaan', label: 'Keagamaan' },
  { value: 'pembangunan', label: 'Pembangunan' },
  { value: 'umum', label: 'Umum' },
];

export const KELOMPOK_USIA_DICT: Record<string, string> = {
  'balita': '0-5 tahun',
  'anak': '6-12 tahun',
  'remaja': '13-17 tahun',
  'dewasa': '18-59 tahun',
  'lansia': '60 tahun lebih',
};

export const ROLE_DICT: Record<string, string> = {
  'warga': 'Warga',
  'operator': 'Operator',
  'administrator': 'Administrator / Admin',
  'kepala-desa': 'Kepala Desa',
};
