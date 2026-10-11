import { DataSuratRepository } from "../repository/datasurat.repository";

export class DataSuratService {
  static async getAllDataSurat() {
    return await DataSuratRepository.getAllDataSurat();
  }

  static async getDataSuratById(id: string | number) {
    return await DataSuratRepository.getDataSuratById(id);
  }

  static async submitSurat(payload: any) {
    try {
      return await DataSuratRepository.insertDataSurat(payload);
    } catch (error: any) {
      console.error("[DataSuratService.submitSurat] Error:", error);
      throw new Error(error.message || "Gagal mensubmit pengajuan surat");
    }
  }

  static async updateSuratStatus(id: string | number, payload: any) {
    try {
      return await DataSuratRepository.updateDataSurat(id, payload);
    } catch (error: any) {
      console.error("[DataSuratService.updateSuratStatus] Error:", error);
      throw new Error(error.message || "Gagal mengupdate status surat");
    }
  }
}
