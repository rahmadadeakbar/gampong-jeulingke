import { PejabatRepository } from "../repository/pejabat.repository";

export class PejabatService {
  static async getAllPejabat() {
    return await PejabatRepository.getAllPejabat();
  }

  static async savePejabat(payload: any) {
    try {
      return await PejabatRepository.upsertPejabat(payload);
    } catch (error: any) {
      console.error("[PejabatService.savePejabat] Error:", error);
      throw new Error(error.message || "Gagal menyimpan data pejabat");
    }
  }

  static async deletePejabat(slug: string) {
    try {
      return await PejabatRepository.deletePejabat(slug);
    } catch (error: any) {
      console.error("[PejabatService.deletePejabat] Error:", error);
      throw new Error(error.message || "Gagal menghapus data pejabat");
    }
  }
}
