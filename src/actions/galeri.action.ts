"use server";

import { GaleriService } from "@/data/services/galeri.service";
import { StorageService } from "@/data/services/storage.service";

export async function getGaleriCategoriesAction() {
  try {
    const data = await GaleriService.getCategories();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getGalleriesAction() {
  try {
    const data = await GaleriService.getGalleries();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getActiveGalleriesAction() {
  try {
    const data = await GaleriService.getActiveGalleries();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveGaleriCategoryAction(id: number | null, catName: string) {
  try {
    const data = await GaleriService.saveCategory(id, catName);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteGaleriCategoryAction(id: number) {
  try {
    const data = await GaleriService.deleteCategory(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveGalleryAction(id: string | null, payload: any, imageFormData?: FormData) {
  try {
    let imageUrl = payload.image;
    
    if (imageFormData) {
      const file = imageFormData.get('file') as File;
      if (file) {
        const ext = file.name.split('.').pop();
        const fileName = `galeri-${Date.now()}.${ext}`;
        const buffer = Buffer.from(await file.arrayBuffer());
        imageUrl = await StorageService.uploadAndGetUrl('jlke_data_galleries', fileName, buffer, file.type);
      }
    }

    const dataToSave = { ...payload, image: imageUrl };
    
    // Fix schema mismatch: payload uses 'date', db uses 'tgl_keg'
    if ('date' in dataToSave) {
      dataToSave.tgl_keg = dataToSave.date;
      delete dataToSave.date;
    }

    const data = await GaleriService.saveGallery(id, dataToSave);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteGalleryAction(id: string) {
  try {
    const data = await GaleriService.deleteGallery(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
