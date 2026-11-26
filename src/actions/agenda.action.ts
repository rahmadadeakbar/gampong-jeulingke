"use server";

import { AgendaService } from "@/data/services/agenda.service";
import { StorageService } from "@/data/services/storage.service";

export async function getAllAgendaAction() {
  try {
    const data = await AgendaService.getAllAgenda();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveAgendaAction(payload: any, imageFormData?: FormData) {
  try {
    let imageUrl = payload.image;
    
    if (imageFormData) {
      const file = imageFormData.get('file') as File;
      if (file) {
        const ext = file.name.split('.').pop();
        const fileName = `${Date.now()}.${ext}`;
        const buffer = Buffer.from(await file.arrayBuffer());
        imageUrl = await StorageService.uploadAndGetUrl('jlke_image_agenda', fileName, buffer, file.type);
      }
    }

    const dataToSave = { ...payload, image: imageUrl };
    const data = await AgendaService.saveAgenda(dataToSave);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function togglePublishAgendaAction(uid: string, isPublished: boolean) {
  try {
    const data = await AgendaService.togglePublishAgenda(uid, isPublished);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteAgendaAction(uid: string) {
  try {
    const data = await AgendaService.deleteAgenda(uid);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
