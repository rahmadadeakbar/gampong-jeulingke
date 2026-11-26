'use client';

import { useState, useEffect } from 'react';
import { RefreshCw, X, Sparkles } from 'lucide-react';

export default function UpdateNotification() {
  const [showPrompt, setShowPrompt] = useState<boolean>(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    navigator.serviceWorker.getRegistration().then((registration) => {
      if (!registration) return;

      // Jika ada service worker baru yang sudah terpasang dan sedang menunggu
      if (registration.waiting) {
        setWaitingWorker(registration.waiting);
        setShowPrompt(true);
      }

      // Deteksi ketika ada service worker baru yang sedang dalam proses instalasi
      registration.onupdatefound = () => {
        const installingWorker = registration.installing;
        if (!installingWorker) return;

        installingWorker.onstatechange = () => {
          if (
            installingWorker.state === 'installed' &&
            navigator.serviceWorker.controller
          ) {
            setWaitingWorker(installingWorker);
            setShowPrompt(true);
          }
        };
      };
    });

    // Saat service worker baru resmi mengambil alih, segarkan halaman secara mulus
    const handleControllerChange = () => {
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
    };
  }, []);

  const handleUpdate = () => {
    if (waitingWorker) {
      setIsUpdating(true);
      waitingWorker.postMessage({ action: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-6 left-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-300">
      <div className="bg-[#073e3b] text-white border border-teal-500/30 shadow-2xl rounded-2xl p-4 flex items-start gap-4 max-w-sm backdrop-blur-md">
        <div className="p-2.5 bg-teal-500/20 text-teal-300 rounded-xl shrink-0 mt-0.5">
          <Sparkles size={20} className={isUpdating ? 'animate-spin' : ''} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-bold text-white text-sm">Pembaruan Tersedia</h4>
            <button
              onClick={() => setShowPrompt(false)}
              className="text-teal-300/70 hover:text-white p-1 rounded-md transition-colors"
              aria-label="Tutup"
            >
              <X size={16} />
            </button>
          </div>
          <p className="text-xs text-teal-100/80 mt-1 mb-3 leading-relaxed">
            Versi terbaru aplikasi siap dipasang dengan peningkatan performa dan data aset terkini.
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={handleUpdate}
              disabled={isUpdating}
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-teal-500 hover:bg-teal-400 text-teal-950 px-3.5 py-1.5 rounded-lg transition-all shadow-sm active:scale-95 disabled:opacity-50"
            >
              <RefreshCw size={13} className={isUpdating ? 'animate-spin' : ''} />
              {isUpdating ? 'Memperbarui...' : 'Perbarui Sekarang'}
            </button>
            <button
              onClick={() => setShowPrompt(false)}
              className="text-xs font-medium text-teal-200/80 hover:text-white hover:bg-teal-800/40 px-2.5 py-1.5 rounded-lg transition-colors"
            >
              Nanti
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
