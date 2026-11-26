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
  'sekretaris-desa': 'Sekretaris Desa',
  'kaur-keuangan': 'Kaur Keuangan',
  'petugas-layanan': 'Petugas Layanan',
};

/**
 * Parse berbagai format tanggal lahir (YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, atau Excel serial number seperti 33423)
 */
export function parseTanggalLahir(raw: string | number | null | undefined): Date | null {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  if (!s) return null;

  // 1. Excel serial date number (e.g., 33423 -> 1991-07-04, 17715 -> 1948-07-01)
  if (/^\d{4,6}$/.test(s)) {
    const serial = parseInt(s, 10);
    if (serial > 0 && serial < 100000) {
      const excelEpoch = Date.UTC(1899, 11, 30);
      const dt = new Date(excelEpoch + serial * 86400000);
      const year = dt.getUTCFullYear();
      if (year >= 1900 && year <= new Date().getFullYear() + 1) {
        return dt;
      }
    }
  }

  // 2. YYYY-MM-DD (atau ISO string)
  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (!isNaN(dt.getTime())) return dt;
  }

  // 3. DD-MM-YYYY atau DD/MM/YYYY
  const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const d = parseInt(dmyMatch[1], 10);
    const m = parseInt(dmyMatch[2], 10);
    const y = parseInt(dmyMatch[3], 10);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (!isNaN(dt.getTime())) return dt;
  }

  const fallback = new Date(s);
  return isNaN(fallback.getTime()) ? null : fallback;
}

/**
 * Konversi tanggal lahir ke format YYYY-MM-DD untuk <input type="date">
 */
export function toInputDateValue(raw: string | number | null | undefined): string {
  const dt = parseTanggalLahir(raw);
  if (!dt) return '';
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Format tanggal lahir ke tampilan Indonesia (contoh: 04 Juli 1991)
 */
export function formatTanggalLahir(raw: string | number | null | undefined): string {
  const dt = parseTanggalLahir(raw);
  if (!dt) return raw ? String(raw) : '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

/**
 * Hitung umur (tahun) berdasarkan tanggal lahir
 */
export function hitungUmur(raw: string | number | null | undefined): number | null {
  const dt = parseTanggalLahir(raw);
  if (!dt) return null;
  const now = new Date();
  let age = now.getFullYear() - dt.getUTCFullYear();
  const mDiff = now.getMonth() - dt.getUTCMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < dt.getUTCDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}
