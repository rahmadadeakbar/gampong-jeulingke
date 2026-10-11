import { AgendaRepository } from "../repository/agenda.repository";

export class AgendaService {
  /**
   * Mengambil semua daftar agenda desa
   */
  static async getAllAgenda() {
    return await AgendaRepository.getAllAgenda();
  }

  /**
   * Menyimpan agenda desa (Buat baru atau perbarui)
   */
  static async saveAgenda(payload: any) {
    try {
      // Data validasi atau transformasi tambahan dapat dilakukan di sini
      return await AgendaRepository.upsertAgenda(payload);
    } catch (error: any) {
      console.error("[AgendaService.saveAgenda] Error:", error);
      throw new Error(error.message || "Gagal menyimpan agenda");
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
