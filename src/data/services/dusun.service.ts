import { DusunRepository } from "../repository/dusun.repository";

export class DusunService {
  static async getAllDusun() {
    return await DusunRepository.getAllDusun();
  }

  static async saveDusun(payload: any) {
    try {
      return await DusunRepository.upsertDusun(payload);
    } catch (error: any) {
      console.error("[DusunService.saveDusun] Error:", error);
      throw new Error(error.message || "Gagal menyimpan data dusun");
    }
  }

  static async deleteDusun(id: string | number) {
    try {
      return await DusunRepository.deleteDusun(id);
    } catch (error: any) {
      console.error("[DusunService.deleteDusun] Error:", error);
      throw new Error(error.message || "Gagal menghapus data dusun");
    }
  }
}
