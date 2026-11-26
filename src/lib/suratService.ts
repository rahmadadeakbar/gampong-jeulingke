import { db, type LocalDataSurat } from './dexie';
import {
  submitSuratAction,
  getDataSuratByIdAction,
  getSuratBulkDownloadAction,
  syncSuratBulkUploadAction
} from '@/actions/surat.action';

/**
 * Helper untuk mengekstrak timestamp update dalam milidetik
 */
function getUpdateTime(item: any): number {
  if (!item) return 0;
  const val = item.update_datetime || item.updated_at || item.update_date || item.created_at;
  if (!val) return 0;
  const time = new Date(val).getTime();
  return isNaN(time) ? 0 : time;
}

/**
 * Pemeriksaan status koneksi aplikasi:
 * Mengembalikan true jika browser offline (!navigator.onLine) atau
 * jika verifikasi koneksi cloud mendeteksi offline ('is_app_offline' === 'true').
 */
export function isAppOffline(): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return true;
  }
  if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('is_app_offline') === 'true') {
    return true;
  }
  return false;
}

export class SuratService {
  private static isSyncing = false;

  /**
   * Status koneksi offline
   */
  static isOffline(): boolean {
    return isAppOffline();
  }

  /**
   * Mengambil konteks user (userId / email) dari sesi local storage jika tersedia
   */
  static getUserContext(): { userId?: string; email?: string } | undefined {
    if (typeof window === 'undefined') return undefined;
    try {
      const stored = localStorage.getItem('user_session');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          userId: parsed.userId || parsed.id || undefined,
          email: parsed.email || undefined,
        };
      }
    } catch (e) {
      // ignore
    }
    return undefined;
  }
  /**
   * Definisi "suraservice:draft auto save":
   * Simpan semua value form ke IndexedDB local_data_surat dengan id=0 dan master_id sebagai master surat acuan.
   */
  static async draftAutoSave(payload: any): Promise<void> {
    if (typeof window === 'undefined' || !payload) return;

    try {
      const masterId = Number(payload.masterId ?? payload.master_id ?? 0);
      const nowIso = new Date().toISOString();

      const draftItem: LocalDataSurat = {
        id: 0,
        nik: payload.nik || '',
        master_id: masterId,
        masterId: masterId,
        userId: payload.userId || null,
        fieldData: payload.fieldData || {},
        fullData: payload.fullData || {},
        fileData: payload.fileData || {},
        preservedData: payload.preservedData || null,
        dusun: payload.dusun || null,
        nosurat: payload.nosurat || '',
        created: payload.userId || null,
        created_at: nowIso,
        update_datetime: nowIso,
        url: payload.url || (typeof window !== 'undefined' ? window.location.pathname : `/layanan/surat-keterangan/${masterId}`)
      };

      await db.local_data_surat.put(draftItem);
      console.log(`[suratService:draft auto save] Berhasil menyimpan draft id=0 (master_id: ${masterId}) ke IndexedDB local_data_surat`);

      // Dispatch event to notify listeners (e.g. DraftNotification)
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('draft_updated', { detail: { id: 0, master_id: masterId } }));
    } catch (err) {
      console.error('[suratService:draft auto save] Error:', err);
    }
  }

  /**
   * Definisi "suratService:new auto save":
   * Data form value awalnya disimpan ke IndexedDB local_data_surat dengan id=0,
   * lalu diupload ke server. Jika upload berhasil, maka IndexedDB local_data_surat
   * dengan data id=0 dihapus, download data item tersebut dari server dan simpan
   * ke IndexedDB local_data_surat dengan id = id data tersebut di server,
   * terakhir form value direset menjadi null.
   */
  static async newAutoSave(
    payload: any,
    uploadFn?: ((payload: any) => Promise<{ success: boolean; data?: any; error?: string }>) | (() => void),
    onResetForm?: () => void
  ): Promise<{ success: boolean; data?: any; error?: string }> {
    if (typeof window === 'undefined' || !payload) {
      return { success: false, error: 'Payload tidak valid' };
    }

    const masterId = Number(payload.masterId ?? payload.master_id ?? 0);

    // 1. Data form value awalnya disimpan ke IndexedDB local_data_surat dengan id=0
    await this.draftAutoSave(payload);
    console.log(`[suratService:new auto save] Form value awal disimpan ke IndexedDB local_data_surat id=0`);

    // Tentukan resolver uploadFn dan callback onResetForm
    let uploader: ((p: any) => Promise<{ success: boolean; data?: any; error?: string }>) | undefined;
    let resetFn = onResetForm;

    if (typeof uploadFn === 'function') {
      if (uploadFn.length === 0 && !onResetForm) {
        resetFn = uploadFn as () => void;
      } else {
        uploader = uploadFn as (p: any) => Promise<any>;
      }
    }

    // 2. Lalu diupload ke server
    try {
      let res: { success: boolean; data?: any; error?: string };
      if (uploader) {
        res = await uploader(payload);
      } else {
        res = await submitSuratAction(payload);
      }

      // 3. Jika upload berhasil:
      if (res && res.success) {
        // a. Hapus IndexedDB local_data_surat dengan data id=0
        await this.deleteDraft(masterId);
        console.log(`[suratService:new auto save] Draf id=0 dihapus dari IndexedDB local_data_surat.`);

        // b. Download data item tersebut dari server dan simpan ke IndexedDB local_data_surat dengan id = id data tersebut di server
        const serverId = Number(res.data?.id);
        if (serverId) {
          let serverItem = res.data;
          try {
            const fetchRes = await getDataSuratByIdAction(serverId);
            if (fetchRes && fetchRes.success && fetchRes.data) {
              serverItem = fetchRes.data;
            }
          } catch (fetchErr) {
            console.warn('[suratService:new auto save] Gagal mendownload ulang via getDataSuratByIdAction, memakai data respons:', fetchErr);
          }

          const localItem: LocalDataSurat = {
            ...serverItem,
            id: serverId,
            nik: serverItem.nik || payload.nik || '',
            master_id: Number(serverItem.master_id ?? payload.masterId ?? 0),
            level: serverItem.level !== undefined ? Number(serverItem.level) : 0,
            url: payload.url || (typeof window !== 'undefined' ? window.location.pathname : `/layanan/surat-keterangan/${serverItem.master_id}`)
          };

          await db.local_data_surat.put(localItem);
          console.log(`[suratService:new auto save] Data item server id=${serverId} berhasil disimpan ke IndexedDB local_data_surat.`);

          window.dispatchEvent(new CustomEvent('local_data_surat_saved', { detail: { id: serverId, item: localItem } }));
        }

        // c. Terakhir form value direset menjadi null
        if (typeof resetFn === 'function') {
          resetFn();
          console.log(`[suratService:new auto save] Form value telah direset menjadi null.`);
        }
      }

      return res;
    } catch (err: any) {
      console.error('[suratService:new auto save] Gagal upload ke server:', err);
      // Data form value tetap tersimpan di IndexedDB local_data_surat id=0
      throw err;
    }
  }

  /**
   * Definisi "suratService:bulk auto download":
   * Hapus dulu semua IndexedDB local_data_surat dengan id > 0,
   * lalu download semua data surat (menggunakan RLS) selain level 3-batal dan 6-diambil.
   * Perhatikan hanya update value dari data local jika nilai update_date data server lebih baru.
   */
  static async bulkAutoDownload(userContextParam?: { userId?: string; email?: string }): Promise<{ success: boolean; count?: number; error?: string }> {
    if (typeof window === 'undefined') {
      return { success: false, error: 'Window tidak tersedia' };
    }

    try {
      const userContext = userContextParam || SuratService.getUserContext();

      // 1. Catat data local yang ada sebelumnya (id > 0) untuk perbandingan update_date
      const existingLocal = await db.local_data_surat.where('id').above(0).toArray();
      const localMap = new Map<number, LocalDataSurat>();
      for (const item of existingLocal) {
        localMap.set(Number(item.id), item);
      }

      // Jika offline: batalkan request unduh ke server, teruskan dengan data local
      if (isAppOffline()) {
        console.log('[suratService:bulk auto download] Perangkat offline: membatalkan unduh server, meneruskan data local.');
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new CustomEvent('local_data_surat_updated', { detail: { action: 'bulk_download_offline', count: existingLocal.length } }));
        return { success: true, count: existingLocal.length };
      }

      // 2. Hapus dulu semua IndexedDB local_data_surat dengan id > 0 (id=0 draf form tidak disentuh)
      await db.local_data_surat.where('id').above(0).delete();
      console.log('[suratService:bulk auto download] Berhasil menghapus local_data_surat dengan id > 0');

      // 3. Download semua data surat dari server (menggunakan RLS) selain level 3 (batal) dan 6 (diambil)
      const res = await getSuratBulkDownloadAction(userContext);
      if (!res.success) {
        // Pulihkan data local jika proses unduh server gagal
        if (existingLocal.length > 0) {
          await db.local_data_surat.bulkPut(existingLocal);
        }
        throw new Error(res.error || 'Gagal mendownload data surat dari server');
      }

      const serverItems = res.data || [];
      const itemsToSave: LocalDataSurat[] = [];

      // 4. Perhatikan hanya update value dari data local jika nilai update_date data server lebih baru
      for (const sItem of serverItems) {
        const sId = Number(sItem.id);
        const existing = localMap.get(sId);
        if (existing) {
          const serverTime = getUpdateTime(sItem);
          const localTime = getUpdateTime(existing);

          if (serverTime > localTime) {
            // Nilai update_date data server lebih baru -> gunakan data server
            itemsToSave.push({
              ...sItem,
              id: sId,
              master_id: sItem.master_id ?? sItem.masterId,
              url: `/layanan/surat-keterangan/${sItem.master_id}`
            });
          } else {
            // Nilai local masih lebih baru atau sama -> pertahankan data local
            itemsToSave.push(existing);
          }
        } else {
          // Data baru dari server yang belum ada di local
          itemsToSave.push({
            ...sItem,
            id: sId,
            master_id: sItem.master_id ?? sItem.masterId,
            url: `/layanan/surat-keterangan/${sItem.master_id}`
          });
        }
      }

      // 5. Pertahankan juga data lokal (id > 0) yang belum ter-download dari server
      for (const [id, localItem] of localMap.entries()) {
        const alreadyIncluded = itemsToSave.some((it) => Number(it.id) === Number(id));
        if (!alreadyIncluded) {
          itemsToSave.push(localItem);
        }
      }

      if (itemsToSave.length > 0) {
        await db.local_data_surat.bulkPut(itemsToSave);
      }

      console.log(`[suratService:bulk auto download] Berhasil memproses ${itemsToSave.length} data surat ke IndexedDB local_data_surat.`);

      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('local_data_surat_updated', { detail: { action: 'bulk_download', count: itemsToSave.length } }));

      return { success: true, count: itemsToSave.length };
    } catch (err: any) {
      console.error('[suratService:bulk auto download] Error:', err);
      return { success: false, error: err.message };
    }
  }

  /**
   * Definisi "suratService:bulk auto upload":
   * Upload semua ke server data IndexedDB local_data_surat dengan id > 0.
   * Perhatikan hanya update value di server jika nilai update_date data local yang diupload lebih baru.
   */
  static async bulkAutoUpload(userContextParam?: { userId?: string; email?: string }): Promise<{ success: boolean; updatedCount?: number; total?: number; error?: string }> {
    if (typeof window === 'undefined') {
      return { success: false, error: 'Window tidak tersedia' };
    }

    // Jika offline: batalkan upload ke server, teruskan dengan data local
    if (isAppOffline()) {
      return { success: true, updatedCount: 0, total: 0 };
    }

    // Cegah overlapping/panggilan ganda secara bersamaan (concurrency lock)
    if (SuratService.isSyncing) {
      console.log('[suratService:bulk auto upload] Sinkronisasi sedang berlangsung, abaikan panggilan simultan.');
      return { success: true, updatedCount: 0, total: 0 };
    }

    SuratService.isSyncing = true;

    try {
      const userContext = userContextParam || SuratService.getUserContext();

      // 1. Ambil semua data IndexedDB local_data_surat dengan id > 0
      const localItems = await db.local_data_surat.where('id').above(0).toArray();

      if (localItems.length === 0) {
        console.log('[suratService:bulk auto upload] Tidak ada data local dengan id > 0 untuk diunggah');
        return { success: true, updatedCount: 0, total: 0 };
      }

      // 2. Upload ke server melalui syncSuratBulkUploadAction
      // Server membandingkan: hanya update value di server jika nilai update_date data local lebih baru
      const res = await syncSuratBulkUploadAction(localItems, userContext);
      if (!res.success) {
        throw new Error(res.error || 'Gagal sinkronisasi bulk auto upload ke server');
      }

      const updatedIds: number[] = res.updatedIds || [];
      const insertedIds: { oldId: number; newId: number; update_datetime?: string }[] = res.insertedIds || [];
      const updatedRecords: { id: number; update_datetime: string }[] = (res as any).updatedRecords || [];
      const alignedRecords: { id: number; update_datetime: string }[] = (res as any).alignedRecords || [];

      // 3. Update timestamp data local yang berhasil diperbarui di server dengan timestamp resmi dari server
      if (updatedRecords.length > 0) {
        for (const record of updatedRecords) {
          await db.local_data_surat.update(record.id, { update_datetime: record.update_datetime });
        }
      } else {
        const fallbackIso = (res as any).serverTimestamp || new Date().toISOString();
        for (const id of updatedIds) {
          await db.local_data_surat.update(id, { update_datetime: fallbackIso });
        }
      }

      // Selaraskan data lokal yang identik tanpa perubahan agar tidak terus memicu sync ulang
      for (const record of alignedRecords) {
        await db.local_data_surat.update(record.id, { update_datetime: record.update_datetime });
      }

      // 4. Update data offline yang baru di-insert ke server (ganti oldId ke newId jika berbeda)
      for (const pair of insertedIds) {
        const itemTimestamp = pair.update_datetime || (res as any).serverTimestamp || new Date().toISOString();
        if (pair.oldId !== pair.newId) {
          const oldItem = await db.local_data_surat.get(pair.oldId);
          if (oldItem) {
            await db.local_data_surat.delete(pair.oldId);
            await db.local_data_surat.put({
              ...oldItem,
              id: pair.newId,
              update_datetime: itemTimestamp
            });
          }
        } else {
          await db.local_data_surat.update(pair.newId, { update_datetime: itemTimestamp });
        }
      }

      console.log(`[suratService:bulk auto upload] Selesai. ${updatedIds.length} item diupdate di server, ${insertedIds.length} baru diinsert dari total ${localItems.length} data local.`);

      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('local_data_surat_updated', { detail: { action: 'bulk_upload', updatedCount: updatedIds.length } }));

      return { success: true, updatedCount: updatedIds.length, total: localItems.length };
    } catch (err: any) {
      console.error('[suratService:bulk auto upload] Error:', err);
      return { success: false, error: err.message };
    } finally {
      SuratService.isSyncing = false;
    }
  }

  /**
   * Mengambil draf dari IndexedDB local_data_surat dengan id=0.
   * Jika masterId diberikan, verifikasi apakah draft tersebut sesuai dengan master_id yang diminta.
   */
  static async getDraft(masterId?: number | string): Promise<LocalDataSurat | undefined> {
    if (typeof window === 'undefined') return undefined;

    try {
      const draft = await db.local_data_surat.get(0);
      if (!draft) return undefined;

      if (masterId !== undefined && masterId !== null) {
        const itemMasterId = draft.master_id ?? draft.masterId;
        if (Number(itemMasterId) !== Number(masterId)) {
          return undefined;
        }
      }

      return draft;
    } catch (err) {
      console.error('[suratService:getDraft] Error:', err);
      return undefined;
    }
  }

  /**
   * Menghapus draf dari IndexedDB local_data_surat dengan id=0.
   */
  static async deleteDraft(masterId?: number | string): Promise<void> {
    if (typeof window === 'undefined') return;

    try {
      if (masterId !== undefined && masterId !== null) {
        const draft = await db.local_data_surat.get(0);
        const itemMasterId = draft?.master_id ?? draft?.masterId;
        if (draft && Number(itemMasterId) !== Number(masterId)) {
          return;
        }
      }

      await db.local_data_surat.delete(0);
      console.log('[suratService:deleteDraft] Draft id=0 dihapus dari IndexedDB local_data_surat');

      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('draft_updated', { detail: { id: 0, deleted: true } }));
    } catch (err) {
      console.error('[suratService:deleteDraft] Error:', err);
    }
  }

  /**
   * Menjalankan otomatisasi pasca-login pada halaman setelah berhasil login:
   * 1. Jalankan fungsi "surat:bulk auto upload"
   * 2. Lalu jalankan fungsi "surat:bulk auto download"
   */
  static async postLoginSync(
    onProgress?: (step: 'uploading' | 'downloading' | 'done', detail?: any) => void,
    userContextParam?: { userId?: string; email?: string }
  ): Promise<{
    success: boolean;
    uploadResult?: { updatedCount?: number; total?: number; error?: string };
    downloadResult?: { count?: number; error?: string };
    error?: string;
  }> {
    if (typeof window === 'undefined') {
      return { success: false, error: 'Window tidak tersedia' };
    }

    try {
      const userContext = userContextParam || SuratService.getUserContext();
      console.log('[SuratService:postLoginSync] Memulai alur sinkronisasi pasca-login dengan userContext:', userContext);
      if (onProgress) onProgress('uploading');

      // 1. Jalankan fungsi "surat:bulk auto upload"
      const uploadRes = await SuratService.bulkAutoUpload(userContext);
      console.log('[SuratService:postLoginSync] Selesai bulk auto upload:', uploadRes);

      if (onProgress) onProgress('downloading', uploadRes);

      // 2. Lalu jalankan fungsi "surat:bulk auto download"
      const downloadRes = await SuratService.bulkAutoDownload(userContext);
      console.log('[SuratService:postLoginSync] Selesai bulk auto download:', downloadRes);

      if (onProgress) onProgress('done', { upload: uploadRes, download: downloadRes });

      return {
        success: uploadRes.success && downloadRes.success,
        uploadResult: uploadRes,
        downloadResult: downloadRes,
        error: uploadRes.error || downloadRes.error,
      };
    } catch (err: any) {
      console.error('[SuratService:postLoginSync] Error:', err);
      return { success: false, error: err.message };
    }
  }

  /**
   * ========================================================
   * OFFLINE MUTATION ENGINE
   * Seluruh mutasi siklus hidup dokumen, verifikasi, field, komentar,
   * dan submit form dapat dieksekusi offline ke IndexedDB local_data_surat.
   * ========================================================
   */

  /**
   * Mutasi Level Status Dokumen Secara Offline (Verifikasi Kadus, Proses, Batal, Setujui, Selesai)
   */
  static async mutateSuratStatusOffline(
    id: number,
    targetLevel: number,
    komentar?: string | null
  ): Promise<LocalDataSurat> {
    const nowIso = new Date().toISOString();
    const existing = await db.local_data_surat.get(id);

    const updatedItem: LocalDataSurat = {
      ...(existing || { id, nik: '' }),
      level: targetLevel,
      ...(komentar !== undefined ? { komentar } : {}),
      update_datetime: nowIso
    };

    await db.local_data_surat.put(updatedItem);
    console.log(`[OfflineMutationEngine] Status surat #${id} dimutasi offline ke level ${targetLevel}`);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('local_data_surat_updated', {
        detail: { action: 'status_mutation', id, level: targetLevel }
      }));
    }

    return updatedItem;
  }

  /**
   * Mutasi Field & Penomoran Surat Secara Offline
   */
  static async mutateSuratFieldOffline(
    id: number,
    updatedField: any,
    nosurat?: string
  ): Promise<LocalDataSurat> {
    const nowIso = new Date().toISOString();
    const existing = await db.local_data_surat.get(id);

    const updatedItem: LocalDataSurat = {
      ...(existing || { id, nik: '' }),
      field: updatedField,
      ...(nosurat ? { nosurat } : {}),
      update_datetime: nowIso
    };

    await db.local_data_surat.put(updatedItem);
    console.log(`[OfflineMutationEngine] Field & nosurat #${id} dimutasi offline:`, nosurat);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('local_data_surat_updated', {
        detail: { action: 'field_mutation', id, nosurat }
      }));
    }

    return updatedItem;
  }

  /**
   * Mutasi Upload Berkas Final Secara Offline
   */
  static async mutateSuratUploadFinalOffline(
    id: number,
    finalDocUrlOrName: string
  ): Promise<LocalDataSurat> {
    const nowIso = new Date().toISOString();
    const existing = await db.local_data_surat.get(id);

    const updatedItem: LocalDataSurat = {
      ...(existing || { id, nik: '' }),
      level: 5,
      final: finalDocUrlOrName,
      update_datetime: nowIso
    };

    await db.local_data_surat.put(updatedItem);
    console.log(`[OfflineMutationEngine] Berkas final surat #${id} dimutasi offline ke level 5`);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('local_data_surat_updated', {
        detail: { action: 'final_upload_mutation', id }
      }));
    }

    return updatedItem;
  }

  /**
   * Submit Permohonan Surat Baru Secara Penuh Offline (dari form /5 atau /[id])
   */
  static async submitSuratOffline(payload: any): Promise<{ success: boolean; id: number; offline: boolean }> {
    const nowIso = new Date().toISOString();
    const masterId = Number(payload.masterId ?? payload.master_id ?? 0);
    // Buat temporary positive ID berbasis timestamp (terhindar dari tabrakan dan diproses bulkAutoUpload)
    const tempId = Date.now();

    const mergedField = {
      ...(payload.fieldData || {}),
      ...(payload.fullData || {}),
      ...(payload.fileData || {}),
      ...(payload.preservedData || {})
    };

    const offlineItem: LocalDataSurat = {
      id: tempId,
      nik: payload.nik || '',
      master_id: masterId,
      masterId: masterId,
      userId: payload.userId || null,
      dusun: payload.dusun || null,
      nosurat: payload.nosurat || '',
      field: mergedField,
      level: 0,
      created_at: nowIso,
      update_datetime: nowIso,
      url: `/layanan/surat-keterangan/${masterId}`,
      master: payload.masterSurat ? {
        title: payload.masterSurat.title || 'Surat Keterangan',
        template: payload.masterSurat.template || ''
      } : undefined
    };

    await db.local_data_surat.put(offlineItem);
    // Hapus draft id=0
    await SuratService.deleteDraft(masterId);

    console.log(`[OfflineMutationEngine] Permohonan surat baru berhasil dicatat offline ke IndexedDB dengan tempId #${tempId}`);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('local_data_surat_updated', {
        detail: { action: 'new_offline_submission', id: tempId }
      }));
    }

    return { success: true, id: tempId, offline: true };
  }
}

export const suratService = SuratService;

