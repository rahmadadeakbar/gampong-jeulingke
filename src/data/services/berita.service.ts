import { BeritaRepository } from "../repository/berita.repository";

export class BeritaService {
  static async getAllBerita() {
    return await BeritaRepository.getAllBerita();
  }

  static async getBeritaById(id: string | number) {
    return await BeritaRepository.getBeritaById(id);
  }

  static async saveBerita(payload: any) {
    try {
      return await BeritaRepository.upsertBerita(payload);
    } catch (error: any) {
      console.error("[BeritaService.saveBerita] Error:", error);
      throw new Error(error.message || "Gagal menyimpan berita");
    }
  }

  static async deleteBerita(id: string | number) {
    try {
      return await BeritaRepository.deleteBerita(id);
    } catch (error: any) {
      console.error("[BeritaService.deleteBerita] Error:", error);
      throw new Error(error.message || "Gagal menghapus berita");
    }
  }
}
