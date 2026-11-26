'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronRight, ImageIcon, Loader2 } from 'lucide-react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { getActiveGalleriesAction } from '@/actions/galeri.action';
import { sliderDb } from '@/lib/sliderDb';
import { qualityDb } from '@/lib/qualityDb';

export default function GaleriPage() {
  const [galleries, setGalleries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Muat dari IndexedDB local_slider_image atau local_stat_quality via Dexie.js (0ms)
    if (sliderDb) {
      sliderDb.local_slider_image
        .toArray()
        .then((cached) => {
          if (cached && cached.length > 0) {
            setGalleries(cached.map((item) => ({
              id: item.id,
              title: item.title,
              caption: item.title,
              image_url: item.image,
              category: item.category
            })));
            setLoading(false);
          }
        })
        .catch(() => {});
    }

    const fetchData = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setLoading(false);
        return;
      }
      try {
        const res = await getActiveGalleriesAction();
        
        if (!res.success) throw new Error(res.error);
        if (res.data && res.data.length > 0) {
          setGalleries(res.data);
        }
      } catch (err: any) {
        console.warn("Gagal memuat galeri dari server (tetap gunakan cache lokal):", err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <main className="w-full bg-white text-foreground">
      <PublicHeader />

      {/* Breadcrumb */}
      <section className="w-full border-b border-gray-200 bg-gray-50 px-6 py-4 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-2 text-sm">
            <Link href="/" className="text-gray-600 hover:text-[#0f766e]">Beranda</Link>
            <ChevronRight size={16} className="text-gray-400" />
            <span className="text-[#0f766e] font-semibold">Galeri</span>
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="relative mx-auto max-w-6xl">
          <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
            Galeri Desa
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/90">
            Dokumentasi fasilitas dan kegiatan di Gampong Jeulingke
          </p>
        </div>
      </section>

      {/* Galeri Grid */}
      <section className="w-full px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="animate-spin text-[#0f766e]" size={48} /></div>
          ) : galleries.length === 0 ? (
            <div className="text-center py-12 text-gray-500">Belum ada dokumentasi galeri yang tersedia.</div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {galleries.map((item) => (
                <div key={item.id} className="group overflow-hidden rounded-xl border border-gray-200 bg-white hover:shadow-lg transition-all flex flex-col">
                  <div className="relative h-48 bg-gray-100 flex items-center justify-center overflow-hidden">
                    {item.image ? (
                      <img src={item.image} alt={item.title} className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <ImageIcon size={48} className="text-gray-400" />
                    )}
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="inline-block self-start rounded-full bg-[#0f766e]/10 text-[#0f766e] px-3 py-1 text-xs font-bold mb-3">
                      {item.jlke_galleries_categories?.kategori || 'Kegiatan'}
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">{item.title}</h3>
                    {item.description && <p className="text-sm text-gray-600 flex-1">{item.description}</p>}
                    <p className="text-xs text-gray-400 mt-4 font-medium">{item.tgl_keg}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
