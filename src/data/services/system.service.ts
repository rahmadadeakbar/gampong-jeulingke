import { SystemRepository } from "../repository/system.repository";

export class SystemService {
  /**
   * Mengambil semua konfigurasi sistem dalam bentuk key-value object
   */
  static async getSystemConfigAsMap(): Promise<Record<string, any>> {
    const data = await SystemRepository.getAllSystemData();
    const configMap: Record<string, any> = {};
    if (data && data.length > 0) {
      data.forEach((item: any) => {
        configMap[item.slug] = item;
      });
    }
    return configMap;
  }

  /**
   * Mengambil satu konfigurasi sistem
   */
  static async getSystemConfig(slug: string) {
    return await SystemRepository.getSystemBySlug(slug);
  }

  /**
   * Menyimpan konfigurasi sistem
   */
  static async saveSystemConfig(payload: any) {
    return await SystemRepository.upsertSystemData(payload);
  }

  /**
   * Mengambil semua detail desa
   */
  static async getAllDesaDetail() {
    return await SystemRepository.getAllDetailData();
  }

  /**
   * Mengambil detail desa berdasarkan slug
   */
  static async getDesaDetail(slug: string) {
    return await SystemRepository.getDetailBySlug(slug);
  }

  /**
   * Menyimpan detail desa
   */
  static async saveDesaDetail(payload: any) {
    return await SystemRepository.upsertDetailData(payload);
  }
}
