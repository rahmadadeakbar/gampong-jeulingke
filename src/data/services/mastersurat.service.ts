import { MasterSuratRepository } from "../repository/mastersurat.repository";

export class MasterSuratService {
  static async getAllMasterSurat() {
    return await MasterSuratRepository.getAllMasterSurat();
  }

  static async getActiveMasterSurat() {
    return await MasterSuratRepository.getActiveMasterSurat();
  }

  static async getMasterSuratById(id: string) {
    return await MasterSuratRepository.getMasterSuratById(id);
  }

  static async saveMasterSurat(payload: any) {
    try {
      return await MasterSuratRepository.upsertMasterSurat(payload);
    } catch (error: any) {
      console.error("[MasterSuratService.saveMasterSurat] Error:", error);
      throw new Error(error.message || "Gagal menyimpan master surat");
    }
  }

  static async deleteMasterSurat(id: string | number) {
    try {
      return await MasterSuratRepository.deleteMasterSurat(id);
    } catch (error: any) {
      console.error("[MasterSuratService.deleteMasterSurat] Error:", error);
      throw new Error(error.message || "Gagal menghapus master surat");
    }
  }

  static async getPendudukColumns() {
    return await MasterSuratRepository.getPendudukColumns();
  }
}
