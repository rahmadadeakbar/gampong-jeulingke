"use server";

import { PejabatService } from "@/data/services/pejabat.service";
import { StorageService } from "@/data/services/storage.service";

export async function getAllPejabatAction() {
  try {
    const data = await PejabatService.getAllPejabat();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function savePejabatAction(payload: any, imageFormData?: FormData) {
  try {
    let photoUrl = payload.photo;
    
    if (imageFormData) {
      const file = imageFormData.get('file') as File;
      if (file) {
        const ext = file.name.split('.').pop();
        const fileName = `${Date.now()}.${ext}`;
        const buffer = Buffer.from(await file.arrayBuffer());
        photoUrl = await StorageService.uploadAndGetUrl('jlke_photo_pejabat', fileName, buffer, file.type);
      }
    }

    const dataToSave = { ...payload, photo: photoUrl };
    const data = await PejabatService.savePejabat(dataToSave);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deletePejabatAction(slug: string) {
  try {
    const data = await PejabatService.deletePejabat(slug);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
