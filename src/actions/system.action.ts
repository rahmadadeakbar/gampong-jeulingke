"use server";

import { SystemService } from "@/data/services/system.service";
import { ProfileRepository } from "@/data/repository/profile-repository";

export async function getSystemConfigAction() {
  try {
    const data = await SystemService.getSystemConfigAsMap();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateSystemConfigAction(userId: string, updates: any[]) {
  try {
    if (!userId) return { success: false, error: 'Unauthorized' };
    
    const profile = await ProfileRepository.getProfileByUserId(userId);
    if (!profile || !['admin', 'operator'].includes(profile.role)) {
      return { success: false, error: 'Forbidden' };
    }

    if (!Array.isArray(updates)) {
      return { success: false, error: 'Updates must be an array' };
    }

    const upsertData = updates.map((item: any) => ({
      slug: item.slug,
      title: item.title,
      value: item.value,
      updated_by: userId,
      updated_at: new Date().toISOString()
    }));

    const data = await SystemService.saveSystemConfig(upsertData);
    return { success: true, data, message: 'Berhasil menyimpan pengaturan' };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

import { StorageService } from "@/data/services/storage.service";

export async function uploadSystemImageAction(formData: FormData) {
  try {
    const slug = formData.get('slug') as string;
    const file = formData.get('file') as File;
    
    if (!file) throw new Error("File tidak ditemukan");

    const ext = file.name.split('.').pop();
    const fileName = `${slug}-${Date.now()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    
    const publicUrl = await StorageService.uploadAndGetUrl('jlke_data_system', fileName, buffer, file.type);
    
    return { success: true, url: publicUrl, slug };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
