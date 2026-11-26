'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Database,
  Search,
  Eye,
  Copy,
  Check,
  Download,
  RefreshCw,
  Trash2,
  Maximize2,
  Minimize2,
  X,
  Layers,
  Code2,
  HardDrive,
  FileJson,
  AlertCircle,
  CheckCircle2,
  Info,
  ChevronRight,
  Filter,
  ArrowUpDown,
  Table as TableIcon
} from 'lucide-react';

// Import seluruh variabel Dexie.js dalam aplikasi
import { db } from '@/lib/dexie';
import { sliderDb } from '@/lib/sliderDb';
import { statDb } from '@/lib/statDb';
import { fasilitasDb } from '@/lib/fasilitasDb';
import { qualityDb } from '@/lib/qualityDb';
import { pejabatDb } from '@/lib/pejabatDb';
import { systemDb } from '@/lib/systemDb';
import { layananDb } from '@/lib/layananDb';
import { keuanganDb } from '@/lib/keuanganDb';
import { beritaDb } from '@/lib/beritaDb';
import { profileDb } from '@/lib/profileDb';
import { dusunDb } from '@/lib/dusunDb';
import { masterSurat2Db } from '@/lib/masterSurat2Db';

export interface DexieStoreItem {
  id: string;
  varName: string;
  dbName: string;
  tableName: string;
  sourceFile: string;
  schema: string;
  category: 'Surat' | 'Beranda & Media' | 'Statistik & Aset' | 'Profil & Sistem' | 'Keuangan & Berita';
  description: string;
  count: number;
  data: any[];
  sizeText: string;
  sizeBytes: number;
  lastUpdated?: string;
  error?: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  'Surat': 'bg-purple-50 text-purple-700 border-purple-200',
  'Beranda & Media': 'bg-pink-50 text-pink-700 border-pink-200',
  'Statistik & Aset': 'bg-blue-50 text-blue-700 border-blue-200',
  'Profil & Sistem': 'bg-teal-50 text-teal-700 border-teal-200',
  'Keuangan & Berita': 'bg-amber-50 text-amber-700 border-amber-200',
};

// Helper size calculator
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Helper syntax highlighting for formatted JSON
function syntaxHighlightJson(json: string): string {
  json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return json.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\\-]?\d+)?)/g,
    (match) => {
      let cls = 'text-amber-300'; // number
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = 'text-sky-300 font-semibold'; // key
        } else {
          cls = 'text-emerald-300'; // string
        }
      } else if (/true|false/.test(match)) {
        cls = 'text-purple-300 font-semibold'; // boolean
      } else if (/null/.test(match)) {
        cls = 'text-rose-400 italic'; // null
      }
      return `<span class="${cls}">${match}</span>`;
    }
  );
}

export default function OperatorOfflinePage() {
  const router = useRouter();
  const [stores, setStores] = useState<DexieStoreItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);

  // Verifikasi sesi operator (online maupun offline)
  useEffect(() => {
    const localData = typeof window !== 'undefined' ? localStorage.getItem('user_session') : null;
    let role = '';
    if (localData) {
      try {
        const parsed = JSON.parse(localData);
        role = parsed.role || '';
      } catch {}
    }

    if (role === 'operator' || role === 'administrator') {
      setIsAuthorized(true);
    } else {
      router.push(role ? `/${role}` : '/login?redirect=/operator/offline');
    }
  }, [router]);

  // Modal Detail State
  const [activeItem, setActiveItem] = useState<DexieStoreItem | null>(null);
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'json' | 'table'>('json');
  const [jsonFilter, setJsonFilter] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Monitor online status
  useEffect(() => {
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Fetch all Dexie stores and variables
  const loadAllDexieStores = useCallback(async () => {
    setLoading(true);

    const storeConfigs: {
      id: string;
      varName: string;
      dbName: string;
      tableName: string;
      sourceFile: string;
      schema: string;
      category: DexieStoreItem['category'];
      description: string;
      getData: () => Promise<any[]>;
      clearData: () => Promise<void>;
    }[] = [
      {
        id: 'local_data_surat',
        varName: 'db (GampongDatabase)',
        dbName: 'GampongDigitalDB',
        tableName: 'local_data_surat',
        sourceFile: 'src/lib/dexie.ts',
        schema: 'id, nik, master_id, level, updated_id, update_datetime',
        category: 'Surat',
        description: 'Draf formulir surat mandiri (id: 0), cache dokumen permohonan surat warga, dan antrian mutasi surat saat offline.',
        getData: async () => (db ? await db.local_data_surat.toArray() : []),
        clearData: async () => {
          if (db) await db.local_data_surat.clear();
        },
      },
      {
        id: 'local_slider_image',
        varName: 'sliderDb',
        dbName: 'local_slider_image',
        tableName: 'local_slider_image',
        sourceFile: 'src/lib/sliderDb.ts',
        schema: 'id, updated_at',
        category: 'Beranda & Media',
        description: 'Cache aset hero banner dan gambar carousel visual halaman Beranda utama.',
        getData: async () => (sliderDb ? await sliderDb.local_slider_image.toArray() : []),
        clearData: async () => {
          if (sliderDb) await sliderDb.local_slider_image.clear();
        },
      },
      {
        id: 'local_stat_desa',
        varName: 'statDb',
        dbName: 'local_stat_desa',
        tableName: 'local_stat_desa',
        sourceFile: 'src/lib/statDb.ts',
        schema: 'id, updated_at',
        category: 'Statistik & Aset',
        description: 'Cache agregasi kependudukan, statistik monografi desa, dan sebaran demografi per dusun.',
        getData: async () => (statDb ? await statDb.local_stat_desa.toArray() : []),
        clearData: async () => {
          if (statDb) await statDb.local_stat_desa.clear();
        },
      },
      {
        id: 'local_stat_fasilitas',
        varName: 'fasilitasDb',
        dbName: 'local_stat_fasilitas',
        tableName: 'local_stat_fasilitas',
        sourceFile: 'src/lib/fasilitasDb.ts',
        schema: 'id, updated_at',
        category: 'Statistik & Aset',
        description: 'Cache ringkasan fasilitas umum, infrastruktur, sarana pendidikan, dan kesehatan desa.',
        getData: async () => (fasilitasDb ? await fasilitasDb.local_stat_fasilitas.toArray() : []),
        clearData: async () => {
          if (fasilitasDb) await fasilitasDb.local_stat_fasilitas.clear();
        },
      },
      {
        id: 'local_stat_quality',
        varName: 'qualityDb',
        dbName: 'local_stat_quality',
        tableName: 'local_stat_quality',
        sourceFile: 'src/lib/qualityDb.ts',
        schema: 'id, updated_at',
        category: 'Statistik & Aset',
        description: 'Cache daftar aset desa unggulan dengan kualitas sangat baik (>90%) untuk highlight beranda.',
        getData: async () => (qualityDb ? await qualityDb.local_stat_quality.toArray() : []),
        clearData: async () => {
          if (qualityDb) await qualityDb.local_stat_quality.clear();
        },
      },
      {
        id: 'local_data_pejabat',
        varName: 'pejabatDb',
        dbName: 'local_data_pejabat',
        tableName: 'local_data_pejabat',
        sourceFile: 'src/lib/pejabatDb.ts',
        schema: 'id, slug, urut, title',
        category: 'Profil & Sistem',
        description: 'Cache struktur aparatur desa, foto keuchik/perangkat, dan urutan hierarki pejabat pemerintahan.',
        getData: async () => (pejabatDb ? await pejabatDb.local_data_pejabat.toArray() : []),
        clearData: async () => {
          if (pejabatDb) await pejabatDb.local_data_pejabat.clear();
        },
      },
      {
        id: 'local_data_system',
        varName: 'systemDb',
        dbName: 'local_data_system',
        tableName: 'local_data_system',
        sourceFile: 'src/lib/systemDb.ts',
        schema: 'id, updated_at',
        category: 'Profil & Sistem',
        description: 'Cache konfigurasi sistem global, kontak resmi kantor desa, visi, misi, dan metadata peramban.',
        getData: async () => (systemDb ? await systemDb.local_data_system.toArray() : []),
        clearData: async () => {
          if (systemDb) await systemDb.local_data_system.clear();
        },
      },
      {
        id: 'local_data_layanan',
        varName: 'layananDb',
        dbName: 'local_data_layanan',
        tableName: 'local_data_layanan',
        sourceFile: 'src/lib/layananDb.ts',
        schema: 'id, updated_at',
        category: 'Profil & Sistem',
        description: 'Cache katalog informasi pelayanan publik desa yang disajikan di Beranda dan menu Layanan.',
        getData: async () => (layananDb ? await layananDb.local_data_layanan.toArray() : []),
        clearData: async () => {
          if (layananDb) await layananDb.local_data_layanan.clear();
        },
      },
      {
        id: 'local_data_keuangan',
        varName: 'keuanganDb',
        dbName: 'local_data_keuangan',
        tableName: 'local_data_keuangan',
        sourceFile: 'src/lib/keuanganDb.ts',
        schema: 'id, updated_at',
        category: 'Keuangan & Berita',
        description: 'Cache laporan realisasi APBG desa, pratinjau dokumen pertanggungjawaban, dan grafik anggaran.',
        getData: async () => (keuanganDb ? await keuanganDb.local_data_keuangan.toArray() : []),
        clearData: async () => {
          if (keuanganDb) await keuanganDb.local_data_keuangan.clear();
        },
      },
      {
        id: 'local_data_berita',
        varName: 'beritaDb',
        dbName: 'local_data_berita',
        tableName: 'local_data_berita',
        sourceFile: 'src/lib/beritaDb.ts',
        schema: 'id, updated_at',
        category: 'Keuangan & Berita',
        description: 'Cache artikel warta, berita, dan pengumuman kegiatan resmi gampong.',
        getData: async () => (beritaDb ? await beritaDb.local_data_berita.toArray() : []),
        clearData: async () => {
          if (beritaDb) await beritaDb.local_data_berita.clear();
        },
      },
      {
        id: 'local_data_profile',
        varName: 'profileDb',
        dbName: 'local_data_profile',
        tableName: 'local_data_profile',
        sourceFile: 'src/lib/profileDb.ts',
        schema: 'id, updated_at',
        category: 'Profil & Sistem',
        description: 'Cache profil komprehensif desa (sejarah, peta batas wilayah, kewilayahan dusun, aparatur, dan layanan).',
        getData: async () => (profileDb ? await profileDb.local_data_profile.toArray() : []),
        clearData: async () => {
          if (profileDb) await profileDb.local_data_profile.clear();
        },
      },
      {
        id: 'local_data_dusun',
        varName: 'dusunDb',
        dbName: 'local_data_dusun',
        tableName: 'local_data_dusun',
        sourceFile: 'src/lib/dusunDb.ts',
        schema: 'id, nama, created_at',
        category: 'Profil & Sistem',
        description: 'Cache daftar pembagian dusun dan data kepala dusun untuk Profil Desa dan statistik wilayah.',
        getData: async () => (dusunDb ? await dusunDb.local_data_dusun.toArray() : []),
        clearData: async () => {
          if (dusunDb) await dusunDb.local_data_dusun.clear();
        },
      },
      {
        id: 'local_master_surat2',
        varName: 'masterSurat2Db',
        dbName: 'local_master_surat2',
        tableName: 'local_master_surat2',
        sourceFile: 'src/lib/masterSurat2Db.ts',
        schema: 'id, kode, title',
        category: 'Surat',
        description: 'Cache daftar master surat keterangan aktif dan persyaratan pengajuan surat mandiri untuk /layanan/surat.',
        getData: async () => (masterSurat2Db ? await masterSurat2Db.local_master_surat2.toArray() : []),
        clearData: async () => {
          if (masterSurat2Db) await masterSurat2Db.local_master_surat2.clear();
        },
      },
    ];

    const results: DexieStoreItem[] = [];

    for (const config of storeConfigs) {
      try {
        const rows = await config.getData();
        const str = JSON.stringify(rows || []);
        const bytes = new Blob([str]).size;

        // Cari timestamp update terbaru bila tersedia
        let lastUpdated = '';
        if (Array.isArray(rows) && rows.length > 0) {
          const first = rows[0];
          lastUpdated = first?.updated_at || first?.update_datetime || first?.created_at || '';
        }

        results.push({
          id: config.id,
          varName: config.varName,
          dbName: config.dbName,
          tableName: config.tableName,
          sourceFile: config.sourceFile,
          schema: config.schema,
          category: config.category,
          description: config.description,
          count: Array.isArray(rows) ? rows.length : 0,
          data: rows || [],
          sizeBytes: bytes,
          sizeText: formatBytes(bytes),
          lastUpdated,
        });
      } catch (err: any) {
        console.warn(`[OperatorOfflinePage] Gagal membaca ${config.tableName}:`, err);
        results.push({
          id: config.id,
          varName: config.varName,
          dbName: config.dbName,
          tableName: config.tableName,
          sourceFile: config.sourceFile,
          schema: config.schema,
          category: config.category,
          description: config.description,
          count: 0,
          data: [],
          sizeBytes: 0,
          sizeText: '0 B',
          error: err?.message || 'Gagal membaca IndexedDB',
        });
      }
    }

    setStores(results);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAllDexieStores();
  }, [loadAllDexieStores]);

  // Handle bersihkan data store spesifik
  const handleClearStore = async (item: DexieStoreItem) => {
    const confirm = window.confirm(
      `Apakah Anda yakin ingin mengosongkan cache "${item.tableName}" (${item.varName})?\n\nData lokal di IndexedDB akan dihapus dan diunduh ulang dari server saat halaman terkait dibuka.`
    );
    if (!confirm) return;

    try {
      if (item.id === 'local_data_surat' && db) await db.local_data_surat.clear();
      else if (item.id === 'local_slider_image' && sliderDb) await sliderDb.local_slider_image.clear();
      else if (item.id === 'local_stat_desa' && statDb) await statDb.local_stat_desa.clear();
      else if (item.id === 'local_stat_fasilitas' && fasilitasDb) await fasilitasDb.local_stat_fasilitas.clear();
      else if (item.id === 'local_stat_quality' && qualityDb) await qualityDb.local_stat_quality.clear();
      else if (item.id === 'local_data_pejabat' && pejabatDb) await pejabatDb.local_data_pejabat.clear();
      else if (item.id === 'local_data_system' && systemDb) await systemDb.local_data_system.clear();
      else if (item.id === 'local_data_layanan' && layananDb) await layananDb.local_data_layanan.clear();
      else if (item.id === 'local_data_keuangan' && keuanganDb) await keuanganDb.local_data_keuangan.clear();
      else if (item.id === 'local_data_berita' && beritaDb) await beritaDb.local_data_berita.clear();
      else if (item.id === 'local_data_profile' && profileDb) await profileDb.local_data_profile.clear();
      else if (item.id === 'local_data_dusun' && dusunDb) await dusunDb.local_data_dusun.clear();
      else if (item.id === 'local_master_surat2' && masterSurat2Db) await masterSurat2Db.local_master_surat2.clear();

      setToastMessage(`Cache "${item.tableName}" berhasil dikosongkan.`);
      setTimeout(() => setToastMessage(null), 3000);
      loadAllDexieStores();

      if (activeItem?.id === item.id) {
        setActiveItem({
          ...activeItem,
          count: 0,
          data: [],
          sizeBytes: 2,
          sizeText: '2 B',
        });
      }
    } catch (e: any) {
      alert(`Gagal mengosongkan cache: ${e.message}`);
    }
  };

  // Salin JSON ke clipboard
  const handleCopyJson = (dataToCopy: any) => {
    const jsonStr = JSON.stringify(dataToCopy, null, 2);
    navigator.clipboard.writeText(jsonStr).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Unduh data sebagai file .json
  const handleDownloadJson = (item: DexieStoreItem) => {
    const jsonStr = JSON.stringify(item.data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.tableName}_dexie_export.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Filtered stores berdasarkan pencarian dan kategori
  const filteredStores = useMemo(() => {
    return stores.filter((store) => {
      const matchesSearch =
        store.varName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        store.tableName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        store.dbName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        store.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        store.sourceFile.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        selectedCategory === 'Semua' || store.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [stores, searchQuery, selectedCategory]);

  // Statistik agregasi
  const totalRecords = useMemo(() => stores.reduce((acc, s) => acc + s.count, 0), [stores]);
  const totalSizeBytes = useMemo(() => stores.reduce((acc, s) => acc + s.sizeBytes, 0), [stores]);

  // Data terfilter di dalam modal detail
  const filteredModalData = useMemo(() => {
    if (!activeItem) return [];
    if (!jsonFilter.trim()) return activeItem.data;

    const q = jsonFilter.toLowerCase();
    return activeItem.data.filter((row) => {
      return JSON.stringify(row).toLowerCase().includes(q);
    });
  }, [activeItem, jsonFilter]);

  // Render teks JSON dengan formatting
  const formattedJsonString = useMemo(() => {
    if (!activeItem) return '[]';
    return JSON.stringify(filteredModalData, null, 2);
  }, [activeItem, filteredModalData]);

  return (
    <main className="w-full min-h-screen bg-slate-50 text-slate-800 pb-24">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-emerald-800 text-white px-5 py-3 rounded-xl shadow-xl border border-emerald-600 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 size={18} className="text-emerald-300" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-12 lg:px-12 text-white">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2 text-teal-200 text-sm font-medium">
                <Link href="/operator" className="hover:underline">Operator</Link>
                <ChevronRight size={14} />
                <span>Menu Umum</span>
                <ChevronRight size={14} />
                <span className="text-white">Offline (Dexie.js)</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight flex items-center gap-3">
                <Database className="w-8 h-8 text-teal-300" />
                Manajemen Data Offline Dexie.js
              </h1>
              <p className="mt-2 text-teal-100 max-w-2xl text-sm sm:text-base leading-relaxed">
                Inspeksi seluruh variabel basis data lokal IndexedDB melalui Dexie.js yang digunakan oleh sistem Gampong Digital untuk kemampuan pemuatan instan (*zero-latency*) dan operasional luring.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Online/Offline Status */}
              <div
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                  isOnline
                    ? 'bg-emerald-500/20 text-emerald-100 border-emerald-400/30'
                    : 'bg-rose-500/20 text-rose-100 border-rose-400/30'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
                  }`}
                />
                {isOnline ? 'Status: Online' : 'Status: Offline (Luring)'}
              </div>

              {/* Refresh Button */}
              <button
                onClick={loadAllDexieStores}
                disabled={loading}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 active:bg-white/30 text-white px-4 py-2 rounded-xl text-sm font-medium border border-white/20 transition-all disabled:opacity-50"
                title="Muat ulang seluruh data dari IndexedDB"
              >
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                Refresh Data
              </button>
            </div>
          </div>

          {/* Quick Metrics Cards */}
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-4">
              <div className="text-xs text-teal-200 font-medium">Total Variabel Dexie</div>
              <div className="mt-1 text-2xl font-bold text-white">{stores.length} Tabel</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-4">
              <div className="text-xs text-teal-200 font-medium">Total Record Disimpan</div>
              <div className="mt-1 text-2xl font-bold text-white">{totalRecords} Baris</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-4">
              <div className="text-xs text-teal-200 font-medium">Estimasi Ukuran Cache</div>
              <div className="mt-1 text-2xl font-bold text-white">{formatBytes(totalSizeBytes)}</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-4">
              <div className="text-xs text-teal-200 font-medium">Tipe Mesin Penyimpanan</div>
              <div className="mt-1 text-2xl font-bold text-white">IndexedDB 3.0</div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Filter and Search Bar */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari variabel, tabel, database, atau keterangan..."
              className="w-full pl-10.5 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {['Semua', 'Surat', 'Beranda & Media', 'Statistik & Aset', 'Profil & Sistem', 'Keuangan & Berita'].map(
              (cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    selectedCategory === cat
                      ? 'bg-[#0f766e] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>
        </div>

        {/* List of Dexie.js Stores */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-200">
            <RefreshCw className="w-8 h-8 text-[#0f766e] animate-spin mb-3" />
            <p className="text-slate-600 font-medium">Memindai database lokal Dexie.js...</p>
          </div>
        ) : filteredStores.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-800">Tidak ada variabel Dexie yang cocok</h3>
            <p className="text-sm text-slate-500 mt-1">Coba sesuaikan kata kunci pencarian atau kategori filter Anda.</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Semua');
              }}
              className="mt-4 px-4 py-2 bg-[#0f766e] text-white rounded-xl text-sm font-medium hover:bg-[#0c5c56] transition"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredStores.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group"
              >
                {/* Card Top */}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border ${
                        CATEGORY_COLORS[item.category] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {item.category}
                    </span>

                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        item.count > 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.count} record ({item.sizeText})
                    </span>
                  </div>

                  {/* Variable & Table Title */}
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0f766e] transition-colors flex items-center gap-2">
                    <Database size={16} className="text-[#0f766e] shrink-0" />
                    <span>{item.tableName}</span>
                  </h3>

                  {/* Code variable badge */}
                  <div className="mt-1 font-mono text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md inline-block border border-slate-200">
                    export const <strong className="text-teal-700">{item.varName}</strong>
                  </div>

                  {/* Description */}
                  <p className="mt-3 text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {item.description}
                  </p>

                  {/* Metadata Schema */}
                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-[11px] text-slate-500">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-400">Database:</span>
                      <code className="text-slate-700 font-semibold">{item.dbName}</code>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-400">Berkas Sumber:</span>
                      <code className="text-slate-600 truncate max-w-[180px]">{item.sourceFile}</code>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-400">Index Keys:</span>
                      <code className="text-slate-600 truncate max-w-[180px]">{item.schema}</code>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="bg-slate-50 px-5 py-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      setActiveItem(item);
                      setViewMode('json');
                      setJsonFilter('');
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-[#0f766e] hover:bg-[#0c5c56] active:bg-[#094742] text-white py-2 px-3 rounded-xl text-xs font-semibold shadow-sm transition"
                  >
                    <Eye size={14} />
                    Lihat Detail JSON
                  </button>

                  <button
                    onClick={() => handleDownloadJson(item)}
                    disabled={item.count === 0}
                    title="Unduh data sebagai JSON"
                    className="p-2 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-200 border border-slate-200 rounded-xl transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Download size={14} />
                  </button>

                  <button
                    onClick={() => handleClearStore(item)}
                    title="Kosongkan cache tabel ini"
                    className="p-2 text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL DETAIL JSON (Supports Fullscreen & Responsive Scroll) */}
      {activeItem && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm transition-all duration-200 animate-in fade-in`}
          onClick={() => setActiveItem(null)}
        >
          <div
            className={`flex flex-col bg-slate-900 text-slate-100 border border-slate-700 shadow-2xl transition-all duration-200 ${
              isFullScreen
                ? 'w-full h-full rounded-none'
                : 'w-full max-w-5xl max-h-[90vh] rounded-2xl overflow-hidden'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 bg-teal-500/20 text-teal-400 rounded-xl shrink-0">
                  <Database size={20} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-white truncate">{activeItem.tableName}</h2>
                    <span className="text-xs px-2 py-0.5 rounded bg-teal-900/60 text-teal-300 border border-teal-700 font-mono">
                      {activeItem.varName}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {activeItem.count} baris • {activeItem.sizeText}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">{activeItem.sourceFile}</p>
                </div>
              </div>

              {/* Header Action Tools */}
              <div className="flex items-center gap-2">
                {/* Mode toggle */}
                <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700 mr-1">
                  <button
                    onClick={() => setViewMode('json')}
                    className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-md font-medium transition ${
                      viewMode === 'json'
                        ? 'bg-[#0f766e] text-white shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Code2 size={13} />
                    Format JSON
                  </button>
                  <button
                    onClick={() => setViewMode('table')}
                    className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-md font-medium transition ${
                      viewMode === 'table'
                        ? 'bg-[#0f766e] text-white shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <TableIcon size={13} />
                    Tabel Record
                  </button>
                </div>

                {/* Copy Button */}
                <button
                  onClick={() => handleCopyJson(filteredModalData)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium border border-slate-700 transition"
                  title="Salin seluruh JSON ke clipboard"
                >
                  {copied ? (
                    <>
                      <Check size={14} className="text-emerald-400" />
                      <span className="text-emerald-400">Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      <span>Salin JSON</span>
                    </>
                  )}
                </button>

                {/* Download Button */}
                <button
                  onClick={() => handleDownloadJson(activeItem)}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs border border-slate-700 transition"
                  title="Unduh Berkas JSON"
                >
                  <Download size={16} />
                </button>

                {/* Full Screen Toggle Button */}
                <button
                  onClick={() => setIsFullScreen(!isFullScreen)}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs border border-slate-700 transition"
                  title={isFullScreen ? 'Perkecil Modal' : 'Layar Penuh (Full Screen)'}
                >
                  {isFullScreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>

                {/* Close Button */}
                <button
                  onClick={() => setActiveItem(null)}
                  className="p-1.5 bg-slate-800 hover:bg-rose-900/60 hover:text-rose-200 text-slate-400 rounded-lg text-xs border border-slate-700 transition"
                  title="Tutup (Esc)"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Modal Sub-Header: Search within JSON */}
            <div className="px-5 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-3.5 h-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={jsonFilter}
                  onChange={(e) => setJsonFilter(e.target.value)}
                  placeholder="Filter key atau isi data JSON..."
                  className="w-full pl-9.5 pr-8 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
                {jsonFilter && (
                  <button
                    onClick={() => setJsonFilter('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              <div className="text-xs text-slate-400">
                Menampilkan{' '}
                <span className="text-teal-300 font-semibold">{filteredModalData.length}</span> dari{' '}
                <span className="text-slate-200">{activeItem.data.length}</span> record
              </div>
            </div>

            {/* Modal Body: Scrollable Area */}
            <div className="flex-1 overflow-y-auto p-5 custom-scrollbar bg-slate-950/70">
              {activeItem.count === 0 ? (
                <div className="text-center py-20 text-slate-500">
                  <Database size={40} className="mx-auto mb-3 opacity-30 text-teal-400" />
                  <p className="text-sm font-medium">Tabel ini saat ini masih kosong (0 record).</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Buka halaman front-end terkait saat online untuk mengunduh dan menyimpan cache ke dalam tabel ini.
                  </p>
                </div>
              ) : viewMode === 'json' ? (
                /* RAW JSON VIEW WITH SYNTAX HIGHLIGHT */
                <pre
                  className="font-mono text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-all select-text"
                  dangerouslySetInnerHTML={{
                    __html: syntaxHighlightJson(formattedJsonString),
                  }}
                />
              ) : (
                /* TABLE / CARD VIEW */
                <div className="space-y-4">
                  {filteredModalData.map((row, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-900 border border-slate-800 rounded-xl p-4 overflow-hidden"
                    >
                      <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800 text-xs">
                        <span className="font-mono text-teal-400 font-semibold">
                          Record #{idx + 1} {row.id !== undefined ? `(ID: ${row.id})` : ''}
                        </span>
                        <button
                          onClick={() => handleCopyJson(row)}
                          className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-teal-300 transition"
                        >
                          <Copy size={12} /> Salin Record
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                        {Object.entries(row).map(([key, val]) => (
                          <div
                            key={key}
                            className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 flex flex-col justify-start"
                          >
                            <span className="text-sky-300 font-mono text-[11px] font-medium">{key}</span>
                            <div className="mt-1 text-slate-300 font-mono break-all text-xs max-h-32 overflow-y-auto">
                              {typeof val === 'object' ? (
                                <pre className="text-[11px] text-amber-200">
                                  {JSON.stringify(val, null, 2)}
                                </pre>
                              ) : (
                                String(val)
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
              <div className="flex items-center gap-2">
                <Info size={14} className="text-teal-400" />
                <span>Tekan tombol <strong>Esc</strong> atau klik di luar untuk menutup.</span>
              </div>
              <button
                onClick={() => setActiveItem(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
