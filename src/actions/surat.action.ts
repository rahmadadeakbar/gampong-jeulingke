"use server";

import { DataSuratService } from "@/data/services/datasurat.service";
import { AuthService } from "@/data/services/auth.service";
import { AuthRepository } from "@/data/repository/auth-repository";
import { ProfileService } from "@/data/services/profile-service";
import { StorageService } from "@/data/services/storage.service";
import { PendudukRepository } from "@/data/repository/penduduk.repository";
import { MasterSuratService } from "@/data/services/mastersurat.service";
import { createServerClient } from "@/lib/supabase/server";
import { isAllowedAccess } from "@/data/services/datasurat.helper";
import { getDictIdByLabel, DATA_SURAT_LEVEL_DICT } from "@/libs/dictionary";

export async function submitSuratAction(payload: any) {
  try {

    if (!payload?.nik || !payload?.masterId) {
      return { success: false, error: 'NIK dan ID Surat (master) wajib diisi' };
    }

    const prefixedFileData: Record<string, any> = {};
    if (payload?.fileData) {
      for (const k of Object.keys(payload.fileData)) {
        let fileVal = payload.fileData[k];
        // If it's a base64 string, upload to storage first
        if (typeof fileVal === 'string' && fileVal.startsWith('data:')) {
          const matches = fileVal.match(/^data:([a-zA-Z0-9-+\/]+);base64,(.+)$/);
          if (matches && matches.length === 3) {
            const mimeType = matches[1];
            const base64Data = matches[2];
            const buffer = Buffer.from(base64Data, 'base64');
            // Extract a reasonable extension or default to bin
            let ext = mimeType.split('/')[1] || 'bin';
            if (ext === 'jpeg') ext = 'jpg';
            const fileName = `lampiran/${payload.nik || 'unknown'}/${Date.now()}_${k}.${ext}`;
            try {
              const url = await StorageService.uploadAndGetUrl('jlke_data_surat', fileName, buffer, mimeType);
              fileVal = url;
            } catch (err) {
              console.error(`[submitSuratAction] Gagal mengunggah file ${k}:`, err);
              // We could either fail the whole action or fallback. Let's fallback to string if upload fails, 
              // though it might still trigger fetch failed if it's too big.
            }
          }
        }
        prefixedFileData[`file_${k}`] = fileVal;
      }
    }

    const mergedField = {
      ...(payload?.fieldData || {}),
      ...(payload?.fullData || {}),
      ...prefixedFileData,
      ...(payload?.preservedData || {}),
    };

    const submitData = {
      nik: payload?.nik,
      master_id: payload?.masterId,
      created: payload?.userId,
      dusun: payload?.dusun,
      nosurat: payload?.nosurat,
      field: mergedField,
      level: payload?.level || 0
    };

    const data = await DataSuratService.submitSurat(submitData);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getStatusDataAction(userId: string) {
  try {
    if (!userId) return { success: false, error: 'Unauthorized, missing userId' };

    const profile = await ProfileService.getProfileByUserId2(userId);
    if (!profile) return { success: false, error: 'Profile not found' };

    const nik = profile.penduduk?.nik || null;

    const allData = await DataSuratService.getAllDataSurat();
    return {
      success: true,
      data: allData,
      profile: {
        role: profile.role,
        nik,
        isKadus: profile.isKadus,
        kadusDusunIds: profile.kadusDusunIds,
        penduduk: profile.penduduk,
        staff: profile.staff
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateStatusAction(payload: any) {
  try {
    const { id, level, action, userId, komentar } = payload;
    if (!userId || !id) return { success: false, error: 'Invalid parameters' };

    const profile = await ProfileService.getProfileByUserId2(userId);
    if (!profile) return { success: false, error: 'Profile not found' };

    const currentData = await DataSuratService.getDataSuratById(id);
    if (!currentData) return { success: false, error: 'Data not found' };

    const role = profile.role;
    const accessResult = isAllowedAccess(action, profile, currentData, role, level);

    if (!accessResult.success) {
      return { success: false, error: accessResult.error };
    }

    const newLevel = accessResult.newLevel;

    const updatePayload: any = { level: newLevel };
    if (action === 'komentar') updatePayload.komentar = komentar;
    // else if (action === 'setujui') { updatePayload.keuchik = komentar; updatePayload.today = komentar; }

    const data = await DataSuratService.updateSuratStatus(id, updatePayload);
    
    // Invalidate the cache for this path so the UI updates
    const { revalidatePath } = require('next/cache');
    revalidatePath('/layanan/surat-keterangan/status');
    
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// uploadFinalAction will need FormData parameter
export async function uploadFinalAction(formData: FormData) {
  try {
    const id = formData.get('id') as string;
    const file = formData.get('file') as File;
    const userId = formData.get('userId') as string;

    if (!userId || !id || !file) return { success: false, error: 'Invalid parameters' };

    const profile = await ProfileService.getProfileByUserId2(userId);
    if (!profile) return { success: false, error: 'Profile not found' };
    const currentData = await DataSuratService.getDataSuratById(id);
    if (!currentData) return { success: false, error: 'Data not found' };
    const access = isAllowedAccess('upload', profile, currentData, profile.role);
    if (!access.success) {
      return { success: false, error: access.error };
    }

    const ext = file.name.split('.').pop();
    const ymdhis = new Date().toISOString().replace(/[:.T-]/g, '').slice(0, 14);
    const fileName = `${currentData.nik}/${ymdhis}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    await StorageService.uploadAndGetUrl('jlke_data_surat', fileName, buffer, file.type);

    const data = await DataSuratService.updateSuratStatus(id, { level: getDictIdByLabel(DATA_SURAT_LEVEL_DICT, 'dicetak'), final: fileName });
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getDataSuratByIdAction(id: string | number) {
  try {
    const data = await DataSuratService.getDataSuratById(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function editSuratAction(id: string | number, payload: any) {
  try {
    if (!payload?.nik || !payload?.masterId) {
      return { success: false, error: 'NIK dan ID Surat (master) wajib diisi' };
    }

    const prefixedFileData: Record<string, any> = {};
    if (payload?.fileData) {
      for (const k of Object.keys(payload.fileData)) {
        let fileVal = payload.fileData[k];
        if (typeof fileVal === 'string' && fileVal.startsWith('data:')) {
          const matches = fileVal.match(/^data:([a-zA-Z0-9-+\/]+);base64,(.+)$/);
          if (matches && matches.length === 3) {
            const mimeType = matches[1];
            const base64Data = matches[2];
            const buffer = Buffer.from(base64Data, 'base64');
            let ext = mimeType.split('/')[1] || 'bin';
            if (ext === 'jpeg') ext = 'jpg';
            const fileName = `lampiran/${payload.nik || 'unknown'}/${Date.now()}_${k}.${ext}`;
            try {
              const url = await StorageService.uploadAndGetUrl('jlke_data_surat', fileName, buffer, mimeType);
              fileVal = url;
            } catch (err) {
              console.error(`[editSuratAction] Gagal mengunggah file ${k}:`, err);
            }
          }
        }
        prefixedFileData[`file_${k}`] = fileVal;
      }
    }

    const mergedField = {
      ...(payload?.fieldData || {}),
      ...(payload?.fullData || {}),
      ...prefixedFileData,
      ...(payload?.preservedData || {}),
    };

    const updateData = {
      nik: payload.nik,
      master_id: payload.masterId,
      dusun: payload.dusun,
      nosurat: payload.nosurat,
      field: mergedField
    };

    const data = await DataSuratService.updateSuratStatus(id, updateData);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateSuratFieldAction(id: string | number, updatedField: any, nosuratStr?: string) {
  try {
    const updateData: any = { field: updatedField };
    if (nosuratStr !== undefined) {
      updateData.nosurat = nosuratStr;
    }
    const data = await DataSuratService.updateSuratStatus(id, updateData);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
export async function genNoSuratAction(suratId: string | number, masterId: string | number) {
  try {
    const master = await MasterSuratService.getMasterSuratById(masterId.toString());
    if (!master) throw new Error("Master surat tidak ditemukan");

    const kode = master.kode || 'SRT';

    const supabase = await createServerClient();
    const now = new Date();
    const year = now.getFullYear();
    const monthNum = now.getMonth();
    const monthStr = (monthNum + 1).toString().padStart(2, '0');
    // Dapatkan surat terakhir yang memiliki nosurat untuk masterId yang sama
    // Query ini akan mengambil nomor surat dengan serial terbesar (karena kita sort by nosurat desc)
    const { data: lastSurats, error } = await supabase
      .from('jlke_data_surat')
      .select('nosurat')
      .eq('master_id', masterId)
      .not('nosurat', 'is', null)
      .order('nosurat', { ascending: false })
      .limit(1);

    if (error) throw new Error(error.message);

    let serialNum = 1;

    if (lastSurats && lastSurats.length > 0) {
      const existingNoSurat = lastSurats[0].nosurat;
      if (existingNoSurat && typeof existingNoSurat === 'string' && existingNoSurat.includes('/')) {
        const parts = existingNoSurat.split('/');
        if (parts.length >= 4) {
          const lastSerial = parseInt(parts[0], 10);
          const lastMonth = parts[1];
          const lastYear = parts[3];

          if (lastMonth === monthStr && lastYear === year.toString()) {
            if (!isNaN(lastSerial)) {
              serialNum = lastSerial + 1;
            }
          }
          // Jika bulan atau tahun berbeda, serialNum tetap 1
        }
      }
    }

    const serialStr = serialNum.toString().padStart(4, '0');

    const nosurat = `${serialStr}/${monthStr}/${kode}/${year}`;
    return { success: true, nosurat };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
