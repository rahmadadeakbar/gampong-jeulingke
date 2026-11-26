'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { RefreshCw, CheckCircle2, AlertCircle, X, ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import { suratService } from '@/lib/suratService';

type SyncStatus = 'idle' | 'uploading' | 'downloading' | 'success' | 'error';

export default function SyncNotification() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState<SyncStatus>('idle');
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const autoHideTimerRef = useRef<NodeJS.Timeout | null>(null);

  const clearTimer = () => {
    if (autoHideTimerRef.current) {
      clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  };

  const runPostLoginSync = async () => {
    clearTimer();
    setVisible(true);
    setStatus('uploading');
    setTitle('Sinkronisasi Surat Menyurat');
    setDetail('1/2 Mengunggah data lokal ke server (bulk auto upload)...');

    try {
      const res = await suratService.postLoginSync((step, data) => {
        if (step === 'uploading') {
          setStatus('uploading');
          setTitle('Sinkronisasi Surat (Langkah 1/2)');
          setDetail('Mengunggah data lokal ke server (bulk auto upload)...');
        } else if (step === 'downloading') {
          setStatus('downloading');
          setTitle('Sinkronisasi Surat (Langkah 2/2)');
          setDetail('Mengunduh data surat terbaru dari server (bulk auto download)...');
        } else if (step === 'done') {
          setStatus('success');
          setTitle('Sinkronisasi Surat Selesai');
          const upCount = data?.upload?.updatedCount ?? 0;
          const dlCount = data?.download?.count ?? 0;
          setDetail(`${upCount} data lokal diunggah/diupdate di server, ${dlCount} data surat disinkronkan ke lokal.`);
        }
      });

      if (!res.success && res.error) {
        setStatus('error');
        setTitle('Sinkronisasi Terkendala');
        setDetail(res.error);
      }

      // Auto-hide setelah 6 detik jika sukses atau error
      autoHideTimerRef.current = setTimeout(() => {
        setVisible(false);
      }, 6000);
    } catch (err: any) {
      console.error('[SyncNotification] Error:', err);
      setStatus('error');
      setTitle('Sinkronisasi Surat Gagal');
      setDetail(err.message || 'Terjadi kesalahan saat sinkronisasi');

      autoHideTimerRef.current = setTimeout(() => {
        setVisible(false);
      }, 6000);
    }
  };

  useEffect(() => {
    // Sembunyikan dan jangan picu pada halaman login
    if (pathname === '/login') {
      setVisible(false);
      return;
    }

    // Periksa apakah ada flag pending_login_sync setelah berhasil login
    const isPending = localStorage.getItem('pending_login_sync');
    if (isPending === 'true') {
      const userSession = localStorage.getItem('user_session');
      // Hanya jalankan jika sesi user tersimpan di local storage
      if (!userSession) {
        localStorage.removeItem('pending_login_sync');
        return;
      }
      localStorage.removeItem('pending_login_sync');
      // Beri sedikit jeda agar rute dan sesi peramban telah stabil
      const timer = setTimeout(() => {
        runPostLoginSync();
      }, 350);
      return () => clearTimeout(timer);
    }

    // Dengarkan event kustom untuk pemanggilan manual/programatik
    const handleTrigger = () => {
      runPostLoginSync();
    };
    window.addEventListener('trigger_post_login_sync', handleTrigger);

    return () => {
      clearTimer();
      window.removeEventListener('trigger_post_login_sync', handleTrigger);
    };
  }, [pathname]);

  if (!visible) return null;

  return (
    <div className="fixed top-6 right-6 z-50 animate-in slide-in-from-top-4 fade-in duration-300 max-w-sm w-full">
      <div
        className={`rounded-2xl p-4 shadow-2xl border backdrop-blur-md transition-all ${
          status === 'error'
            ? 'bg-rose-50/95 border-rose-200 text-rose-950'
            : status === 'success'
            ? 'bg-emerald-50/95 border-emerald-200 text-emerald-950'
            : 'bg-white/95 border-[#0f766e]/30 text-gray-900'
        }`}
      >
        <div className="flex items-start gap-3">
          {/* Status Icon */}
          <div className="shrink-0 mt-0.5">
            {status === 'uploading' && (
              <div className="p-2 rounded-xl bg-[#0f766e]/10 text-[#0f766e]">
                <ArrowUpCircle size={22} className="animate-bounce" />
              </div>
            )}
            {status === 'downloading' && (
              <div className="p-2 rounded-xl bg-[#0f766e]/10 text-[#0f766e]">
                <ArrowDownCircle size={22} className="animate-bounce" />
              </div>
            )}
            {status === 'success' && (
              <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 size={22} />
              </div>
            )}
            {status === 'error' && (
              <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
                <AlertCircle size={22} />
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold truncate">{title}</h4>
              <button
                onClick={() => {
                  clearTimer();
                  setVisible(false);
                }}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-black/5 transition-colors"
                title="Tutup"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-xs text-gray-600 mt-1 leading-relaxed">{detail}</p>

            {/* Visual Step Indicator saat proses berlangsung */}
            {(status === 'uploading' || status === 'downloading') && (
              <div className="mt-3 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-[#0f766e] transition-all duration-500 rounded-full ${
                      status === 'uploading' ? 'w-1/2 animate-pulse' : 'w-full'
                    }`}
                  />
                </div>
                <span className="text-[10px] font-semibold text-[#0f766e] shrink-0">
                  {status === 'uploading' ? '1/2 Upload' : '2/2 Download'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
