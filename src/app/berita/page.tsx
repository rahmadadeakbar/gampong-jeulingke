'use client';

import Link from 'next/link';
import { MapPin, Phone, Mail, ChevronRight, Calendar, Share2 } from 'lucide-react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { desaInfo } from '@/data/mock/beranda';

import { useState, useEffect } from 'react';
import { getAllBeritaAction } from '@/actions/berita.action';

export default function BeritaPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBerita = async () => {
      setLoading(true);
      try {
        const { data, error, success } = await getAllBeritaAction();
        if (!success) throw new Error(error);
        setItems(data || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchBerita();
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
            <span className="text-[#0f766e] font-semibold">Berita</span>
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="relative mx-auto max-w-6xl">
          <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
            Berita dan Pengumuman
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/90">
            Informasi terkini dan pengumuman penting dari desa
          </p>
        </div>
      </section>

      {/* Daftar Berita */}
      <section className="w-full px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8">
            {loading ? (
              <div className="py-12 text-center text-gray-500">Memuat daftar berita...</div>
            ) : items.length > 0 ? (
              items.map((news) => (
                <article key={news.id} className="rounded-xl border border-gray-200 bg-white p-8 transition-all hover:shadow-lg overflow-hidden group">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                    <div className="flex-1">
                      <div className="flex items-center flex-wrap gap-3 mb-4">
                        <span className="text-xs font-semibold uppercase px-3 py-1 rounded-full bg-[#0f766e]/10 text-[#0f766e]">
                          Berita
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-gray-600">
                          <Calendar size={14} />
                          {new Date(news.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                      </div>
                      <h3 className="text-2xl font-bold text-gray-900 mb-4 group-hover:text-[#0f766e] transition-colors">{news.title}</h3>
                      <p className="text-gray-600 leading-relaxed mb-4 line-clamp-3">{news.description}</p>
                      
                      <div className="flex items-center gap-4 text-sm text-gray-600 mt-6">
                        <span>Oleh: Admin Desa</span>
                        <Link href={`/berita/${news.id}`} className="inline-flex items-center gap-1 text-[#0f766e] font-semibold hover:text-[#084d48]">
                          Baca selengkapnya
                          <ChevronRight size={16} />
                        </Link>
                      </div>
                    </div>
                    {news.gambar && (
                      <div className="w-full lg:w-1/3 shrink-0">
                        <img src={news.gambar} alt={news.title} className="w-full h-48 lg:h-full object-cover rounded-xl" />
                      </div>
                    )}
                  </div>
                </article>
              ))
            ) : (
              <div className="py-12 text-center text-gray-500">Belum ada berita atau pengumuman saat ini.</div>
            )}
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
