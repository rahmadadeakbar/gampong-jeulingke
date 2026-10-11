"use server";

import { LayananService } from "@/data/services/layanan.service";

export async function getAllLayananAction() {
  try {
    const data = await LayananService.getAllLayanan();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getLayananByLinkAction(link: string) {
  try {
    const data = await LayananService.getLayananByLink(link);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveLayananAction(payload: any, imageFormData?: FormData) {
  try {
    const data = await LayananService.saveLayanan(payload, imageFormData);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteLayananAction(id: string | number) {
  try {
    const data = await LayananService.deleteLayanan(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
