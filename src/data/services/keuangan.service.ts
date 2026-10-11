import { KeuanganRepository } from "../repository/keuangan.repository";

export class KeuanganService {
  static async getAllLaporan() {
    return await KeuanganRepository.getAllLaporan();
  }

  static async saveLaporan(payload: any) {
    try {
      return await KeuanganRepository.upsertLaporan(payload);
    } catch (error: any) {
      console.error("[KeuanganService.saveLaporan] Error:", error);
      throw new Error(error.message || "Gagal menyimpan laporan keuangan");
    }
  }

  static async deleteLaporan(id: string | number) {
    try {
      return await KeuanganRepository.deleteLaporan(id);
    } catch (error: any) {
      console.error("[KeuanganService.deleteLaporan] Error:", error);
      throw new Error(error.message || "Gagal menghapus laporan keuangan");
    }
  }
}
