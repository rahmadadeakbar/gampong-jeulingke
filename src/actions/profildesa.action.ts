"use server";

import { SystemService } from "@/data/services/system.service";
import { StorageService } from "@/data/services/storage.service";
import { DusunService } from "@/data/services/dusun.service";
import { PejabatService } from "@/data/services/pejabat.service";
import { LayananService } from "@/data/services/layanan.service";

export async function getProfilDesaDataAction() {
  try {
    const systemMap = await SystemService.getSystemConfigAsMap();
    const [detailData, dusunData, pejabatData, allLayanan] = await Promise.all([
      SystemService.getAllDesaDetail(),
      DusunService.getAllDusun(),
      PejabatService.getAllPejabat(),
      LayananService.getAllLayanan(),
    ]);
    const layananData = allLayanan ? allLayanan.slice(0, 4) : [];

    return { 
      success: true, 
      detailData, 
      systemMap, 
      dusunData, 
      pejabatData, 
      layananData,
      allLayanan 
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveDesaDetailAction(payload: any, imageFormData?: FormData) {
  try {
    let imageUrl = payload.image;
    
    if (imageFormData) {
      const file = imageFormData.get('file') as File;
      if (file) {
        const ext = file.name.split('.').pop();
        const fileName = `${payload.slug}_${Date.now()}.${ext}`;
        const buffer = Buffer.from(await file.arrayBuffer());
        // For profil-desa usually stored in public buckets. 'gampong_public' or similar, let's use 'jlke_image_detail'
        imageUrl = await StorageService.uploadAndGetUrl('jlke_image_detail', fileName, buffer, file.type);
      }
    }

    const dataToSave = { ...payload, image: imageUrl };
    const data = await SystemService.saveDesaDetail(dataToSave);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
