export interface Penduduk {
  nik: string;
  nama: string;
  tglLahir: string;
  isMiskin: boolean;
  isDisabilitas: boolean;
}

// Mock Data Generation
export const generateMockData = (count: number): Penduduk[] => {
  return Array.from({ length: count }, (_, i) => ({
    nik: `3201${Math.floor(100000000000 + Math.random() * 900000000000)}`,
    nama: [
      "Ahmad Fauzi", "Siti Aminah", "Budi Santoso", "Laila Majnun", "Dedi Kurniawan", 
      "Rosa Linda", "Irfan Hakim", "Maya Saputri", "Agus Setiawan", "Indah Permata"
    ][i % 10] + (i > 10 ? ` ${String.fromCharCode(65 + (i % 26))}` : ""),
    tglLahir: `${1970 + Math.floor(Math.random() * 40)}-${String(1 + Math.floor(Math.random() * 12)).padStart(2, '0')}-${String(1 + Math.floor(Math.random() * 28)).padStart(2, '0')}`,
    isMiskin: Math.random() > 0.8,
    isDisabilitas: Math.random() > 0.95,
  }));
};

// Default export of 60 items for testing pagination
export const allData = generateMockData(60);
