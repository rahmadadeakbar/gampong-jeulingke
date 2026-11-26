"use server";

import { KeuanganService } from "@/data/services/keuangan.service";
import { StorageService } from "@/data/services/storage.service";

export async function getAllLaporanKeuanganAction() {
  try {
    const data = await KeuanganService.getAllLaporan();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveLaporanKeuanganAction(payload: any, fileFormData?: FormData) {
  try {
    let fileUrl = payload.file;
    
    if (fileFormData) {
      const file = fileFormData.get('file') as File;
      if (file) {
        const ext = file.name.split('.').pop();
        const fileName = `${Date.now()}.${ext}`;
        const buffer = Buffer.from(await file.arrayBuffer());
        fileUrl = await StorageService.uploadAndGetUrl('jlke_file_laporan_keuangan', fileName, buffer, file.type);
      }
    }

    const dataToSave = { ...payload, file: fileUrl };
    const data = await KeuanganService.saveLaporan(dataToSave);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteLaporanKeuanganAction(id: string | number) {
  try {
    const data = await KeuanganService.deleteLaporan(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

import { SystemRepository } from "@/data/repository/system.repository";

export async function getApbgConfigAction() {
  try {
    const row = await SystemRepository.getSystemBySlug('apbg_keuangan');
    if (!row || !row.value) return { success: true, data: null };
    const parsed = typeof row.value === 'string' ? JSON.parse(row.value) : row.value;
    return { success: true, data: parsed };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveApbgConfigAction(payload: any) {
  try {
    const valueStr = JSON.stringify(payload);
    await SystemRepository.upsertSystemData({
      slug: 'apbg_keuangan',
      title: 'Data APBG Gampong',
      value: valueStr,
      updated_at: new Date().toISOString()
    });
    return { success: true, data: payload };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
