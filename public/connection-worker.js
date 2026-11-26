/**
 * Gampong Digital - Dedicated Connection & Sync Detection Web Worker
 * File: public/connection-worker.js
 * Berjalan di background thread independen untuk memantau status jaringan dan sinkronisasi.
 */

let isOnline = false; // Default false sampai terverifikasi riil
let hasVerifiedOnce = false;
let syncState = 'idle'; // 'idle' | 'syncing' | 'synced' | 'pending'
let pendingCount = 0;
let isPinging = false;
let configuredPingUrl = null;

// Kirim status ke thread utama
function broadcastStatus(forceBroadcast = false) {
  self.postMessage({
    type: 'CONNECTION_STATUS',
    isOnline,
    syncState,
    pendingCount,
    message: isOnline
      ? 'Koneksi internet aktif'
      : 'Koneksi terputus. Mode Offline 0ms aktif',
    timestamp: Date.now(),
    force: forceBroadcast
  });
}

// Handler event online browser
self.addEventListener('online', () => {
  checkRealConnectivity();
});

// Handler event offline browser
self.addEventListener('offline', () => {
  isOnline = false;
  hasVerifiedOnce = true;
  self.postMessage({
    type: 'CONNECTION_STATUS',
    isOnline: false,
    syncState,
    pendingCount,
    message: 'Koneksi terputus. Seluruh proses dan verifikasi beralih ke Mode Offline 0ms.',
    timestamp: Date.now()
  });
});

// Heartbeat berkala untuk memvalidasi koneksi riil ke Supabase Cloud
async function checkRealConnectivity() {
  // 1. Cek navigator.onLine terlebih dahulu
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const wasOnline = isOnline;
    isOnline = false;
    hasVerifiedOnce = true;
    if (wasOnline || !hasVerifiedOnce) {
      self.postMessage({
        type: 'CONNECTION_STATUS',
        isOnline: false,
        syncState,
        pendingCount,
        message: 'Koneksi terputus. Mode Offline 0ms aktif.',
        timestamp: Date.now()
      });
    }
    return;
  }

  if (isPinging) return;
  isPinging = true;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000); // Timeout 7 detik

    const targetUrl = configuredPingUrl
      ? `${configuredPingUrl}${configuredPingUrl.includes('?') ? '&' : '?'}_t=${Date.now()}`
      : `${self.location.origin}/api/ping?_t=${Date.now()}`;

    // Ping endpoint dengan timestamp unik agar tidak ter-cache oleh browser/proxy
    await fetch(targetUrl, {
      method: 'HEAD',
      mode: 'no-cors',
      cache: 'no-store',
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    const wasOnline = isOnline;
    isOnline = true;
    if (!wasOnline || !hasVerifiedOnce) {
      hasVerifiedOnce = true;
      self.postMessage({
        type: 'CONNECTION_STATUS',
        isOnline: true,
        syncState,
        pendingCount,
        message: 'Koneksi internet terverifikasi pulih. Menjalankan auto-sync...',
        triggerAutoSync: wasOnline === false,
        timestamp: Date.now()
      });
    }
  } catch (err) {
    const wasOnline = isOnline;
    isOnline = false;
    if (wasOnline || !hasVerifiedOnce) {
      hasVerifiedOnce = true;
      self.postMessage({
        type: 'CONNECTION_STATUS',
        isOnline: false,
        syncState,
        pendingCount,
        message: 'Koneksi internet terputus. Sistem beralih ke penyimpanan lokal IndexedDB.',
        timestamp: Date.now()
      });
    }
  } finally {
    isPinging = false;
  }
}

// Cek koneksi segera saat worker diinisialisasi
checkRealConnectivity();

// Interval heartbeat setiap 8 detik (disesuaikan dengan batas timeout 7 detik)
setInterval(checkRealConnectivity, 8000);

// Handler pesan dari thread utama
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || !data.type) return;

  switch (data.type) {
    case 'INIT_CONFIG':
      if (data.pingUrl) {
        configuredPingUrl = data.pingUrl;
        checkRealConnectivity();
      }
      break;

    case 'CHECK_NOW':
    case 'INIT':
      checkRealConnectivity();
      break;

    case 'NOTIFY_SYNC_START':
      syncState = 'syncing';
      self.postMessage({
        type: 'SYNC_STATUS',
        isOnline,
        syncState: 'syncing',
        pendingCount,
        message: 'Sedang menyinkronkan data dengan server...',
        timestamp: Date.now()
      });
      break;

    case 'NOTIFY_SYNC_SUCCESS':
      syncState = 'synced';
      pendingCount = 0;
      self.postMessage({
        type: 'SYNC_STATUS',
        isOnline,
        syncState: 'synced',
        count: data.count || 0,
        pendingCount: 0,
        message: `Sinkronisasi selesai: ${data.count || 0} data berhasil diselaraskan ke server.`,
        timestamp: Date.now()
      });
      break;

    case 'NOTIFY_SYNC_PENDING':
      syncState = 'pending';
      pendingCount = data.count || 1;
      self.postMessage({
        type: 'SYNC_STATUS',
        isOnline,
        syncState: 'pending',
        pendingCount,
        message: `${pendingCount} perubahan tersimpan di IndexedDB lokal (akan diunggah saat online).`,
        timestamp: Date.now()
      });
      break;

    default:
      break;
  }
});
