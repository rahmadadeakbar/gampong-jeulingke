import { TablesRepository } from "../repository/tables.repository";

export class TablesService {
  static async getMetadata() {
    try {
      const tables = await TablesRepository.getTablesMetadata();
      const buckets = await TablesRepository.getBucketsMetadata();
      return { tables: tables || [], buckets: buckets || [] };
    } catch (error: any) {
      console.error("[TablesService.getMetadata] Error:", error);
      throw new Error(error.message || "Gagal mengambil metadata tabel");
    }
  }
}
