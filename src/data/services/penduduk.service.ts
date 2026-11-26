import { PendudukRepository } from "../repository/penduduk.repository";

export class PendudukService {
  static async getAllPenduduk() {
    return await PendudukRepository.getAllPenduduk();
  }

  static async getPendudukPaginated(
    page: number,
    limit: number,
    searchQuery: string = '',
    dusunFilter: string = 'all',
    kategoriFilter: string = 'all'
  ) {
    return await PendudukRepository.getPendudukPaginated(page, limit, searchQuery, dusunFilter, kategoriFilter);
  }

  static async getPendudukByNik(nik: string) {
    return await PendudukRepository.getPendudukByNik(nik);
  }

  static async getPendudukById(id: string) {
    return await PendudukRepository.getPendudukById(id);
  }

  static async savePenduduk(payload: any) {
    try {
      return await PendudukRepository.upsertPenduduk(payload);
    } catch (error: any) {
      console.error("[PendudukService.savePenduduk] Error:", error);
      throw new Error(error.message || "Gagal menyimpan data penduduk");
    }
  }

  static async updatePendudukFlag(id: string, field: 'pnydng_cct' | 'is_miskin', value: number) {
    try {
      return await PendudukRepository.updatePendudukFlag(id, field, value);
    } catch (error: any) {
      console.error("[PendudukService.updatePendudukFlag] Error:", error);
      throw new Error(error.message || "Gagal memperbarui status penduduk");
    }
  }

  static async saveBulkPenduduk(payload: any[]) {
    try {
      const uniquePayloadMap = new Map();
      for (const item of payload) {
        if (item.nik) {
          uniquePayloadMap.set(item.nik, item);
        }
      }
      const uniquePayload = Array.from(uniquePayloadMap.values());

      return await PendudukRepository.upsertBulkPenduduk(uniquePayload);
    } catch (error: any) {
      console.error("[PendudukService.saveBulkPenduduk] Error:", error);
      throw new Error(error.message || "Gagal menyimpan data masal penduduk");
    }
  }

  static async deletePenduduk(id: string | number) {
    try {
      return await PendudukRepository.deletePenduduk(id);
    } catch (error: any) {
      console.error("[PendudukService.deletePenduduk] Error:", error);
      throw new Error(error.message || "Gagal menghapus data penduduk");
    }
  }
}
