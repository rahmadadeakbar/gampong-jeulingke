"use server";

import { MasterSuratService } from "@/data/services/mastersurat.service";
import { StorageService } from "@/data/services/storage.service";
import { AuthRepository } from "@/data/repository/auth-repository";
import { ProfileRepository } from "@/data/repository/profile-repository";
import { PendudukRepository } from "@/data/repository/penduduk.repository";

export async function getAllMasterSuratAction() {
  try {
    const data = await MasterSuratService.getAllMasterSurat();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getActiveMasterSuratForUserAction(userId?: string) {
  try {
    const finalData = await MasterSuratService.getActiveMasterSurat();
    
    let debugPayload: any = { sessionFound: !!userId };
    let filteredData = finalData;
    let pendudukData = null;

    if (userId) {
      debugPayload.userId = userId;
      const profile = await ProfileRepository.getProfileByUserId(userId);
      debugPayload.profile = profile;

      if (profile?.penduduk_id) {
        let penduduk = null;
        try {
          penduduk = await PendudukRepository.getPendudukById(profile.penduduk_id);
        } catch (err) {
          debugPayload.pendudukDataError = 'Gagal mengambil data penduduk: ' + err;
        }
        
        if (penduduk) {
          pendudukData = penduduk;
          const userGender = Number(penduduk.gender);
          const userIsWarga = Boolean(Number(penduduk.is_warga));

          filteredData = finalData.filter((master: any) => {
            const masterGender = Number(master.set_gender || 0);
            if (masterGender !== 0 && masterGender !== userGender) return false;

            const masterIsWarga = Boolean(master.is_warga);
            if (!userIsWarga && masterIsWarga) return false;

            return true;
          });
        } else {
          debugPayload.pendudukDataError = 'Data penduduk tidak ditemukan untuk ID ' + profile.penduduk_id;
        }
      } else {
        debugPayload.warning = 'Bukan Warga atau penduduk_id kosong.';
      }
    }

    return { success: true, data: filteredData, debugPayload, pendudukData };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getMasterSuratByIdAction(id: string) {
  try {
    const data = await MasterSuratService.getMasterSuratById(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveMasterSuratAction(payload: any, templateFormData?: FormData) {
  try {
    let templateUrl = payload.template;
    
    if (templateFormData) {
      const file = templateFormData.get('file') as File;
      if (file) {
        const ext = file.name.split('.').pop();
        const fileName = `${Date.now()}.${ext}`;
        const buffer = Buffer.from(await file.arrayBuffer());
        templateUrl = await StorageService.uploadAndGetUrl('jlke_surat_templates', fileName, buffer, file.type);
      }
    }

    const dataToSave = { ...payload, template: templateUrl };
    const data = await MasterSuratService.saveMasterSurat(dataToSave);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteMasterSuratAction(id: string | number) {
  try {
    const data = await MasterSuratService.deleteMasterSurat(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getPendudukColumnsAction() {
  try {
    const columns = await MasterSuratService.getPendudukColumns();
    return { success: true, columns };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
