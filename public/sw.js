// Dynamic Cache Versioning dari URL Service Worker (contoh: /sw.js?v=1.0.0)
const swLocation = new URL(self.location.href);
const APP_VERSION = swLocation.searchParams.get('v') || '1.0.0';
const CACHE_NAME = `gampong-digital-v${APP_VERSION}`;
const IMAGE_CACHE_NAME = `gampong-digital-images-v${APP_VERSION}`;
const MAX_IMAGE_ENTRIES = 60; // Batasi jumlah entri gambar eksternal agar hemat storage

// Domain media eksternal yang diizinkan untuk di-cache (Supabase Storage & Portal Resmi)
const ALLOWED_REMOTE_HOSTS = [
  'ulxcuotiwzalyaiirgib.supabase.co',
  'ppqaflzryfmzglgutppi.supabase.co',
  'bandaacehkota.go.id',
];

const STATIC_ASSETS = [
  '/',
  '/tentang',
  '/layanan',
  '/layanan/surat',
  '/login',
  '/layanan/surat-keterangan/status',
  '/monitoring/surat-keterangan',
  '/layanan/surat-offline',
  '/operator/offline',
  '/profil-desa',
  '/offline-status.css',
  '/berita',
  '/agenda',
  '/galeri',
  '/kontak',
  `/icons/icon-192x192.png?v=${APP_VERSION}`,
  `/icons/icon-512x512.png?v=${APP_VERSION}`,
  `/manifest.webmanifest?v=${APP_VERSION}`,
];

// Helper: safe cache put dengan penanganan QuotaExceededError / Incognito mode
async function safeCachePut(cacheName, request, response) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response);
  } catch (err) {
    console.warn('[SW] Gagal menyimpan ke cache (kuota penuh / mode penyamaran):', err);
  }
}

// Helper: memangkas jumlah entri cache agar tidak membebani memori perangkat (FIFO)
async function trimCache(cacheName, maxItems) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxItems) {
      await cache.delete(keys[0]);
      trimCache(cacheName, maxItems);
    }
  } catch (err) {
    console.warn('[SW] Gagal memangkas cache:', err);
  }
}

// 1. Install: pre-cache aset statis secara fault-tolerant (Promise.allSettled)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        STATIC_ASSETS.map(async (url) => {
          try {
            const response = await fetch(url);
            if (response.ok) {
              await cache.put(url, response);
            } else {
              console.warn(`[SW] Lewati pre-cache (HTTP ${response.status}): ${url}`);
            }
          } catch (err) {
            console.warn(`[SW] Gagal pre-cache aset ${url}:`, err);
          }
        })
      );
    })
  );
});

// 2. Message: izinkan client meminta aktivasi versi baru (SKIP_WAITING) atau mendaftarkan rute dinamis surat
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  // A. Aktivasi versi baru secara mulus saat user klik Update pada UpdateNotification
  if (data.action === 'SKIP_WAITING' || data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  // B. Pre-caching rute dinamis surat (/layanan/surat-keterangan/[id]) via postMessage
  if (data.type === 'PRECACHE_SURAT_ROUTES') {
    const routes = data.routes;
    if (Array.isArray(routes) && routes.length > 0) {
      caches.open(CACHE_NAME).then((cache) => {
        routes.forEach((route) => {
          fetch(route)
            .then((response) => {
              if (response && response.ok) {
                cache.put(route, response.clone());
                console.log(`[SW] Pre-caching dinamis berhasil untuk rute: ${route}`);
              }
            })
            .catch((err) => {
              console.warn(`[SW] Pre-caching dinamis gagal untuk rute ${route}:`, err);
            });
        });
      });
    }
  }
});

// 3. Activate: bersihkan seluruh cache versi lama (Static & Remote Images)
self.addEventListener('activate', (event) => {
  const currentCaches = [CACHE_NAME, IMAGE_CACHE_NAME];
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !currentCaches.includes(key))
            .map((key) => {
              console.log(`[SW] Menghapus cache versi lama: ${key}`);
              return caches.delete(key);
            })
        )
      )
      .then(() => self.clients.claim())
  );
});

// 4. Fetch: strategi caching adaptif untuk offline & versioning
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // A. Penanganan Media Eksternal (Supabase Storage & Logo Kota) via Stale-While-Revalidate
  const isAllowedRemote = ALLOWED_REMOTE_HOSTS.includes(url.hostname) || url.hostname.endsWith('.supabase.co');
  if (isAllowedRemote) {
    event.respondWith(
      caches.open(IMAGE_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse.ok) {
              safeCachePut(IMAGE_CACHE_NAME, request, networkResponse.clone());
              trimCache(IMAGE_CACHE_NAME, MAX_IMAGE_ENTRIES);
            }
            return networkResponse;
          })
          .catch(() => cached);

        return cached || fetchPromise;
      })
    );
    return;
  }

  // Lewati request lintas domain lainnya
  if (url.origin !== self.location.origin) {
    return;
  }

  // B. Bypass rute internal dev Next.js, API, WebSocket, hot-update, dan ping
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/ping') ||
    url.pathname.startsWith('/__nextjs') ||
    url.pathname.includes('webpack') ||
    url.pathname.includes('turbopack') ||
    url.pathname.includes('hot-update') ||
    url.pathname.includes('connection-worker.js')
  ) {
    return;
  }

  // C. Cache Next.js build static assets (chunks, fonts, CSS) via Stale-While-Revalidate
  if (url.pathname.startsWith('/_next/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok) {
              safeCachePut(CACHE_NAME, request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cached);

        return cached || fetchPromise;
      })
    );
    return;
  }

  // D. Prioritas Rute Frontend (/) & Persuratan Offline (Cache-First 0ms dengan background revalidate)
  const isSuratDynamicRoute =
    (url.pathname.startsWith('/layanan/surat-keterangan/') ||
     url.pathname.startsWith('/layanan/surat-keterangan/edit/')) &&
    url.pathname !== '/layanan/surat-keterangan/status';

  const isPriorityOfflineRoute =
    url.pathname === '/' ||
    url.pathname === '/layanan/surat' ||
    url.pathname === '/login' ||
    url.pathname === '/layanan/surat-keterangan/status' ||
    url.pathname === '/monitoring/surat-keterangan' ||
    url.pathname === '/layanan/surat-offline' ||
    url.pathname === '/operator/offline' ||
    url.pathname === '/profil-desa' ||
    isSuratDynamicRoute ||
    url.pathname === '/offline-status.css';

  if (isPriorityOfflineRoute) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cachedResponse = await cache.match(request);

        // Background stale-while-revalidate jika network online
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok) {
              safeCachePut(CACHE_NAME, request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => null);

        // Jika rute sudah ada di cache -> respon instan 0ms!
        if (cachedResponse) {
          return cachedResponse;
        }

        // Jika belum ada di cache, coba fetch dari network
        const networkRes = await fetchPromise;
        if (networkRes) {
          return networkRes;
        }

        // Fallback cerdas saat offline untuk rute dinamis /layanan/surat-keterangan/[id]:
        if (isSuratDynamicRoute) {
          const keys = await cache.keys();
          const cachedSuratKey = keys.find(
            (k) => k.url.includes('/layanan/surat-keterangan/') && !k.url.includes('/status')
          );
          if (cachedSuratKey) {
            const fallbackSurat = await cache.match(cachedSuratKey);
            if (fallbackSurat) return fallbackSurat;
          }
          const fallbackStatus = await cache.match('/layanan/surat-keterangan/status');
          if (fallbackStatus) return fallbackStatus;
        }

        // Fallback khusus rute /layanan/surat
        if (url.pathname === '/layanan/surat') {
          const fallbackSuratList = await cache.match('/layanan/surat');
          if (fallbackSuratList) return fallbackSuratList;
        }

        // Fallback khusus rute /login
        if (url.pathname === '/login') {
          const fallbackLogin = await cache.match('/login');
          if (fallbackLogin) return fallbackLogin;
        }

        // Fallback ke cache root '/' jika ada
        const fallbackRoot = await cache.match('/');
        if (fallbackRoot) return fallbackRoot;

        return new Response('Halaman sedang offline', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
    );
    return;
  }

  // E. Network-first strategy untuk halaman navigasi HTML umum (selalu coba konten terkini, fallback ke cache)
  if (request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            safeCachePut(CACHE_NAME, request, response.clone());
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return caches.match('/');
        })
    );
    return;
  }

  // F. Cache-first strategy untuk aset statis lokal (ikon, gambar lokal, manifest)
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return caches.match(request, { ignoreSearch: true }).then((cachedIgnoreSearch) => {
        if (cachedIgnoreSearch) return cachedIgnoreSearch;
        return fetch(request).then((response) => {
          if (response.ok) {
            safeCachePut(CACHE_NAME, request, response.clone());
          }
          return response;
        });
      });
    })
  );
});

// 5. Push notification handler
self.addEventListener('push', (event) => {
  if (!event.data) return;
  const data = event.data.json();
  const options = {
    body: data.body || 'Ada informasi baru dari Gampong Jeulingke',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-72x72.png',
    vibrate: [100, 50, 100],
    data: { url: data.url || '/' },
  };
  event.waitUntil(
    self.registration.showNotification(
      data.title || 'Gampong Jeulingke Digital',
      options
    )
  );
});

// 6. Notification click: open app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((clientList) => {
      const targetUrl = event.notification.data?.url || '/';
      for (const client of clientList) {
        if (client.url === targetUrl && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
    })
  );
});
