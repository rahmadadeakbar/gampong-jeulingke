"use server";

import { AsetService } from "@/data/services/aset.service";
import { StorageService } from "@/data/services/storage.service";

export async function getAsetCategoriesAction() {
  try {
    const data = await AsetService.getCategories();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getAssetsAction() {
  try {
    const data = await AsetService.getAssets();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getHighQualityAssetsAction() {
  try {
    const data = await AsetService.getHighQualityAssets();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveAsetCategoryAction(id: number | null, catName: string) {
  try {
    const data = await AsetService.saveCategory(id, catName);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteAsetCategoryAction(id: number) {
  try {
    const data = await AsetService.deleteCategory(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveAssetAction(id: string | null, payload: any, imageFormData?: FormData) {
  try {
    let imageUrl = payload.image;
    
    if (imageFormData) {
      const file = imageFormData.get('file') as File;
      if (file) {
        const ext = file.name.split('.').pop();
        const fileName = `aset-${Date.now()}.${ext}`;
        const buffer = Buffer.from(await file.arrayBuffer());
        imageUrl = await StorageService.uploadAndGetUrl('jlke_data_assets', fileName, buffer, file.type);
      }
    }

    const dataToSave = { ...payload, image: imageUrl };
    const data = await AsetService.saveAsset(id, dataToSave);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteAssetAction(id: string) {
  try {
    const data = await AsetService.deleteAsset(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
