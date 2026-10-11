'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FileEdit } from 'lucide-react';

export default function DraftNotification() {
  const [draftUrl, setDraftUrl] = useState<string | null>(null);
  const pathname = usePathname();

  const checkDraft = () => {
    try {
      const dataStr = localStorage.getItem('draft_data_penduduk');
      if (dataStr) {
        const data = JSON.parse(dataStr);
        if (data && data.url) {
          setDraftUrl(data.url);
          return;
        }
      }
      setDraftUrl(null);
    } catch (e) {
      setDraftUrl(null);
    }
  };

  useEffect(() => {
    checkDraft();

    // Listen to storage changes
    const handleStorage = () => checkDraft();
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, [pathname]);

  if (!draftUrl) return null;
  // Sembunyikan notifikasi jika user sudah berada di halaman draf tersebut
  if (pathname === draftUrl) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-300">
      <div className="bg-white border border-yellow-200 shadow-xl rounded-2xl p-4 flex items-start gap-4 max-w-sm">
        <div className="p-2 bg-yellow-50 text-yellow-600 rounded-lg shrink-0">
          <FileEdit size={24} />
        </div>
        <div className="flex-1">
          <h4 className="font-bold text-gray-900 text-sm">Draf Surat Belum Terkirim</h4>
          <p className="text-xs text-gray-600 mt-1 mb-3">
            Anda memiliki draf surat yang belum selesai diajukan. Lanjutkan pengajuan surat Anda?
          </p>
          <div className="flex gap-2">
            <Link 
              href={draftUrl}
              className="text-xs font-bold bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Lanjutkan
            </Link>
            <button 
              onClick={() => {
                if(confirm('Apakah Anda yakin ingin menghapus draf ini?')) {
                  localStorage.removeItem('draft_data_penduduk');
                  window.dispatchEvent(new Event('storage'));
                  setDraftUrl(null);
                }
              }}
              className="text-xs font-semibold text-gray-600 hover:bg-gray-100 px-3 py-2 rounded-lg transition-colors border border-gray-200"
            >
              Hapus
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
