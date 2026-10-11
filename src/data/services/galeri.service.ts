import { GaleriRepository } from "../repository/galeri.repository";

export class GaleriService {
  static async getCategories() {
    return await GaleriRepository.getCategories();
  }

  static async getGalleries() {
    return await GaleriRepository.getGalleries();
  }

  static async getActiveGalleries() {
    return await GaleriRepository.getActiveGalleries();
  }

  static async saveCategory(id: number | null, catName: string) {
    return await GaleriRepository.saveCategory(id, catName);
  }

  static async deleteCategory(id: number) {
    return await GaleriRepository.deleteCategory(id);
  }

  static async saveGallery(id: string | null, payload: any) {
    return await GaleriRepository.saveGallery(id, payload);
  }

  static async deleteGallery(id: string) {
    return await GaleriRepository.deleteGallery(id);
  }
}
