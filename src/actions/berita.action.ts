"use server";

import { BeritaService } from "@/data/services/berita.service";
import { StorageService } from "@/data/services/storage.service";

export async function getAllBeritaAction() {
  try {
    const data = await BeritaService.getAllBerita();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getBeritaByIdAction(id: string | number) {
  try {
    const data = await BeritaService.getBeritaById(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveBeritaAction(payload: any, imageFormData?: FormData) {
  try {
    let imageUrl = payload.gambar;
    
    if (imageFormData) {
      const file = imageFormData.get('file') as File;
      if (file) {
        const ext = file.name.split('.').pop();
        const fileName = `${Date.now()}.${ext}`;
        const buffer = Buffer.from(await file.arrayBuffer());
        imageUrl = await StorageService.uploadAndGetUrl('jlke_data_berita', fileName, buffer, file.type);
      }
    }

    const dataToSave = { ...payload, gambar: imageUrl };
    delete dataToSave.image; // hapus jika terlanjur ada dari client
    
    const data = await BeritaService.saveBerita(dataToSave);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteBeritaAction(id: string | number) {
  try {
    const data = await BeritaService.deleteBerita(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
