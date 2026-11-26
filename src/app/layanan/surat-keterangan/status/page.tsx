'use client';
import { getSessionAction } from '@/actions/auth.action';

import { Suspense, useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronRight, ChevronLeft, FileText, CheckCircle, Clock, XCircle, Settings, Download, Upload, Check, ChevronDown, Paperclip, Loader2, X, DownloadIcon, AlertCircle, RefreshCw, Search, Calendar, RotateCcw } from 'lucide-react';
import { getStatusDataAction, updateStatusAction, uploadFinalAction, updateSuratFieldAction, genNoSuratAction } from '@/actions/surat.action';
import { isAllowedAccess } from '@/data/services/datasurat.helper';
import { generateDocxAction } from '@/actions/generateDocx.action';
import { DATA_SURAT_LEVEL_DICT } from '@/libs/dictionary';
import { db, SuratService } from '@/lib/dexie';
import { suratService, isAppOffline } from '@/lib/suratService';

interface RequestData {
  id: number;
  nik: string;
  field: Record<string, any>;
  level: number;
  dusun: string;
  komentar: string | null;
  final: string | null;
  created_at: string;
  update_datetime?: string | null;
  nosurat?: string | null;
  master_id: number;
  master?: {
    title: string;
    template: string;
  };
  penduduk_detail?: {
    id: string;
  };
}

interface ProfileData {
  role: string;
  nik: string | null;
  isKadus?: boolean;
  kadusDusunIds?: string[];
}

interface ToastMessage {
  id: number;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
}

function SuratKeteranganStatusContent() {
  const searchParams = useSearchParams();
  const isDebugMode = searchParams.get('debug') === 'true';

  const [requests, setRequests] = useState<RequestData[]>([]);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authUserId, setAuthUserId] = useState<string>('');
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadTargetId, setUploadTargetId] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  const showToast = (type: 'info' | 'success' | 'warning' | 'error', title: string, message: string) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  const fetchStatusData = async (showLoadingSpinner: boolean = true) => {
    let timeoutId: NodeJS.Timeout | null = null;
    try {
      // 1. Load semua data dari IndexedDB local_data_surat terlebih dahulu (id > 0)
      let hasLocalData = false;
      try {
        // Sinkronkan profile dari sessionStorage jika ada
        if (typeof window !== 'undefined') {
          const cached = sessionStorage.getItem('user_profile_meta');
          if (cached) {
            setProfile(JSON.parse(cached));
          }
        }

        const localItems = await db.local_data_surat.where('id').above(0).reverse().sortBy('id');
        if (localItems && localItems.length > 0) {
          hasLocalData = true;
          setRequests(localItems as any[]);
          if (showLoadingSpinner) setLoading(false);
          showToast('info', 'IndexedDB Dimuat', `Memuat ${localItems.length} surat dari penyimpanan lokal IndexedDB...`);
        }
      } catch (localErr) {
        console.warn('Gagal membaca data dari IndexedDB:', localErr);
      }

      if (showLoadingSpinner && !hasLocalData) {
        setLoading(true);
      }

      // 2. Strategi Timeout Race: jika dalam 8 detik (8000ms) server belum selesai merespons,
      // perlakukan sebagai offline -> hentikan loading dan gunakan data lokal IndexedDB
      timeoutId = setTimeout(() => {
        console.warn('[Status Page] Timeout 8s terlampaui: server lambat, dialihkan ke perlakuan mode offline');
        setLoading(false);
      }, 8000);

      // Jika offline: batalkan request/download data ke server, teruskan dengan data local
        if (isAppOffline()) {
          console.log('[Status Page] Perangkat offline: membatalkan getStatusDataAction server, meneruskan dengan data local IndexedDB');
          setLoading(false);
          if (timeoutId) clearTimeout(timeoutId);
          return;
        }

        // Load data dari server lalu timpa hasil load data lokal
        let userId: string | undefined;
        try {
          const sessionPromise = getSessionAction();
          const timeoutSession = new Promise<any>((_, reject) =>
            setTimeout(() => reject(new Error('TIMEOUT_EXCEEDED_4S')), 4000)
          );
          const { session } = await Promise.race([sessionPromise, timeoutSession]);
          userId = session?.user?.id;
        } catch (e) {
          console.warn("getSessionAction failed/timeout, checking local storage:", e);
        }

        if (!userId && typeof window !== 'undefined') {
          try {
            const userSession = localStorage.getItem('user_session');
            if (userSession) {
              const parsed = JSON.parse(userSession);
              userId = parsed.userId;
            }
          } catch {
            // ignore
          }
        }

        if (userId) setAuthUserId(userId);

        if (!userId) {
          setLoading(false);
          if (timeoutId) clearTimeout(timeoutId);
          return;
        }

        const serverActionPromise = getStatusDataAction(userId);
        const timeoutAction = new Promise<any>((_, reject) =>
          setTimeout(() => reject(new Error('TIMEOUT_EXCEEDED_8S')), 8000)
        );
        const res = await Promise.race([serverActionPromise, timeoutAction]);

        if (res.success) {
          const serverData = res.data || [];
          setRequests(serverData);
          if (res.profile) {
            setProfile(res.profile);
            // Simpan metadata otorisasi minimalis ke sessionStorage
            if (typeof window !== 'undefined') {
              sessionStorage.setItem('user_profile_meta', JSON.stringify({
                role: res.profile.role,
                nik: res.profile.nik,
                isKadus: Boolean(res.profile.isKadus),
                kadusDusunIds: res.profile.kadusDusunIds || []
              }));
            }
          }

          // Timpa dan sinkronkan data server ke IndexedDB local_data_surat
          if (serverData.length > 0) {
            const itemsToSave = serverData.map((s: any) => ({
              id: s.id,
              nik: s.nik,
              master_id: s.master_id,
              field: s.field,
              level: s.level,
              dusun: s.dusun,
              komentar: s.komentar,
              final: s.final,
              created_at: s.created_at,
              update_datetime: s.update_datetime || s.created_at,
              nosurat: s.nosurat || (s.field?.nosurat ?? null),
              master: s.master,
              penduduk_detail: s.penduduk_detail
            }));
            await db.local_data_surat.bulkPut(itemsToSave);
          }

          showToast('success', 'Data Server Diperbarui', `Data surat berhasil diperbarui dari server (${serverData.length} permohonan surat).`);
        } else {
          console.error("API Error in getStatusDataAction:", res.error);
          showToast('warning', 'Peringatan Server', `Gagal memuat data server: ${res.error}. Menampilkan data lokal IndexedDB.`);
        }
      } catch (error: any) {
        if (error?.message === 'TIMEOUT_EXCEEDED_8S' || error?.message === 'TIMEOUT_EXCEEDED_4S') {
          console.warn('[Status Page] Timeout 8s terlampaui saat memanggil API server. Dialihkan ke perlakuan mode offline.');
          showToast('info', 'Mode Offline Cepat', 'Koneksi server lambat (>8 dtk), beralih ke data lokal IndexedDB.');
        } else {
          console.error('Failed to fetch data:', error);
          showToast('error', 'Koneksi Server Terkendala', 'Tidak dapat menghubungi server. Tetap menggunakan data lokal IndexedDB.');
        }
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
        setLoading(false);
      }
  };

  const prevOnlineRef = useRef(!isAppOffline());

  useEffect(() => {
    setIsMounted(true);
    const initialOnline = !isAppOffline();
    setIsOnline(initialOnline);
    prevOnlineRef.current = initialOnline;

    const handleConnectionChange = async () => {
      const currentOnline = !isAppOffline();
      setIsOnline(currentOnline);

      // Saat koneksi berubah menjadi online, langsung trigger fungsi "suratService:bulk auto upload"
      if (!prevOnlineRef.current && currentOnline) {
        try {
          const res = await SuratService.bulkAutoUpload();
          if (res.success) {
            if (res.updatedCount && res.updatedCount > 0) {
              showToast('success', 'Koneksi Pulih (Auto Upload)', `${res.updatedCount} data surat lokal berhasil diunggah dan disinkronkan otomatis ke server.`);
            }
            await fetchStatusData(false);
          }
        } catch (err: any) {
          console.warn('[Status Page] Gagal trigger bulk auto upload saat koneksi online:', err);
        }
      }
      prevOnlineRef.current = currentOnline;
    };

    window.addEventListener('online', handleConnectionChange);
    window.addEventListener('offline', handleConnectionChange);
    window.addEventListener('storage', handleConnectionChange);

    const checkInterval = setInterval(handleConnectionChange, 2000);

    // Muat metadata profil dari sessionStorage seketika saat client mounted di browser
    try {
      const cached = sessionStorage.getItem('user_profile_meta');
      if (cached) {
        setProfile(JSON.parse(cached));
      } else {
        const userSession = localStorage.getItem('user_session');
        if (userSession) {
          const parsed = JSON.parse(userSession);
          setProfile({
            role: parsed.role || '',
            nik: parsed.nik || null,
            isKadus: Boolean(parsed.isKadus),
            kadusDusunIds: parsed.kadusDusunIds || []
          });
        }
      }
    } catch {
      // ignore
    }

    fetchStatusData(true);

    return () => {
      window.removeEventListener('online', handleConnectionChange);
      window.removeEventListener('offline', handleConnectionChange);
      window.removeEventListener('storage', handleConnectionChange);
      clearInterval(checkInterval);
    };
  }, []);

  // Interval 30 detik: jalankan bulk auto upload dari IndexedDB local_data_surat ke server
  useEffect(() => {
    const intervalId = setInterval(async () => {
      // Jika offline: batalkan upload ke server, teruskan dengan data local
      if (isAppOffline()) {
        return;
      }
      try {
        const res = await SuratService.bulkAutoUpload();
        if (res.success) {
          if (res.updatedCount && res.updatedCount > 0) {
            showToast('success', 'Auto Upload (30 Detik)', `${res.updatedCount} data surat berhasil diunggah dan disinkronkan otomatis ke server.`);
            await fetchStatusData(false);
          }
        } else if (res.error && !res.error.includes('Tidak ada data')) {
          console.warn('[Auto Upload 30s] Terkendala:', res.error);
        }
      } catch (err: any) {
        console.error('[Auto Upload 30s] Error:', err);
      }
    }, 30000);

    return () => clearInterval(intervalId);
  }, []);

  // Manual trigger: Sinkronisasi data lokal ke server ("suratService:bulk auto upload")
  const handleManualSync = async () => {
    if (isAppOffline()) {
      showToast('warning', 'Mode Offline 0ms', 'Perangkat sedang offline. Sinkronisasi ke server dibatalkan dan tetap menggunakan data lokal.');
      return;
    }
    try {
      setIsSyncing(true);
      showToast('info', 'Sinkronisasi Berjalan', 'Sedang menyinkronkan data surat lokal ke server...');
      const res = await SuratService.bulkAutoUpload();
      if (res.success) {
        if (res.updatedCount && res.updatedCount > 0) {
          showToast('success', 'Sinkronisasi Berhasil', `${res.updatedCount} data surat berhasil diunggah dan disinkronkan ke server.`);
        } else {
          showToast('success', 'Sinkronisasi Selesai', 'Data lokal sudah sinkron dengan server (tidak ada perubahan baru).');
        }
        await fetchStatusData(false);
      } else {
        showToast('error', 'Sinkronisasi Terkendala', res.error || 'Terjadi kesalahan saat sinkronisasi');
      }
    } catch (err: any) {
      showToast('error', 'Galat Sinkronisasi', err?.message || 'Gagal memproses sinkronisasi');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAction = async (id: number, action: string, level?: number) => {
    if (!confirm(`Anda yakin ingin melakukan aksi '${action}' pada dokumen ini?`)) return;
    setActionLoading(id);
    try {
      // Tentukan target level baru
      let targetLevel = level;
      if (action === 'verifikasi_kadus') targetLevel = 1;
      else if (action === 'proses') targetLevel = 2;
      else if (action === 'batal') targetLevel = 3;
      else if (action === 'setujui') targetLevel = 4;
      else if (action === 'selesai') targetLevel = 6;
      else if (action === 'manual' && level !== undefined) targetLevel = level;

      const nowIso = new Date().toISOString();

      // 1. Update ke item data di IndexedDB local_data_surat sesuai id yang diedit (Offline Mutation Engine)
      if (targetLevel !== undefined) {
        try {
          await suratService.mutateSuratStatusOffline(id, targetLevel);
          setRequests(prev => prev.map(r => r.id === id ? { ...r, level: targetLevel, update_datetime: nowIso } : r));
        } catch (localErr) {
          console.warn('Gagal mutasi status offline IndexedDB:', localErr);
        }
      }

      // 2. Update ke server jika online
      // Jika offline: batalkan request upload ke server, teruskan dengan data local!
      if (isAppOffline()) {
        const statusLabel = targetLevel !== undefined ? `"${getStatusText(targetLevel)}"` : `'${action}'`;
        showToast('info', 'Tersimpan Offline', `Status surat #${id} diperbarui ke ${statusLabel} pada data lokal (IndexedDB).`);
        return;
      }

      try {
        const { session } = await getSessionAction();
        const userId = session?.user?.id;

        const payload = { id, action, level: targetLevel, userId, komentar: null };
        const res = await updateStatusAction(payload);
        if (res.success) {
          if (res.data) {
            const freshLocal = await db.local_data_surat.get(id);
            if (freshLocal) {
              const serverData: any = Array.isArray(res.data) ? res.data[0] : res.data;
              await db.local_data_surat.put({
                ...freshLocal,
                ...(serverData || {}),
                id,
                update_datetime: serverData?.update_datetime || nowIso
              });
            }
          }
          const statusLabel = targetLevel !== undefined ? `"${getStatusText(targetLevel)}"` : `'${action}'`;
          showToast('success', 'Status Berhasil Diubah', `Status surat #${id} berhasil diupdate ke ${statusLabel} (tersimpan di lokal & server).`);
          await fetchStatusData(false);
        } else {
          showToast('warning', 'Tersimpan di Lokal', `Perubahan status surat #${id} tersimpan di IndexedDB lokal. Server merespons: ${res.error || 'Gagal sinkron'}`);
        }
      } catch (netErr) {
        const statusLabel = targetLevel !== undefined ? `"${getStatusText(targetLevel)}"` : `'${action}'`;
        showToast('warning', 'Tersimpan Offline', `Status surat #${id} berhasil diupdate ke ${statusLabel} di IndexedDB lokal (mode offline 0ms).`);
      }
    } catch (error) {
      console.error(error);
      showToast('error', 'Gagal Eksekusi', 'Gagal mengeksekusi aksi perubahan status');
    } finally {
      setActionLoading(null);
    }
  };

  const handlePreviewSurat = async (req: RequestData) => {
    if (isAppOffline()) {
      showToast('warning', 'Mode Offline', 'Preview dokumen daring memerlukan koneksi server.');
      return;
    }
    setActionLoading(req.id);
    try {
      const res = await generateDocxAction(
        req.master?.template || '',
        req.field,
        req.id.toString()
      );
      if (res.success && res.url) {
        const generatedUrl = `${res.url}?v=${Date.now()}`;
        setPreviewUrl(generatedUrl);
      } else {
        showToast('error', 'Gagal Preview', 'Gagal generate preview dokumen');
      }
    } catch (e) {
      showToast('error', 'Gagal Preview', 'Terjadi kesalahan saat membuat preview');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDownloadFinal = async (req: RequestData) => {
    setActionLoading(req.id);
    try {
      // Dapatkan nomor surat dinamis
      let generatedNoSurat = req.nosurat || '';
      if (isAppOffline()) {
        if (!generatedNoSurat) {
          generatedNoSurat = `470/${req.id}/${new Date().getFullYear()}`;
        }
      } else {
        try {
          const genRes = await genNoSuratAction(req.id, req.master_id);
          if (genRes.success && genRes.nosurat) {
            generatedNoSurat = genRes.nosurat;
          }
        } catch (e) {
          console.warn('Gagal generate nomor surat dari server (offline):', e);
        }
        if (!generatedNoSurat) {
          generatedNoSurat = `470/${req.id}/${new Date().getFullYear()}`;
        }
      }

      const todayStr = new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
      const updatedField = {
        ...(req.field || {}),
        today: todayStr,
        nosurat: generatedNoSurat
      };

      const nowIso = new Date().toISOString();

      // 1. Update ke item data di IndexedDB local_data_surat sesuai id yang diedit (Offline Mutation Engine)
      try {
        await suratService.mutateSuratFieldOffline(req.id, updatedField, generatedNoSurat);
        setRequests(prev => prev.map(r => r.id === req.id ? { ...r, field: updatedField, nosurat: generatedNoSurat, update_datetime: nowIso } : r));
      } catch (localErr) {
        console.warn('Gagal simpan ke IndexedDB:', localErr);
      }

      // 2. Update ke server jika online
      // Jika offline: batalkan upload ke server, teruskan dengan data local
      if (isAppOffline()) {
        showToast('info', 'Tersimpan Offline', `Nomor surat "${generatedNoSurat}" tersimpan di data lokal IndexedDB.`);
        showToast('warning', 'Mode Offline', 'Pengunduhan file resmi dokumen final (.docx) memerlukan koneksi server.');
        return;
      }

      try {
        const resUpdate = await updateSuratFieldAction(req.id, updatedField, generatedNoSurat);
        if (!resUpdate.success) {
          showToast('warning', 'Tersimpan di Lokal', `Nomor surat tersimpan di IndexedDB lokal. Server: ${resUpdate.error}`);
        } else {
          if (resUpdate.data) {
            const freshLocal = await db.local_data_surat.get(req.id);
            if (freshLocal) {
              const serverData: any = Array.isArray(resUpdate.data) ? resUpdate.data[0] : resUpdate.data;
              await db.local_data_surat.put({
                ...freshLocal,
                ...(serverData || {}),
                id: req.id,
                update_datetime: serverData?.update_datetime || nowIso
              });
            }
          }
          showToast('success', 'Nomor Surat Terbit', `Nomor surat "${generatedNoSurat}" & field berhasil disimpan ke lokal & server.`);
        }
      } catch (netErr) {
        showToast('warning', 'Tersimpan Offline', `Nomor surat "${generatedNoSurat}" tersimpan di IndexedDB lokal (mode offline).`);
      }

      const res = await generateDocxAction(
        req.master?.template || '',
        updatedField,
        req.id.toString(),
        { includeSignature: true }
      );

      if (res.success && res.url) {
        const generatedUrl = `${res.url}?v=${Date.now()}`;
        const a = document.createElement('a');
        a.href = generatedUrl;
        a.download = `Surat_${req.master?.title?.replace(/\s+/g, '_') || 'Keterangan'}_${req.nik}.docx`;
        a.target = "_blank";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else {
        showToast('error', 'Gagal Download', 'Gagal mendownload dokumen');
      }
    } catch (e) {
      showToast('error', 'Gagal Download', 'Terjadi kesalahan saat membuat dokumen download');
    } finally {
      setActionLoading(null);
    }
  };

  const handleKomentar = async (id: number, existingComment: string | null) => {
    const comment = window.prompt('Masukkan catatan/komentar (opsional, kosongkan untuk menghapus):', existingComment || '');
    if (comment === null) return;

    setActionLoading(id);
    try {
      const nowIso = new Date().toISOString();

      // 1. Update ke item data di IndexedDB local_data_surat sesuai id yang diedit (Offline Mutation Engine)
      try {
        const currentLevel = requests.find(r => r.id === id)?.level || 0;
        await suratService.mutateSuratStatusOffline(id, currentLevel, comment);
        setRequests(prev => prev.map(r => r.id === id ? { ...r, komentar: comment, update_datetime: nowIso } : r));
      } catch (localErr) {
        console.warn('Gagal mutasi lokal komentar:', localErr);
      }

      // 2. Update ke server jika online
      // Jika offline: batalkan upload komentar ke server, teruskan dengan data local
      if (isAppOffline()) {
        showToast('info', 'Tersimpan Offline', `Catatan komentar surat #${id} tersimpan di data lokal IndexedDB.`);
        return;
      }

      try {
        const { session } = await getSessionAction();
        const userId = session?.user?.id;

        const payload = { id, action: 'komentar', level: undefined, userId, komentar: comment };
        const res = await updateStatusAction(payload);
        if (res.success) {
          if (res.data) {
            const freshLocal = await db.local_data_surat.get(id);
            if (freshLocal) {
              const serverData: any = Array.isArray(res.data) ? res.data[0] : res.data;
              await db.local_data_surat.put({
                ...freshLocal,
                ...(serverData || {}),
                id,
                update_datetime: serverData?.update_datetime || nowIso
              });
            }
          }
          showToast('success', 'Komentar Disimpan', `Catatan komentar surat #${id} berhasil disimpan di lokal & server.`);
          await fetchStatusData(false);
        } else {
          showToast('warning', 'Tersimpan di Lokal', `Komentar surat #${id} tersimpan di IndexedDB lokal. Server merespons: ${res.error || 'Terjadi kesalahan'}`);
        }
      } catch (netErr) {
        showToast('warning', 'Tersimpan Offline', `Komentar surat #${id} tersimpan di IndexedDB lokal (mode offline).`);
      }
    } catch (error) {
      showToast('error', 'Gagal Eksekusi', 'Gagal mengeksekusi aksi komentar');
    } finally {
      setActionLoading(null);
    }
  };

  const triggerUpload = (id: number) => {
    setUploadTargetId(id);
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadTargetId) return;

    const targetId = uploadTargetId;
    setActionLoading(targetId);
    try {
      const nowIso = new Date().toISOString();

      // 1. Simpan salinan ke IndexedDB local_data_surat seketika (Offline Mutation Engine)
      try {
        await suratService.mutateSuratUploadFinalOffline(targetId, file.name);
        setRequests(prev => prev.map(r => r.id === targetId ? { ...r, level: 5, final: file.name, update_datetime: nowIso } : r));
      } catch (localErr) {
        console.warn('Gagal mutasi lokal upload:', localErr);
      }

      // 2. Upload ke server jika online
      // Jika offline: batalkan upload berkas ke server, teruskan dengan data local
      if (isAppOffline()) {
        showToast('info', 'Tersimpan Offline', `Berkas final surat #${targetId} disimpan di data lokal IndexedDB (akan diunggah saat online).`);
        return;
      }

      try {
        const { session } = await getSessionAction();
        const userId = session?.user?.id;

        const formData = new FormData();
        formData.append('id', targetId.toString());
        formData.append('file', file);
        if (userId) formData.append('userId', userId);

        const res = await uploadFinalAction(formData);

        if (res.success) {
          const freshLocal = await db.local_data_surat.get(targetId);
          if (freshLocal) {
            const serverData: any = Array.isArray(res.data) ? res.data[0] : res.data;
            await db.local_data_surat.put({
              ...freshLocal,
              id: targetId,
              level: 5,
              final: serverData?.final || file.name,
              update_datetime: serverData?.update_datetime || nowIso
            });
          }
          showToast('success', 'Berkas Final Terunggah', `Berkas final surat #${targetId} berhasil diunggah (tersimpan di lokal & server).`);
          await fetchStatusData(false);
        } else {
          showToast('warning', 'Tersimpan Offline', `Berkas final surat #${targetId} tersimpan di IndexedDB lokal. Server: ${res.error}`);
        }
      } catch (netErr) {
        showToast('warning', 'Tersimpan Offline', `Berkas final surat #${targetId} tersimpan di IndexedDB lokal (mode offline).`);
      }
    } catch (err) {
      showToast('error', 'Kesalahan Sistem', 'Terjadi kesalahan saat memproses berkas');
    } finally {
      setActionLoading(null);
      setUploadTargetId(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const getStatusText = (level: number) => {
    return DATA_SURAT_LEVEL_DICT[level] || 'Tidak Diketahui';
  };

  const getStatusColor = (level: number) => {
    switch (level) {
      case 0: return 'bg-gray-100 text-gray-800';
      case 1: return 'bg-orange-100 text-orange-800';
      case 2: return 'bg-blue-100 text-blue-800';
      case 3: return 'bg-red-100 text-red-800';
      case 4: return 'bg-yellow-100 text-yellow-800';
      case 5: return 'bg-purple-100 text-purple-800';
      case 6: return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Date Range Helpers (Maksimal 7 hari inklusif = selisih 6 hari)
  const addDays = (dateStr: string, days: number) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + days));
    return dt.toISOString().slice(0, 10);
  };

  const diffDays = (startStr: string, endStr: string) => {
    const [y1, m1, d1] = startStr.split('-').map(Number);
    const [y2, m2, d2] = endStr.split('-').map(Number);
    const t1 = Date.UTC(y1, m1 - 1, d1);
    const t2 = Date.UTC(y2, m2 - 1, d2);
    return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
  };

  const toLocalDateStr = (dateObj: Date) => {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    setCurrentPage(1);
    if (!val) return;
    if (endDate) {
      if (val > endDate) {
        setEndDate(val);
      } else if (diffDays(val, endDate) > 6) {
        setEndDate(addDays(val, 6));
        showToast('warning', 'Rentang Tanggal Disesuaikan', 'Maksimal rentang tanggal pencarian adalah 7 hari.');
      }
    }
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    setCurrentPage(1);
    if (!val) return;
    if (startDate) {
      if (val < startDate) {
        setStartDate(val);
      } else if (diffDays(startDate, val) > 6) {
        setStartDate(addDays(val, -6));
        showToast('warning', 'Rentang Tanggal Disesuaikan', 'Maksimal rentang tanggal pencarian adalah 7 hari.');
      }
    }
  };

  const applyPresetRange = (daysBack: number) => {
    const todayStr = toLocalDateStr(new Date());
    setStartDate(addDays(todayStr, -daysBack));
    setEndDate(todayStr);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterLevel('all');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
  };

  // Pagination & Filtering Logic
  const filteredRequests = requests.filter(req => {
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      q === '' ||
      (req.nik || '').toLowerCase().includes(q) ||
      (req.field?.nama || '').toLowerCase().includes(q) ||
      (req.master?.title || '').toLowerCase().includes(q) ||
      (req.nosurat || '').toLowerCase().includes(q) ||
      String(req.id).includes(q) ||
      (req.komentar || '').toLowerCase().includes(q);

    const matchLevel = filterLevel === 'all' || req.level.toString() === filterLevel;

    let matchDate = true;
    if (startDate || endDate) {
      const createdLocal = req.created_at ? toLocalDateStr(new Date(req.created_at)) : '';
      if (!createdLocal) {
        matchDate = false;
      } else {
        const effectiveStart = startDate || addDays(endDate, -6);
        const effectiveEnd = endDate || addDays(startDate, 6);
        matchDate = createdLocal >= effectiveStart && createdLocal <= effectiveEnd;
      }
    }

    return matchSearch && matchLevel && matchDate;
  });

  const itemsPerPage = 10;
  const totalPages = Math.ceil(filteredRequests.length / itemsPerPage);
  const paginatedRequests = filteredRequests.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <main className="min-h-screen bg-gray-50 pb-20">
      {/* Page Title */}
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="mb-2">
            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-2">Status Permohonan Surat</h1>
            <p className="text-white/90 text-lg max-w-2xl">Lacak status proses pengajuan surat keterangan Anda</p>
          </div>
        </div>
      </div>

      <section className="px-6 py-12 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-5xl">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold text-gray-900">Pemantauan Status Permohonan</h2>
              <div className="flex items-center gap-3">
                {isMounted && isOnline && (
                  <button
                    type="button"
                    onClick={handleManualSync}
                    disabled={isSyncing}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 text-sm font-medium text-white bg-[#0f766e] hover:bg-[#0d655e] active:scale-95 disabled:opacity-50 disabled:pointer-events-none rounded-lg shadow-sm transition-all cursor-pointer"
                    title="Sinkronisasi data lokal ke server (suratService:bulk auto upload)"
                  >
                    <RefreshCw size={15} className={isSyncing ? "animate-spin" : ""} />
                    <span>{isSyncing ? "Menyinkronkan..." : "Sinkronisasi"}</span>
                  </button>
                )}
                <div className="text-sm font-semibold text-[#0f766e] bg-teal-50 px-3 py-1 rounded-full" suppressHydrationWarning>
                  Peran: {isMounted ? (profile?.role || 'Guest') : 'Guest'}
                </div>
              </div>
            </div>
            {loading ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="animate-spin text-[#0f766e]" size={32} />
              </div>
            ) : (
              <div className="grid gap-4">
                <div className="bg-white p-4 rounded-xl border border-gray-200 mb-2 space-y-3 shadow-2xs">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                      <input
                        type="text"
                        placeholder="Cari NIK, nama pemohon, jenis surat, no. surat, atau ID..."
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full pl-11 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <select
                      value={filterLevel}
                      onChange={(e) => {
                        setFilterLevel(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="sm:w-56 px-4 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-[#0f766e] focus:outline-none"
                    >
                      <option value="all">Semua Status</option>
                      <option value="0">Draft/Masuk</option>
                      <option value="1">Verifikasi Kadus</option>
                      <option value="2">Diproses</option>
                      <option value="3">Dibatalkan</option>
                      <option value="4">Disetujui</option>
                      <option value="5">Dicetak/Final</option>
                      <option value="6">Selesai</option>
                    </select>
                  </div>

                  {/* Date Range Filter (Maksimal 7 Hari) */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-gray-100">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                        <Calendar size={14} className="text-[#0f766e]" />
                        <span>Rentang Tanggal (Maks. 7 Hari):</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="date"
                          aria-label="Dari Tanggal"
                          value={startDate}
                          min={endDate ? addDays(endDate, -6) : undefined}
                          max={endDate || undefined}
                          onChange={(e) => handleStartDateChange(e.target.value)}
                          className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0f766e] focus:outline-none"
                        />
                        <span className="text-xs text-gray-400 font-medium">s/d</span>
                        <input
                          type="date"
                          aria-label="Sampai Tanggal"
                          value={endDate}
                          min={startDate || undefined}
                          max={startDate ? addDays(startDate, 6) : undefined}
                          onChange={(e) => handleEndDateChange(e.target.value)}
                          className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0f766e] focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => applyPresetRange(0)}
                          className="px-2.5 py-1 text-xs font-medium rounded-md border border-gray-200 bg-gray-50 hover:bg-teal-50 hover:text-[#0f766e] hover:border-teal-200 transition-colors cursor-pointer"
                        >
                          Hari Ini
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPresetRange(6)}
                          className="px-2.5 py-1 text-xs font-medium rounded-md border border-gray-200 bg-gray-50 hover:bg-teal-50 hover:text-[#0f766e] hover:border-teal-200 transition-colors cursor-pointer"
                        >
                          7 Hari Terakhir
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between lg:justify-end gap-3">
                      <span className="text-xs text-gray-500">
                        Menampilkan <span className="font-bold text-gray-800">{filteredRequests.length}</span> permohonan
                      </span>
                      {(searchQuery || filterLevel !== 'all' || startDate || endDate) && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-md transition-colors cursor-pointer"
                        >
                          <RotateCcw size={12} />
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                {filteredRequests.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 bg-white">
                    <FileText size={48} className="mx-auto mb-4 opacity-20" />
                    <p>Tidak ada data permohonan surat yang sesuai filter.</p>
                  </div>
                ) : (
                  <>
                    {paginatedRequests.map((req) => (
                      <div key={req.id} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:shadow-md">
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">

                          <div className="flex items-start gap-4 flex-1">
                            <div className="h-12 w-12 rounded-full bg-[#0f766e]/10 flex items-center justify-center text-[#0f766e] flex-shrink-0">
                              <FileText size={24} />
                            </div>
                            <div className="w-full">
                              <div className="flex items-center gap-3">
                                <h3 className="font-bold text-gray-900 text-lg">{req.master?.title || 'Surat Keterangan'}</h3>
                                {!req.final && (
                                  <button
                                    onClick={() => handlePreviewSurat(req)}
                                    disabled={actionLoading === req.id}
                                    className="inline-flex items-center gap-1 text-[10px] bg-white text-gray-700 px-2 py-1 rounded hover:bg-gray-50 transition-colors border border-gray-200 shadow-sm disabled:opacity-50"
                                    title="Preview Surat"
                                  >
                                    <FileText size={12} />
                                    {actionLoading === req.id ? 'Loading...' : 'Preview Surat'}
                                  </button>
                                )}
                              </div>
                              <p className="text-xs text-gray-500 mb-3">ID Surat: {req.id} • Dibuat: {new Date(req.created_at).toLocaleString('id-ID')}</p>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm bg-gray-50 p-4 rounded-lg border border-gray-100">
                                <div>
                                  <span className="text-gray-500 block text-xs">Pemohon (NIK)</span>
                                  {profile?.role === 'operator' || profile?.role === 'admin' || profile?.role === 'administrator' ? (
                                    <a
                                      href={req.penduduk_detail?.id ? `/operator/data-penduduk/${req.penduduk_detail.id}` : '#'}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="font-semibold text-[#0f766e] hover:underline"
                                    >
                                      {req.nik}
                                    </a>
                                  ) : (
                                    <span className="font-semibold text-gray-800">{req.nik}</span>
                                  )}
                                </div>
                                <div>
                                  <span className="text-gray-500 block text-xs">Nama Lengkap</span>
                                  <span className="font-semibold text-gray-800">{req.field?.nama || '-'}</span>
                                </div>
                                <div className="md:col-span-2">
                                  <span className="text-gray-500 block text-xs mb-1">Berkas Lampiran</span>
                                  {Object.keys(req.field || {}).filter(k => k.startsWith('file_')).length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                      {Object.keys(req.field).filter(k => k.startsWith('file_')).map(k => (
                                        <a key={k} href={req.field[k]} download={k.replace('file_', '')} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] bg-white border border-gray-200 px-2 py-1 rounded text-[#0f766e] hover:bg-teal-50 hover:border-teal-200 transition-colors">
                                          <Paperclip size={12} />
                                          {k.replace('file_', '')}
                                        </a>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-xs text-gray-400 italic">Tidak ada berkas lampiran</span>
                                  )}
                                </div>
                                {req.komentar && (
                                  <div className="md:col-span-2 mt-2">
                                    <span className="text-gray-500 block text-xs mb-1">Komentar / Catatan</span>
                                    <div className="bg-orange-50 border border-orange-100 p-2 rounded text-xs text-orange-800">
                                      {req.komentar}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {req.final && req.level !== 3 && (
                                <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <span className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                    <CheckCircle size={16} className="text-green-600" /> Dokumen Final Tersedia
                                  </span>
                                  <a href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/jlke_data_surat/${req.final}`} target="_blank" rel="noreferrer" className="bg-[#0f766e] hover:bg-[#0d615a] text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors w-fit">
                                    <Download size={16} /> Unduh Surat Resmi
                                  </a>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-start lg:items-end gap-3 min-w-[200px]">
                            {/* Status Badge with manual override for Operator */}
                            {isDebugMode && (profile?.role === 'operator' || profile?.role === 'administrator') ? (
                              <div className="relative group w-full lg:w-auto">
                                <select
                                  disabled={actionLoading === req.id}
                                  value={req.level}
                                  onChange={(e) => handleAction(req.id, 'manual', parseInt(e.target.value))}
                                  className={`w-full appearance-none cursor-pointer px-4 py-2 pr-8 rounded-full text-xs font-bold font-mono outline-none border transition-colors ${getStatusColor(req.level)} border-transparent hover:border-gray-300`}
                                >
                                  {[0, 1, 2, 3, 4, 5, 6].map(lvl => (
                                    <option key={lvl} value={lvl}>{getStatusText(lvl)}</option>
                                  ))}
                                </select>
                                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-50" />
                              </div>
                            ) : (
                              <div className={`px-4 py-1.5 rounded-full text-xs font-bold ${getStatusColor(req.level)}`}>
                                {getStatusText(req.level)}
                              </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex flex-wrap lg:justify-end gap-2 mt-2 w-full">
                              {/* Operator: Buat Komentar */}
                              {isAllowedAccess('komentar', profile, req, profile?.role || '').success && (
                                <button onClick={() => handleKomentar(req.id, req.komentar)} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50">
                                  Buat Komentar
                                </button>
                              )}

                              {/* Operator/Kadus: Verifikasi Kadus */}
                              {isAllowedAccess('verifikasi_kadus', profile, req, profile?.role || '').success && (
                                <>
                                  <a href={`/layanan/surat-keterangan/edit/${req.id}`} className="flex-1 lg:flex-none text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 px-3 py-2 rounded-lg font-semibold transition-colors flex items-center justify-center gap-1">
                                    <Settings size={14} /> Edit
                                  </a>
                                  <button onClick={() => handleAction(req.id, 'verifikasi_kadus')} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-orange-500 text-white px-3 py-2 rounded-lg font-semibold hover:bg-orange-600 transition-colors disabled:opacity-50">
                                    Verifikasi Kadus
                                  </button>
                                </>
                              )}

                              {/* Operator: Proses */}
                              {isAllowedAccess('proses', profile, req, profile?.role || '').success && (
                                <button onClick={() => handleAction(req.id, 'proses')} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-blue-600 text-white px-3 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50">
                                  Proses Berkas
                                </button>
                              )}

                              {/* Warga/Operator: Batal */}
                              {isAllowedAccess('batal', profile, req, profile?.role || '').success && (
                                <button onClick={() => handleAction(req.id, 'batal')} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-red-100 text-red-700 hover:bg-red-200 px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50">
                                  Batalkan
                                </button>
                              )}

                              {/* Kepala Desa: Setujui */}
                              {isAllowedAccess('setujui', profile, req, profile?.role || '').success && profile?.role === 'kepala-desa' && (
                                <button onClick={() => handleAction(req.id, 'setujui')} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-yellow-500 text-white hover:bg-yellow-600 px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1">
                                  <Check size={14} /> Setujui
                                </button>
                              )}

                              {/* Operator: Download Final */}
                              {isAllowedAccess('upload', profile, req, profile?.role || '').success && (
                                <button onClick={() => handleDownloadFinal(req)} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-[#0f766e] text-white hover:bg-teal-700 px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1">
                                  <DownloadIcon size={14} /> Download Final
                                </button>
                              )}

                              {/* Operator: Upload Final */}
                              {isAllowedAccess('upload', profile, req, profile?.role || '').success && (
                                <button onClick={() => triggerUpload(req.id)} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-[#0f766e] text-white hover:bg-teal-700 px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1">
                                  <Upload size={14} /> Upload Final
                                </button>
                              )}

                              {/* Operator: Selesai */}
                              {isAllowedAccess('selesai', profile, req, profile?.role || '').success && (
                                <button onClick={() => handleAction(req.id, 'selesai')} disabled={actionLoading === req.id} className="flex-1 lg:flex-none text-xs bg-green-600 text-white hover:bg-green-700 px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1">
                                  <CheckCircle size={14} /> Serahkan / Selesai
                                </button>
                              )}

                              {/* State: Selesai */}
                              {req.level === 6 && (
                                <div className="text-xs text-green-700 font-bold bg-green-50 px-3 py-2 rounded-lg flex items-center gap-1 border border-green-100 w-full lg:w-auto justify-center">
                                  <CheckCircle size={14} /> Dokumen Selesai
                                </div>
                              )}

                              {/* Display Final Document */}
                              {req.final && (
                                <div className="w-full lg:w-auto text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded-lg border flex items-center gap-2">
                                  <FileText size={14} className="text-gray-400" />
                                  {req.final.split('/').pop()}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between bg-white px-4 py-3 border border-gray-200 rounded-xl mt-4">
                        <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                          <div>
                            <p className="text-sm text-gray-700">
                              Menampilkan <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> hingga <span className="font-medium">{Math.min(currentPage * itemsPerPage, filteredRequests.length)}</span> dari <span className="font-medium">{filteredRequests.length}</span> data
                            </p>
                          </div>
                          <div>
                            <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                              <button
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                              >
                                <span className="sr-only">Previous</span>
                                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                              </button>
                              {[...Array(totalPages)].map((_, i) => (
                                <button
                                  key={i + 1}
                                  onClick={() => setCurrentPage(i + 1)}
                                  className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${currentPage === i + 1
                                    ? 'z-10 bg-[#0f766e] border-[#0f766e] text-white'
                                    : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                                    }`}
                                >
                                  {i + 1}
                                </button>
                              ))}

                              <button
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                              >
                                <span className="sr-only">Next</span>
                                <ChevronRight className="h-5 w-5" aria-hidden="true" />
                              </button>
                            </nav>
                          </div>
                        </div>
                        {/* Mobile Pagination */}
                        <div className="flex flex-1 justify-between sm:hidden">
                          <button
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                            className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                          >
                            Sebelumnya
                          </button>
                          <button
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                            disabled={currentPage === totalPages}
                            className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                          >
                            Selanjutnya
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Hidden File Input for Upload Final */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleUploadFile}
        accept=".pdf,.doc,.docx,image/*"
        className="hidden"
      />

      {/* Preview Modal for Template Docx */}
      {previewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-4xl h-[85vh] rounded-2xl shadow-xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
              <h2 className="text-lg font-bold text-gray-800">Preview Template Dokumen (.docx)</h2>
              <button
                onClick={() => setPreviewUrl(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={24} />
              </button>
            </div>
            <div className="flex-1 bg-gray-100 p-2 relative">
              <iframe
                src={`https://docs.google.com/gview?url=${encodeURIComponent(previewUrl)}&embedded=true`}
                className="w-full h-full rounded bg-white shadow-sm"
                title="Document Preview"
              />
            </div>
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end shrink-0">
              <a
                href={previewUrl}
                download
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 bg-[#0f766e] text-white px-5 py-2.5 rounded-lg font-bold hover:bg-[#0d645d] transition-colors"
              >
                <FileText size={18} />
                Download Original File
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification Container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl shadow-lg border backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-2 ${toast.type === 'success'
                ? 'bg-emerald-50/95 border-emerald-200 text-emerald-900'
                : toast.type === 'warning'
                  ? 'bg-amber-50/95 border-amber-200 text-amber-900'
                  : toast.type === 'error'
                    ? 'bg-red-50/95 border-red-200 text-red-900'
                    : 'bg-teal-50/95 border-teal-200 text-teal-900'
              }`}
          >
            <div className="mt-0.5 shrink-0">
              {toast.type === 'success' && <CheckCircle className="w-5 h-5 text-emerald-600" />}
              {toast.type === 'warning' && <AlertCircle className="w-5 h-5 text-amber-600" />}
              {toast.type === 'error' && <XCircle className="w-5 h-5 text-red-600" />}
              {toast.type === 'info' && <Clock className="w-5 h-5 text-teal-600" />}
            </div>
            <div className="flex-1 text-xs">
              <h4 className="font-bold text-sm leading-tight mb-1">{toast.title}</h4>
              <p className="opacity-90 leading-relaxed">{toast.message}</p>
            </div>
            <button
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              className="text-gray-400 hover:text-gray-600 p-0.5 rounded transition-colors"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}

export default function SuratKeteranganStatus() {
  return (
    <Suspense fallback={<div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-teal-600 mb-4" /> Memuat data...</div>}>
      <SuratKeteranganStatusContent />
    </Suspense>
  );
}
