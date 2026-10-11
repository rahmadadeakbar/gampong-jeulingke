import { LayananRepository } from "../repository/layanan.repository";
import { StorageService } from "./storage.service";

export class LayananService {
  static async getAllLayanan() {
    return await LayananRepository.getAllLayanan();
  }

  static async getLayananByLink(link: string) {
    return await LayananRepository.getLayananByLink(link);
  }

  static async saveLayanan(payload: any, imageFormData?: FormData) {
    try {
      if (imageFormData) {
        const file = imageFormData.get('file') as File;
        if (file) {
          const ext = file.name.split('.').pop();
          const fileName = `layanan_${Date.now()}.${ext}`;
          const buffer = Buffer.from(await file.arrayBuffer());
          const imageUrl = await StorageService.uploadAndGetUrl('jlke_data_layanan', fileName, buffer, file.type);
          payload.gambar = imageUrl;
        }
      }
      return await LayananRepository.upsertLayanan(payload);
    } catch (error: any) {
      console.error("[LayananService.saveLayanan] Error:", error);
      throw new Error(error.message || "Gagal menyimpan layanan");
    }
  }

  static async deleteLayanan(id: string | number) {
    try {
      return await LayananRepository.deleteLayanan(id);
    } catch (error: any) {
      console.error("[LayananService.deleteLayanan] Error:", error);
      throw new Error(error.message || "Gagal menghapus layanan");
    }
  }
}
