'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { 
  PenTool, RotateCcw, Save, CheckCircle2, AlertCircle, 
  ShieldAlert, Image as ImageIcon, Download, RefreshCw, FileSignature, Info
} from 'lucide-react';
import { getCurrentProfileAction } from '@/actions/auth.action';
import { saveTandatanganAction, getTandatanganStatusAction } from '@/actions/surat.action';

export default function TandatanganPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  // Existing signature state
  const [existingSignature, setExistingSignature] = useState<{ exists: boolean; url: string | null }>({
    exists: false,
    url: null,
  });
  const [existingLoading, setExistingLoading] = useState(true);
  const [previewVersion, setPreviewVersion] = useState(Date.now());

  // Canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  // Check role authorization on mount
  useEffect(() => {
    async function checkRole() {
      try {
        const res = await getCurrentProfileAction();
        if (res.success && res.profile) {
          if (res.profile.role === 'kepala-desa') {
            setAuthorized(true);
          } else {
            // Role lain tidak memiliki izin akses ke halaman ini
            setAuthorized(false);
            setTimeout(() => {
              router.push(`/${res.profile?.role || 'operator'}`);
            }, 1500);
          }
        } else {
          router.push('/login?redirect=/tandatangan');
        }
      } catch (err) {
        console.error('Auth verification error:', err);
        router.push('/login?redirect=/tandatangan');
      } finally {
        setLoading(false);
      }
    }
    checkRole();
  }, [router]);

  // Load existing signature from Supabase Storage
  const loadExistingSignature = useCallback(async () => {
    setExistingLoading(true);
    try {
      const res = await getTandatanganStatusAction();
      if (res.success) {
        setExistingSignature({
          exists: res.exists,
          url: res.url || null,
        });
      }
    } catch (err) {
      console.error('Failed to load existing signature:', err);
    } finally {
      setExistingLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authorized) {
      loadExistingSignature();
    }
  }, [authorized, loadExistingSignature]);

  // Initialize Canvas with proper High-DPI scaling
  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    // Set actual render resolution
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#0f172a'; // Deep slate ink color
  }, []);

  useEffect(() => {
    if (!authorized) return;

    // Small delay to ensure DOM dimensions are ready
    const timer = setTimeout(() => {
      setupCanvas();
    }, 100);

    const handleResize = () => {
      // Note: Re-setting canvas size clears it, only run if untouched
      if (!hasDrawn) {
        setupCanvas();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, [authorized, hasDrawn, setupCanvas]);

  // Helper to get touch/mouse coordinates relative to canvas
  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    if ('touches' in e && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    } else if ('clientX' in e) {
      return {
        x: (e as React.MouseEvent<HTMLCanvasElement>).clientX - rect.left,
        y: (e as React.MouseEvent<HTMLCanvasElement>).clientY - rect.top,
      };
    }
    return { x: 0, y: 0 };
  };

  // Canvas drawing handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coords = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
    setIsDrawing(true);
    setHasDrawn(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coords = getCoordinates(e);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.closePath();
    setIsDrawing(false);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
    setStatusMessage(null);
  };

  const handleSave = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawn) {
      setStatusMessage({
        type: 'error',
        text: 'Silakan goreskan tanda tangan Anda pada kanvas terlebih dahulu sebelum menyimpan.',
      });
      return;
    }

    setIsSaving(true);
    setStatusMessage(null);

    try {
      // Export canvas content as transparent PNG blob
      canvas.toBlob(async (blob) => {
        if (!blob) {
          setStatusMessage({ type: 'error', text: 'Gagal memproses gambar tanda tangan.' });
          setIsSaving(false);
          return;
        }

        const formData = new FormData();
        formData.append('file', blob, 'tandatangan.png');

        const res = await saveTandatanganAction(formData);

        if (res.success) {
          setStatusMessage({
            type: 'success',
            text: 'Tanda tangan resmi Keuchik berhasil disimpan ke bucket jlke_data_surat sebagai tandatangan.png!',
          });
          setPreviewVersion(Date.now());
          loadExistingSignature();
        } else {
          setStatusMessage({
            type: 'error',
            text: res.error || 'Gagal menyimpan tanda tangan ke storage.',
          });
        }
        setIsSaving(false);
      }, 'image/png');
    } catch (err: any) {
      console.error('Save error:', err);
      setStatusMessage({
        type: 'error',
        text: err.message || 'Terjadi kesalahan sistem saat menyimpan tanda tangan.',
      });
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-[#0f766e]" />
          <p className="text-sm font-medium text-gray-600">Memverifikasi hak akses Keuchik...</p>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 shadow-sm">
          <ShieldAlert className="mx-auto h-14 w-14 text-red-500 mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Akses Terbatas: Khusus Kepala Desa</h2>
          <p className="text-sm text-gray-600 mb-4">
            Halaman ini hanya dapat diakses secara eksklusif oleh akun dengan peran <strong>Kepala Desa (Keuchik)</strong>.
          </p>
          <p className="text-xs text-gray-500">Mengarahkan kembali ke dashboard peran Anda...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#0f766e]/10 text-[#0f766e] border border-[#0f766e]/20">
              <FileSignature size={14} />
              Role: Kepala Desa / Keuchik
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
              Surat Menyurat
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            Tanda Tangan Digital Keuchik
          </h1>
          <p className="text-sm text-gray-600 mt-1 max-w-2xl">
            Goreskan tanda tangan resmi Anda langsung pada layar sentuh (*touchscreen*) tablet/smartphone atau menggunakan mouse. 
            Tanda tangan akan disimpan ke Supabase Storage bucket <code className="bg-gray-100 text-[#0f766e] px-1.5 py-0.5 rounded font-mono text-xs">jlke_data_surat</code> dengan nama file <code className="bg-gray-100 text-[#0f766e] px-1.5 py-0.5 rounded font-mono text-xs">tandatangan.png</code> untuk pengesahan surat resmi desa.
          </p>
        </div>
      </div>

      {/* Status Alert */}
      {statusMessage && (
        <div
          className={`mb-6 flex items-start gap-3 rounded-xl p-4 shadow-sm border ${
            statusMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 text-sm font-medium">{statusMessage.text}</div>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-xs opacity-60 hover:opacity-100 font-semibold ml-2"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Canvas Drawing Area */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <PenTool className="h-5 w-5 text-[#0f766e]" />
                <h2 className="text-lg font-bold text-gray-900">Area Goresan Tanda Tangan</h2>
              </div>
              <span className="text-xs text-gray-500 font-medium bg-gray-100 px-2 py-1 rounded">
                Touchscreen Friendly
              </span>
            </div>

            {/* Canvas Box */}
            <div className="relative w-full rounded-xl border-2 border-dashed border-gray-300 bg-gradient-to-b from-white to-gray-50/50 p-2 overflow-hidden shadow-inner select-none">
              <canvas
                ref={canvasRef}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                onTouchCancel={stopDrawing}
                className="w-full h-72 sm:h-80 cursor-crosshair rounded-lg bg-transparent"
                style={{ touchAction: 'none' }}
              />

              {/* Dotted Baseline & Guide */}
              <div className="pointer-events-none absolute bottom-12 left-8 right-8 border-b-2 border-dotted border-gray-300 flex justify-between items-center pb-1">
                <span className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase">
                  Garis Dasar Tanda Tangan
                </span>
                <span className="text-[10px] text-gray-400 font-semibold">
                  Keuchik Gampong
                </span>
              </div>

              {/* Watermark / Empty Placeholder */}
              {!hasDrawn && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-gray-400">
                  <PenTool className="h-10 w-10 text-gray-300 mb-2 stroke-[1.5]" />
                  <p className="text-sm font-medium text-gray-400">Tanda tangan di sini</p>
                  <p className="text-xs text-gray-400/80 mt-0.5">Gunakan jari, stylus pen, atau kursor mouse</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={handleClear}
                disabled={!hasDrawn || isSaving}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <RotateCcw size={16} />
                Bersihkan Kanvas
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!hasDrawn || isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0f766e] px-6 py-2.5 text-sm font-bold text-white shadow hover:bg-[#084d48] transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      Simpan Tanda Tangan
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Active Signature Status & Guide */}
        <div className="lg:col-span-5 space-y-6">
          {/* Current Saved Signature Card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5 text-[#0f766e]" />
                <h3 className="text-lg font-bold text-gray-900">Tanda Tangan Aktif</h3>
              </div>
              <button
                onClick={() => {
                  setPreviewVersion(Date.now());
                  loadExistingSignature();
                }}
                disabled={existingLoading}
                title="Muat ulang status"
                className="text-gray-400 hover:text-gray-700 transition"
              >
                <RefreshCw size={16} className={existingLoading ? 'animate-spin' : ''} />
              </button>
            </div>

            {existingLoading ? (
              <div className="h-44 flex items-center justify-center rounded-xl border border-gray-200 bg-gray-50">
                <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
              </div>
            ) : existingSignature.exists && existingSignature.url ? (
              <div className="space-y-4">
                <div className="relative rounded-xl border border-gray-200 bg-white p-4 shadow-sm flex items-center justify-center min-h-[160px]">
                  {/* Checkerboard subtle background to display transparent PNG */}
                  <div 
                    className="w-full h-36 flex items-center justify-center bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:12px_12px] rounded-lg p-2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`${existingSignature.url}?v=${previewVersion}`}
                      alt="Tanda Tangan Keuchik Aktif"
                      className="max-h-32 max-w-full object-contain filter drop-shadow"
                    />
                  </div>
                </div>

                <div className="rounded-lg bg-gray-50 p-3 text-xs text-gray-600 space-y-1.5 border border-gray-200/60">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-500">Nama Berkas:</span>
                    <span className="font-mono text-gray-900 font-semibold">tandatangan.png</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-500">Storage Bucket:</span>
                    <span className="font-mono text-[#0f766e] font-semibold">jlke_data_surat</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-500">Status Dokumen:</span>
                    <span className="text-emerald-700 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Siap Digunakan
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={`${existingSignature.url}?v=${previewVersion}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition shadow-sm"
                  >
                    <Download size={14} /> Unduh File
                  </a>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/70 p-8 text-center">
                <PenTool className="mx-auto h-8 w-8 text-gray-300 mb-2" />
                <p className="text-sm font-semibold text-gray-700">Belum Ada Tanda Tangan</p>
                <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
                  Belum ada berkas <code className="text-xs font-mono text-[#0f766e]">tandatangan.png</code> di bucket <code className="text-xs font-mono">jlke_data_surat</code>. Silakan buat goresan tanda tangan di kanvas sebelah kiri lalu simpan.
                </p>
              </div>
            )}
          </div>

          {/* Guidelines Box */}
          <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/60 to-cyan-50/30 p-5 text-sm">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h4 className="font-bold text-blue-900">Petunjuk Penggunaan</h4>
                <ul className="list-disc pl-4 space-y-1 text-xs text-blue-800 leading-relaxed">
                  <li>
                    Tanda tangan ini merupakan <strong>tanda tangan digital resmi</strong> yang merepresentasikan Keuchik Gampong.
                  </li>
                  <li>
                    Dapat digoreskan menggunakan jari tangan atau stylus pada layar sentuh ponsel/tablet secara responsif.
                  </li>
                  <li>
                    Setiap penyimpanan baru akan menimpa (*upsert*) berkas sebelumnya di bucket <code className="font-semibold">jlke_data_surat</code>.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
