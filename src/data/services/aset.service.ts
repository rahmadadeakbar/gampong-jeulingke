import { AsetRepository } from "../repository/aset.repository";

export class AsetService {
  static async getCategories() {
    return await AsetRepository.getCategories();
  }

  static async getAssets() {
    return await AsetRepository.getAssets();
  }

  static async getHighQualityAssets() {
    return await AsetRepository.getHighQualityAssets();
  }

  static async saveCategory(id: number | null, catName: string) {
    return await AsetRepository.saveCategory(id, catName);
  }

  static async deleteCategory(id: number) {
    return await AsetRepository.deleteCategory(id);
  }

  static async saveAsset(id: string | null, payload: any) {
    return await AsetRepository.saveAsset(id, payload);
  }

  static async deleteAsset(id: string) {
    return await AsetRepository.deleteAsset(id);
  }
}
