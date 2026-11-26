import { AgendaRepository } from "../repository/agenda.repository";

export class AgendaService {
  /**
   * Mengambil semua daftar agenda desa
   */
  static async getAllAgenda() {
    return await AgendaRepository.getAllAgenda();
  }

  /**
   * Mengambil satu agenda berdasarkan uid
   */
  static async getAgendaByUid(uid: string) {
    return await AgendaRepository.getAgendaByUid(uid);
  }

  /**
   * Menyimpan agenda desa (Buat baru atau perbarui)
   */
  static async saveAgenda(payload: any) {
    try {
      return await AgendaRepository.upsertAgenda(payload);
    } catch (error: any) {
      console.error("[AgendaService.saveAgenda] Error:", error);
      throw new Error(error.message || "Gagal menyimpan agenda");
    }
  }

  /**
   * Mengubah status publikasi agenda (Publish ke Beranda vs Unpublish / Internal)
   */
  static async togglePublishAgenda(uid: string, isPublished: boolean) {
    try {
      return await AgendaRepository.togglePublishAgenda(uid, isPublished);
    } catch (error: any) {
      console.error("[AgendaService.togglePublishAgenda] Error:", error);
      throw new Error(error.message || "Gagal mengubah status publikasi agenda");
    }
  }

  /**
   * Menghapus agenda desa
   */
  static async deleteAgenda(uid: string) {
    try {
      return await AgendaRepository.deleteAgenda(uid);
    } catch (error: any) {
      console.error("[AgendaService.deleteAgenda] Error:", error);
      throw new Error(error.message || "Gagal menghapus agenda");
    }
  }
}
