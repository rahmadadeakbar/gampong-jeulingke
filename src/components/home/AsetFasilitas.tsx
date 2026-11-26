'use client';

import { useState, useEffect } from 'react';
import { Building2, CheckCircle2 } from 'lucide-react';
import { getStatistikFrontpageAction } from '@/actions/statistik.action';
import { fasilitasDb } from '@/lib/fasilitasDb';

export default function AsetFasilitas() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    // 1. Load data dari indexdb local_stat_fasilitas melalui dexie.js lalu setData() ke komponen
    if (fasilitasDb) {
      fasilitasDb.local_stat_fasilitas
        .get('frontpage')
        .then((cached) => {
          if (isMounted && cached && cached.data) {
            setData(cached.data);
            setLoading(false);
          }
        })
        .catch((err) => {
          console.warn('[AsetFasilitas] Gagal memuat cache fasilitas dari Dexie:', err);
        });
    }

    // 2. Strategi Timeout Race: jika dalam 4 detik (4000ms) server belum merespon,
    // perlakukan sebagai offline -> hentikan loading dan tampilkan data lokal
    const timeoutId = setTimeout(() => {
      if (isMounted) {
        console.warn('[AsetFasilitas] Timeout 4s terlampaui: server lambat, dialihkan ke perlakuan mode offline');
        setLoading(false);
      }
    }, 4000);

    // 3. Load data dari server (getStatistikFrontpageAction) secara async -> simpan ke indexdb local_stat_fasilitas melalui dexie.js -> setData() ke komponen
    getStatistikFrontpageAction()
      .then(async (res) => {
        if (!isMounted) return;
        if (res.success && res.data) {
          if (fasilitasDb) {
            try {
              await fasilitasDb.local_stat_fasilitas.put({
                id: 'frontpage',
                data: res.data,
                updated_at: new Date().toISOString(),
              });
            } catch (err) {
              console.warn('[AsetFasilitas] Gagal menyimpan cache fasilitas ke Dexie:', err);
            }
          }
          setData(res.data);
        }
      })
      .catch((err) => {
        console.error('API Error:', err);
      })
      .finally(() => {
        clearTimeout(timeoutId);
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, []);

  if (loading) {
    return (
      <section className="w-full bg-white px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-6xl text-center text-gray-500 animate-pulse">
          Memuat Data Aset & Fasilitas...
        </div>
      </section>
    );
  }

  const summary = data?.asetSummary || {
    total: 0,
    aktif: 0,
    kondisiBaik: 0,
    byKategori: {}
  };

  const categories = Object.keys(summary.byKategori || {}).map(k => ({
    name: k,
    value: summary.byKategori[k]
  }));

  // Calculate max value for progress bar scaling
  const maxValue = categories.reduce((max, cat) => Math.max(max, cat.value), 0);

  return (
    <section className="w-full bg-white px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0f766e]/10 px-4 py-2 mb-4">
            <Building2 size={16} className="text-[#0f766e]" />
            <span className="text-sm font-semibold text-[#0f766e] uppercase">ASET & FASILITAS</span>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">Aset & Fasilitas Gampong</h2>
          <p className="text-gray-600 mt-2">Daftar aset dan fasilitas milik gampong beserta statusnya.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-12">
          {/* Left Cards */}
          <div className="md:col-span-5 grid grid-cols-1 sm:grid-cols-3 md:grid-cols-3 gap-4">
            {/* Total Aset */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 flex flex-col items-center justify-center text-center shadow-sm">
              <Building2 size={24} className="text-[#0f766e] mb-3" />
              <p className="text-3xl font-bold text-gray-900">{summary.total}</p>
              <p className="text-sm text-gray-500 mt-1">Total Aset</p>
            </div>

            {/* Aset Aktif */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 flex flex-col items-center justify-center text-center shadow-sm">
              <CheckCircle2 size={24} className="text-[#10b981] mb-3" />
              <p className="text-3xl font-bold text-gray-900">{summary.aktif}</p>
              <p className="text-sm text-gray-500 mt-1">Aset Aktif</p>
            </div>

            {/* Kondisi Baik */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 flex flex-col items-center justify-center text-center shadow-sm">
              <CheckCircle2 size={24} className="text-[#10b981] mb-3" />
              <p className="text-3xl font-bold text-gray-900">{summary.kondisiBaik}</p>
              <p className="text-sm text-gray-500 mt-1">Kondisi Baik</p>
            </div>
          </div>

          {/* Right Detailed Bar Chart */}
          <div className="md:col-span-7 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-6">Rincian Aset per Kategori</h3>
            
            <div className="space-y-5">
              {categories.map((cat, idx) => (
                <div key={idx}>
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-sm font-medium text-gray-700">{cat.name}</span>
                    <span className="text-sm font-bold text-[#0f766e]">{cat.value}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div 
                      className="bg-[#14b8a6] h-2 rounded-full" 
                      style={{ width: `${maxValue > 0 ? (cat.value / maxValue) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
              
              {categories.length === 0 && (
                <p className="text-sm text-gray-500 text-center py-4">Belum ada data kategori aset.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
