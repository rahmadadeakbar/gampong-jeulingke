"use server";

import { DusunService } from "@/data/services/dusun.service";

export async function getAllDusunAction() {
  try {
    const data = await DusunService.getAllDusun();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveDusunAction(payload: any) {
  try {
    const data = await DusunService.saveDusun(payload);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteDusunAction(id: string | number) {
  try {
    const data = await DusunService.deleteDusun(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
