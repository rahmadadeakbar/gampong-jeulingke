"use server";

import { TablesService } from "@/data/services/tables.service";

export async function getTablesMetadataAction() {
  try {
    const data = await TablesService.getMetadata();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
