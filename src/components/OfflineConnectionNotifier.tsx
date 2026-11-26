'use client';

import { useEffect, useState, useRef } from 'react';
import { Wifi, WifiOff, RefreshCw, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { suratService } from '@/lib/suratService';
import { db } from '@/lib/dexie';

interface WorkerMessageData {
  type: 'CONNECTION_STATUS' | 'SYNC_STATUS';
  isOnline?: boolean;
  syncState?: 'idle' | 'syncing' | 'synced' | 'pending';
  pendingCount?: number;
  message?: string;
  triggerAutoSync?: boolean;
  count?: number;
  force?: boolean;
}

// Validasi koneksi langsung ke endpoint Cloud (bukan localhost) untuk memastikan akses internet riil
async function pingSupabaseConnectivity(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000); // Timeout 7 detik untuk mengakomodasi jaringan lambat
    // Ping domain Supabase Cloud eksternal dengan no-cors & no-store agar bypass seluruh cache Service Worker
    const pingEndpoint = process.env.NEXT_PUBLIC_SUPABASE_URL 
      ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/?_t=${Date.now()}`
      : `/api/ping?_t=${Date.now()}`;
    await fetch(pingEndpoint, {
      method: 'HEAD',
      mode: 'no-cors',
      cache: 'no-store',
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    return true;
  } catch {
    return false;
  }
}

export default function OfflineConnectionNotifier() {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (typeof window !== 'undefined') return navigator.onLine;
    return true;
  });
  const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'synced' | 'pending'>('idle');
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [toast, setToast] = useState<{
    type: 'online' | 'offline' | 'syncing' | 'synced' | 'pending';
    title: string;
    message: string;
  } | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isOnlineRef = useRef<boolean>(isOnline);
  isOnlineRef.current = isOnline;
  const isVerifyingRef = useRef<boolean>(false);

  const showToast = (
    type: 'online' | 'offline' | 'syncing' | 'synced' | 'pending',
    title: string,
    message: string,
    durationMs: number = 4500
  ) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ type, title, message });
    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
    }, durationMs);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Verifikasi konektivitas riil (di main thread secara independen)
    const verifyMainThreadConnectivity = async (isInitial = false) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('is_app_offline', 'true');
        }
        if (isOnlineRef.current) {
          setIsOnline(false);
          if (!isInitial) {
            showToast('offline', 'Mode Offline 0ms Aktif', 'Koneksi internet terputus. Sistem beralih ke penyimpanan lokal IndexedDB.');
          }
        }
        return false;
      }

      if (isVerifyingRef.current) return isOnlineRef.current;
      isVerifyingRef.current = true;

      try {
        const hasInternet = await pingSupabaseConnectivity();
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('is_app_offline', hasInternet ? 'false' : 'true');
        }
        const previousState = isOnlineRef.current;

        if (previousState !== hasInternet) {
          setIsOnline(hasInternet);
          if (!isInitial) {
            if (hasInternet) {
              showToast('online', 'Koneksi Pulih', 'Koneksi internet terhubung kembali. Memulai auto-sync...');
              suratService.bulkAutoUpload().catch(() => {});
            } else {
              showToast('offline', 'Mode Offline 0ms Aktif', 'Koneksi internet terputus. Sistem beralih ke penyimpanan lokal IndexedDB.');
            }
          }
        }
        return hasInternet;
      } finally {
        isVerifyingRef.current = false;
      }
    };

    // Jalankan verifikasi koneksi segera pada saat awal komponen dimuat
    verifyMainThreadConnectivity(true);

    // Heartbeat berkala di main thread setiap 8 detik (disesuaikan dengan timeout 7 detik)
    const pingInterval = setInterval(() => {
      verifyMainThreadConnectivity(false);
    }, 8000);

    // Listener native browser di main thread
    const handleWindowOnline = async () => {
      const ok = await verifyMainThreadConnectivity(false);
      if (ok && workerRef.current) {
        workerRef.current.postMessage({ type: 'CHECK_NOW' });
      }
    };

    const handleWindowOffline = () => {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('is_app_offline', 'true');
      }
      setIsOnline(false);
      showToast('offline', 'Mode Offline 0ms Aktif', 'Koneksi internet terputus. Sistem beralih ke penyimpanan lokal IndexedDB.');
      if (workerRef.current) {
        workerRef.current.postMessage({ type: 'CHECK_NOW' });
      }
    };

    window.addEventListener('online', handleWindowOnline);
    window.addEventListener('offline', handleWindowOffline);

    // Hitung data lokal yang pending di IndexedDB
    const checkPendingData = async () => {
      try {
        const count = await db.local_data_surat.where('id').above(0).count();
        setPendingCount(count);
        if (workerRef.current && count > 0) {
          workerRef.current.postMessage({ type: 'NOTIFY_SYNC_PENDING', count });
        }
      } catch {
        // ignore
      }
    };
    checkPendingData();

    // Buat Dedicated Web Worker dengan versi anti-cache
    if (window.Worker) {
      try {
        const worker = new Worker('/connection-worker.js?v=6');
        workerRef.current = worker;

        const pingEndpoint = process.env.NEXT_PUBLIC_SUPABASE_URL 
          ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/`
          : `${window.location.origin}/api/ping`;
        worker.postMessage({ type: 'INIT_CONFIG', pingUrl: pingEndpoint });

        worker.onmessage = async (e: MessageEvent<WorkerMessageData>) => {
          const data = e.data;
          if (!data) return;

          if (data.type === 'CONNECTION_STATUS') {
            // Jika browser window jelas offline, jangan izinkan worker mengklaim online
            if (typeof navigator !== 'undefined' && !navigator.onLine) {
              setIsOnline(false);
              return;
            }

            const nextOnline = Boolean(data.isOnline);
            const prev = isOnlineRef.current;

            if (prev !== nextOnline) {
              setIsOnline(nextOnline);

              if (nextOnline) {
                showToast(
                  'online',
                  'Koneksi Pulih',
                  data.message || 'Koneksi internet terhubung. Menyinkronkan data otomatis...'
                );

                if (data.triggerAutoSync) {
                  try {
                    worker.postMessage({ type: 'NOTIFY_SYNC_START' });
                    const res = await suratService.bulkAutoUpload();
                    if (res.success) {
                      worker.postMessage({ type: 'NOTIFY_SYNC_SUCCESS', count: res.updatedCount || 0 });
                    }
                  } catch (err) {
                    console.warn('[OfflineConnectionNotifier] Auto-sync gagal:', err);
                  }
                }
              } else {
                showToast(
                  'offline',
                  'Mode Offline 0ms Aktif',
                  data.message || 'Koneksi internet terputus. Seluruh proses dan verifikasi tersimpan di IndexedDB lokal.'
                );
              }
            }
          } else if (data.type === 'SYNC_STATUS') {
            if (data.syncState) setSyncState(data.syncState);
            if (data.pendingCount !== undefined) setPendingCount(data.pendingCount);

            if (data.syncState === 'synced') {
              showToast(
                'synced',
                'Sinkronisasi Berhasil',
                data.message || 'Seluruh data lokal berhasil disinkronkan ke server.'
              );
            } else if (data.syncState === 'syncing') {
              setToast({
                type: 'syncing',
                title: 'Sinkronisasi Aktif',
                message: 'Sedang mengunggah data lokal ke server...'
              });
            }
          }
        };

        // Kirim sinyal INIT ke worker
        worker.postMessage({ type: 'INIT' });
      } catch (err) {
        console.warn('[OfflineConnectionNotifier] Web Worker tidak dapat diinisialisasi:', err);
      }
    }

    // Listener custom event jika IndexedDB lokal diupdate dari komponen lain
    const handleLocalUpdate = () => {
      checkPendingData();
    };
    window.addEventListener('local_data_surat_updated', handleLocalUpdate);
    window.addEventListener('storage', handleLocalUpdate);

    return () => {
      clearInterval(pingInterval);
      window.removeEventListener('online', handleWindowOnline);
      window.removeEventListener('offline', handleWindowOffline);
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      window.removeEventListener('local_data_surat_updated', handleLocalUpdate);
      window.removeEventListener('storage', handleLocalUpdate);
    };
  }, []);

  return (
    <>
      {/* Toast Notifikasi Status Koneksi & Sinkronisasi */}
      {toast && (
        <div
          className={`offline-toast fixed top-5 right-5 z-[9999] flex items-start gap-3 p-4 rounded-xl shadow-xl border bg-white max-w-sm sm:max-w-md transition-all duration-300 animate-in slide-in-from-top-4 ${
            toast.type === 'offline'
              ? 'border-red-300 text-red-900'
              : toast.type === 'online'
              ? 'border-teal-300 text-teal-900'
              : toast.type === 'syncing'
              ? 'border-blue-300 text-blue-900'
              : 'border-emerald-300 text-emerald-900'
          }`}
        >
          <div className="shrink-0 mt-0.5">
            {toast.type === 'offline' && <WifiOff className="text-red-500" size={20} />}
            {toast.type === 'online' && <Wifi className="text-teal-600" size={20} />}
            {toast.type === 'syncing' && <RefreshCw className="text-blue-500 animate-spin" size={20} />}
            {toast.type === 'synced' && <CheckCircle2 className="text-emerald-500" size={20} />}
            {toast.type === 'pending' && <AlertTriangle className="text-amber-500" size={20} />}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-bold tracking-tight">{toast.title}</h4>
            <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">{toast.message}</p>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-md transition-colors"
            aria-label="Tutup notifikasi"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Floating Status Badge (Pojok Kanan Bawah, diberi jarak pada layar mobile agar tidak menutupi bottom nav) */}
      <div
        className={`fixed bottom-20 md:bottom-4 right-3 md:right-4 z-[90] flex items-center gap-2.5 px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg backdrop-blur border transition-all duration-300 ${
          isOnline
            ? 'bg-teal-50/90 text-teal-800 border-teal-200 hover:bg-teal-100'
            : 'bg-red-50/90 text-red-800 border-red-200 hover:bg-red-100'
        }`}
        title={isOnline ? 'Terhubung ke server' : 'Mode offline 0ms aktif'}
      >
        <span className="relative flex h-2 w-2">
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              isOnline ? 'bg-teal-400' : 'bg-red-400'
            }`}
          ></span>
          <span
            className={`relative inline-flex rounded-full h-2 w-2 ${
              isOnline ? 'bg-teal-500' : 'bg-red-500'
            }`}
          ></span>
        </span>

        <span className="flex items-center gap-1.5">
          {isOnline ? (
            <>
              <Wifi size={13} className="text-teal-600" />
              <span>Online</span>
            </>
          ) : (
            <>
              <WifiOff size={13} className="text-red-500" />
              <span>Offline 0ms</span>
            </>
          )}
        </span>

        {syncState === 'syncing' && (
          <span className="flex items-center gap-1 text-blue-600 pl-1 border-l border-gray-300">
            <RefreshCw size={11} className="animate-spin" />
            <span className="text-[10px]">Sync...</span>
          </span>
        )}

        {pendingCount > 0 && !isOnline && (
          <span className="bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded-full text-[10px]">
            {pendingCount} draft
          </span>
        )}
      </div>
    </>
  );
}
