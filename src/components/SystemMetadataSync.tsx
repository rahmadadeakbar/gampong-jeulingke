'use client';

import { useEffect } from 'react';
import { systemDb } from '@/lib/systemDb';
import { getSystemConfigAction } from '@/actions/system.action';

export default function SystemMetadataSync() {
  useEffect(() => {
    let isMounted = true;

    const applyMetadata = (data: Record<string, any>) => {
      if (!data) return;
      const titleVal = data['label']?.value || data['label'];
      const descVal = data['deskripsi']?.value || data['deskripsi'];

      if (titleVal && typeof titleVal === 'string') {
        document.title = titleVal;
      }
      if (descVal && typeof descVal === 'string') {
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc) {
          metaDesc.setAttribute('content', descVal);
        }
      }
    };

    // 1. Load data dari indexdb local_data_system melalui dexie.js lalu gunakan data tersebut
    if (systemDb) {
      systemDb.local_data_system
        .get('system_config')
        .then((cached) => {
          if (isMounted && cached && cached.data) {
            applyMetadata(cached.data);
          }
        })
        .catch((err) => {
          console.warn('[SystemMetadataSync] Gagal memuat cache system dari Dexie:', err);
        });
    }

    // 2. Load data dari server (getSystemConfigAction) secara async -> simpan ke indexdb local_data_system -> timpa kembali data
    Promise.race([
      getSystemConfigAction(),
      new Promise<any>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT_4S')), 4000))
    ])
      .then(async (res) => {
        if (!isMounted) return;
        if (res.success && res.data) {
          if (systemDb) {
            try {
              await systemDb.local_data_system.put({
                id: 'system_config',
                data: res.data,
                updated_at: new Date().toISOString(),
              });
            } catch (err) {
              console.warn('[SystemMetadataSync] Gagal menyimpan cache system ke Dexie:', err);
            }
          }
          applyMetadata(res.data);
        }
      })
      .catch((err) => {
        console.warn('[SystemMetadataSync] Timeout/Error fetching system info (tetap menggunakan cache Dexie):', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return null;
}
