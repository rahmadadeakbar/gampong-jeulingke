"use server";

import fs from 'fs';
import path from 'path';
import { DataSuratService } from "@/data/services/datasurat.service";
import { AuthService } from "@/data/services/auth.service";
import { AuthRepository } from "@/data/repository/auth-repository";
import { ProfileService } from "@/data/services/profile-service";
import { StorageService } from "@/data/services/storage.service";
import { StorageRepository } from "@/data/repository/storage.repository";
import { PendudukRepository } from "@/data/repository/penduduk.repository";
import { MasterSuratService } from "@/data/services/mastersurat.service";
import { createServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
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

    let safeDusun = payload?.dusun || null;
    if (safeDusun) {
      const { data: matchedDusun } = await supabaseAdmin
        .from('jlke_dusun')
        .select('id')
        .eq('id', safeDusun)
        .maybeSingle();
      if (!matchedDusun) {
        safeDusun = null;
      }
    }

    const submitData = {
      nik: payload?.nik,
      master_id: payload?.masterId,
      created: payload?.userId,
      dusun: safeDusun,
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
    console.error("[getStatusDataAction] Error occurred:", error);
    return { success: false, error: error?.message || 'Gagal memuat status data' };
  }
}

export async function getAllDataSuratAction() {
  try {
    const allData = await DataSuratService.getAllDataSurat();
    return { success: true, data: allData || [] };
  } catch (error: any) {
    console.error("[getAllDataSuratAction] Error occurred:", error);
    return { success: false, error: error?.message || 'Gagal memuat data surat' };
  }
}

export async function updateStatusAction(payload: any) {
  try {
    let { id, level, action, userId, komentar } = payload;
    if (!id) return { success: false, error: 'ID permohonan wajib diisi' };

    if (!userId) {
      try {
        const supabase = await createServerClient();
        const { data: { user } } = await supabase.auth.getUser();
        userId = user?.id;
      } catch (e) {
        // ignore
      }
    }

    if (!userId) return { success: false, error: 'Unauthorized: sesi pengguna tidak valid' };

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

/**
 * Menyimpan gambar tanda tangan Keuchik ke bucket jlke_data_surat sebagai 'tandatangan.png'.
 * Hanya bisa diakses oleh role kepala-desa.
 */
export async function saveTandatanganAction(formData: FormData) {
  try {
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: 'Unauthorized: Harap login terlebih dahulu' };
    }

    const { data: profile } = await supabase
      .from('jlke_profiles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (profile?.role !== 'kepala-desa') {
      return { success: false, error: 'Akses ditolak: Hanya Kepala Desa yang berhak menyimpan tanda tangan' };
    }

    const file = formData.get('file') as File;
    if (!file) {
      return { success: false, error: 'File tanda tangan tidak ditemukan' };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const publicUrl = await StorageService.uploadAndGetUrl('jlke_data_surat', 'tandatangan.png', buffer, 'image/png');

    return { success: true, url: publicUrl };
  } catch (error: any) {
    console.error('Error in saveTandatanganAction:', error);
    return { success: false, error: error.message || 'Gagal menyimpan tanda tangan' };
  }
}

/**
 * Mengambil status dan URL tanda tangan Keuchik yang tersimpan di bucket jlke_data_surat.
 */
export async function getTandatanganStatusAction() {
  try {
    const publicUrl = StorageRepository.getPublicUrl('jlke_data_surat', 'tandatangan.png');
    const supabase = await createServerClient();
    const { data, error } = await supabase.storage.from('jlke_data_surat').list('', { search: 'tandatangan.png' });
    const exists = !error && data && data.some(f => f.name === 'tandatangan.png');
    return { success: true, exists: !!exists, url: exists ? publicUrl : null };
  } catch (error: any) {
    return { success: false, exists: false, error: error.message };
  }
}

/**
 * Server Action untuk "suraservice:bulk auto download":
 * Mengambil semua data surat dari server menggunakan RLS selain level 3 (batal) dan 6 (diambil).
 */
export async function getSuratBulkDownloadAction(userContext?: { userId?: string; email?: string }) {
  try {
    const supabase = await createServerClient();
    let user: any = null;
    try {
      const { data: userData } = await supabase.auth.getUser();
      user = userData?.user;
    } catch (e) {
      // ignore
    }

    if (!user) {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        user = sessionData?.session?.user;
      } catch (e) {
        // ignore
      }
    }

    let profile: any = null;
    if (user?.id) {
      profile = await ProfileService.getProfileByUserId2(user.id);
    }

    // Fallback menggunakan userContext jika session cookie belum siap
    if (!profile && userContext?.userId) {
      profile = await ProfileService.getProfileByUserId2(userContext.userId);
    }
    if (!profile && userContext?.email) {
      profile = await ProfileService.getProfileByEmail2(userContext.email);
    }

    if (!profile) {
      return { success: false, error: 'Unauthorized: sesi login tidak ditemukan' };
    }

    const role = profile.role;
    const nik = profile.penduduk?.nik || null;
    const isKadus = profile.isKadus;
    const kadusDusunIds = profile.kadusDusunIds || [];

    const client = supabaseAdmin;
    let query = client
      .from('jlke_data_surat')
      .select(`
        *,
        master:master_id (
          title,
          template
        ),
        dusun_detail:dusun (
          nama
        )
      `)
      .not('level', 'in', '(3,6)')
      .order('created_at', { ascending: false });

    // Filter RLS: operator/admin bisa akses semua, kadus sesuai dusun/nik, warga hanya NIK sendiri
    if (['operator', 'admin', 'administrator', 'kepala-desa'].includes(role)) {
      // Akses semua data selain level 3 & 6
    } else if (isKadus && nik) {
      query = query.or(`nik.eq.${nik},dusun.in.(${kadusDusunIds.join(',')})`);
    } else if (nik) {
      query = query.eq('nik', nik);
    } else {
      return { success: true, data: [] };
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return { success: true, data: data || [] };
  } catch (error: any) {
    console.error('[getSuratBulkDownloadAction] Error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Server Action untuk "suraservice:bulk auto upload":
 * Mengunggah data IndexedDB local_data_surat dengan id > 0 ke server.
 * Hanya mengupdate nilai di server jika nilai update_date data local yang diunggah lebih baru.
 */
export async function syncSuratBulkUploadAction(localItems: any[], userContext?: { userId?: string; email?: string }) {
  try {
    const supabase = await createServerClient();
    let user: any = null;
    try {
      const { data: userData } = await supabase.auth.getUser();
      user = userData?.user;
    } catch (e) {
      // ignore
    }

    if (!user) {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        user = sessionData?.session?.user;
      } catch (e) {
        // ignore
      }
    }

    let profile: any = null;
    if (user?.id) {
      profile = await ProfileService.getProfileByUserId2(user.id);
    }

    // Fallback menggunakan userContext jika session cookie belum siap
    if (!profile && userContext?.userId) {
      profile = await ProfileService.getProfileByUserId2(userContext.userId);
    }
    if (!profile && userContext?.email) {
      profile = await ProfileService.getProfileByEmail2(userContext.email);
    }

    if (!profile) {
      return { success: false, error: 'Unauthorized: sesi login tidak ditemukan' };
    }

    if (!Array.isArray(localItems) || localItems.length === 0) {
      return { success: true, updatedIds: [], insertedIds: [], skippedIds: [] };
    }

    const updatedIds: number[] = [];
    const insertedIds: { oldId: number; newId: number; update_datetime?: string }[] = [];
    const skippedIds: number[] = [];
    const updatedRecords: { id: number; update_datetime: string }[] = [];
    const alignedRecords: { id: number; update_datetime: string }[] = [];
    const client = supabaseAdmin;

    // Cache daftar ID dusun yang valid dari database untuk mencegah pelanggaran Foreign Key jlke_data_surat_dusun_fkey
    const { data: validDusunRows } = await client.from('jlke_dusun').select('id');
    const validDusunIds = new Set((validDusunRows || []).map((d: any) => String(d.id)));

    for (const item of localItems) {
      const id = Number(item.id);
      if (!id || id <= 0) continue;

      // Validasi dusun id: jika tidak ada di tabel jlke_dusun, set null agar tidak memicu error 23503 FK constraint
      const safeDusun = item.dusun && validDusunIds.has(String(item.dusun)) ? item.dusun : null;

      // Ambil data server saat ini untuk membandingkan update_date
      const { data: serverRow, error: fetchErr } = await client
        .from('jlke_data_surat')
        .select('*')
        .eq('id', id)
        .single();

      if (fetchErr || !serverRow) {
        // Data surat belum ada di server (dibuat offline) -> coba INSERT ke server
        try {
          const insertPayload: any = {
            nik: item.nik || profile.penduduk?.nik || '',
            master_id: Number(item.master_id ?? item.masterId ?? 1),
            created: item.created || item.userId || profile.user_id,
            field: item.field || item.fieldData || {},
            level: item.level !== undefined ? Number(item.level) : 0,
            update_datetime: new Date().toISOString()
          };
          if (safeDusun) insertPayload.dusun = safeDusun;
          if (item.nosurat) insertPayload.nosurat = item.nosurat;
          if (item.komentar) insertPayload.komentar = item.komentar;

          const { data: inserted, error: insertErr } = await client
            .from('jlke_data_surat')
            .insert(insertPayload)
            .select()
            .single();

          if (!insertErr && inserted) {
            insertedIds.push({
              oldId: id,
              newId: inserted.id,
              update_datetime: inserted.update_datetime || insertPayload.update_datetime
            });
          } else {
            console.error(`[syncSuratBulkUploadAction] Gagal insert item offline ID ${id}:`, insertErr);
            skippedIds.push(id);
          }
        } catch (e) {
          skippedIds.push(id);
        }
        continue;
      }

      // Hitung timestamp update_date server vs local
      const serverDate = new Date(serverRow.update_datetime || serverRow.updated_at || serverRow.update_date || serverRow.created_at || 0).getTime();
      const localDate = new Date(item.update_datetime || item.updated_at || item.update_date || item.created_at || 0).getTime();

      // Tulis log sinkronisasi ke file
      /*
      try {
        const logFilePath = path.join(process.cwd(), 'sync_surat_bulk_upload.log');
        const logSeparator = '='.repeat(80);
        fs.appendFileSync(logFilePath, [
          logSeparator,
          `TIMESTAMP: ${new Date().toISOString()} | ID: ${id}`,
          `1. DATA YANG DIUPLOAD (item):`,
          JSON.stringify(item, null, 2),
          `2. DATA SERVER (serverRow):`,
          JSON.stringify(serverRow, null, 2),
          `3. localDate:`,
          JSON.stringify(localDate, null, 2),
          `4. serverDate:`,
          JSON.stringify(serverDate, null, 2),
          logSeparator,
          '\n'
        ].join('\n'), 'utf8');

      } catch (logErr) {
        console.error('[syncSuratBulkUploadAction] Gagal menulis log file:', logErr);
      }
      */

      // "perhatikan hanya update value di server jika nilai update_date data local yang diupload lebih baru"
      if (localDate > serverDate) {
        // Cek apakah ada perubahan data yang nyata (level, field, nosurat, dusun, komentar)
        const isLevelChanged = item.level !== undefined && ![3, 6].includes(serverRow.level) && Number(item.level) !== Number(serverRow.level);
        const isNosuratChanged = item.nosurat !== undefined && String(item.nosurat || '') !== String(serverRow.nosurat || '');
        const isDusunChanged = item.dusun !== undefined && String(item.dusun || '') !== String(serverRow.dusun || '');
        const isKomentarChanged = item.komentar !== undefined && item.komentar !== serverRow.komentar;
        const isFieldChanged = item.field !== undefined && JSON.stringify(item.field || {}) !== JSON.stringify(serverRow.field || {});

        const hasRealChanges = isLevelChanged || isNosuratChanged || isDusunChanged || isKomentarChanged || isFieldChanged;

        if (!hasRealChanges) {
          // Data identik, hanya selisih timestamp akibat clock drift browser vs server
          alignedRecords.push({
            id,
            update_datetime: serverRow.update_datetime || serverRow.updated_at || serverRow.update_date || serverRow.created_at
          });
          skippedIds.push(id);
          continue;
        }

        const nowIso = new Date().toISOString();
        const updatePayload: any = {
          update_datetime: nowIso
        };
        if (item.field !== undefined) updatePayload.field = item.field;
        if (item.nosurat !== undefined) updatePayload.nosurat = item.nosurat;
        if (item.dusun !== undefined) {
          updatePayload.dusun = safeDusun;
        }
        if (item.level !== undefined && ![3, 6].includes(serverRow.level)) {
          updatePayload.level = item.level;
        }
        if (item.komentar !== undefined) {
          updatePayload.komentar = item.komentar;
        }

        // Tulis log sinkronisasi ke file
        /*
        try {
          const logFilePath = path.join(process.cwd(), 'sync_surat_bulk_upload.log');
          const logSeparator = '='.repeat(80);
          fs.appendFileSync(logFilePath, [
            logSeparator,
            `TIMESTAMP: ${new Date().toISOString()} | ID: ${id}`,
            `6. DATA FINAL (updatePayload):`,
            JSON.stringify(updatePayload, null, 2),
            logSeparator,
            '\n'
          ].join('\n'), 'utf8');

        } catch (logErr) {
          console.error('[syncSuratBulkUploadAction] Gagal menulis log file:', logErr);
        }
        */

        const { data: updatedData, error: updateErr } = await client
          .from('jlke_data_surat')
          .update(updatePayload)
          .eq('id', id)
          .select('id, update_datetime')
          .single();

        if (!updateErr) {
          const committedTimestamp = updatedData?.update_datetime || nowIso;
          updatedIds.push(id);
          updatedRecords.push({ id, update_datetime: committedTimestamp });
        } else {
          console.error(`[syncSuratBulkUploadAction] Gagal update ID ${id}:`, updateErr);
          skippedIds.push(id);
        }
      } else {
        // Data server sudah sama atau lebih baru dari data local
        skippedIds.push(id);
      }
    }

    return {
      success: true,
      updatedIds,
      insertedIds,
      skippedIds,
      updatedRecords,
      alignedRecords,
      serverTimestamp: new Date().toISOString()
    };
  } catch (error: any) {
    console.error('[syncSuratBulkUploadAction] Error:', error);
    return { success: false, error: error.message };
  }
}


