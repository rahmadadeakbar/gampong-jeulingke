'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, Calendar, ArrowLeft, User, Eye } from 'lucide-react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { getBeritaByIdAction } from '@/actions/berita.action';
import { getSystemConfigAction } from '@/actions/system.action';
import { formatDateIndonesian } from '@/lib/formatters';
import { beritaDb } from '@/lib/beritaDb';
import { systemDb } from '@/lib/systemDb';

export default function DetailBeritaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<any>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const fetchBeritaDetail = async () => {
      setLoading(true);
      try {
        let resData: any = null;

        // 1. Coba muat dari IndexedDB local_data_berita (0ms)
        if (beritaDb) {
          try {
            resData = (await beritaDb.local_data_berita.get(id)) ||
                      (await beritaDb.local_data_berita.where('slug').equals(id).first()) ||
                      (!isNaN(Number(id)) ? await beritaDb.local_data_berita.get(Number(id)) : null);
          } catch (dexieErr) {
            console.warn('[DetailBerita] Gagal membaca beritaDb:', dexieErr);
          }
        }

        // 2. Jika online, coba perbarui dari server
        if (typeof navigator === 'undefined' || navigator.onLine) {
          try {
            const apiRes = await getBeritaByIdAction(id);
            if (apiRes.success && apiRes.data) {
              resData = apiRes.data;
              if (beritaDb) {
                beritaDb.local_data_berita.put(resData).catch(() => {});
              }
            }
          } catch (netErr) {
            console.warn('[DetailBerita] Server offline/lambat, tetap menggunakan data lokal:', netErr);
          }
        }

        // 3. Logo dari systemDb
        if (systemDb) {
          try {
            const sys = await systemDb.local_data_system.get('system_config');
            if (sys && sys.data) {
              const logoItem = sys.data.logo || sys.data.image_logo;
              if (logoItem) setLogo(logoItem);
            }
          } catch { }
        }
          
        if (!resData) {
          router.push('/berita');
          return;
        }
        
        setData(resData);
      } catch {
        router.push('/berita');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchBeritaDetail();
    }
  }, [id, router]);

  if (loading) {
    return (
      <main className="w-full bg-white text-foreground min-h-screen flex flex-col">
        <PublicHeader />
        <div className="flex-1 py-28 text-center flex flex-col items-center justify-center">
          <div className="w-9 h-9 border-4 border-[#0f766e] border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-gray-500 font-medium text-sm">Memuat artikel berita...</p>
        </div>
        <PublicFooter />
      </main>
    );
  }

  if (!data) {
    return (
      <main className="w-full bg-white text-foreground min-h-screen flex flex-col">
        <PublicHeader />
        <div className="flex-1 py-28 text-center px-4 flex flex-col items-center justify-center">
          <p className="text-lg font-bold text-gray-700 mb-2">Artikel tidak ditemukan</p>
          <p className="text-sm text-gray-500 mb-6">Artikel mungkin telah dihapus atau dipindahkan.</p>
          <Link
            href="/berita"
            className="px-5 py-2.5 bg-[#0f766e] text-white rounded-xl font-bold text-sm hover:bg-[#084d48] transition-colors"
          >
            Kembali ke Indeks Berita
          </Link>
        </div>
        <PublicFooter />
      </main>
    );
  }

  const imageUrl = data.gambar || data.image;
  const formattedDate = formatDateIndonesian(data.created_at);

  return (
    <main className="w-full bg-white text-foreground min-h-screen flex flex-col">
      <PublicHeader />

      {/* Breadcrumb */}
      <section className="w-full border-b border-gray-200 bg-gray-50 px-6 py-4 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center gap-2 text-sm flex-wrap text-gray-600">
            <Link href="/" className="hover:text-[#0f766e] transition-colors">
              Beranda
            </Link>
            <ChevronRight size={15} className="text-gray-400" />
            <Link href="/berita" className="hover:text-[#0f766e] transition-colors">
              Berita
            </Link>
            <ChevronRight size={15} className="text-gray-400" />
            <span className="text-[#0f766e] font-semibold truncate max-w-[220px] sm:max-w-md">
              {data.title}
            </span>
          </div>
        </div>
      </section>

      {/* Article Content */}
      <article className="w-full flex-1 px-6 py-10 sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-4xl">
          <Link
            href="/berita"
            className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#0f766e] mb-8 font-semibold transition-colors group"
          >
            <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
            Kembali ke daftar berita
          </Link>

          <header className="mb-10">
            <div className="flex items-center flex-wrap gap-3 mb-4 text-xs">
              <span className="font-bold uppercase px-3 py-1 rounded-md bg-[#0f766e]/10 text-[#0f766e]">
                Berita Desa
              </span>
              <span className="inline-flex items-center gap-1.5 text-gray-500">
                <Calendar size={14} className="text-gray-400" />
                {formattedDate}
              </span>
              <span className="text-gray-300">•</span>
              <span className="inline-flex items-center gap-1.5 text-gray-500">
                <User size={14} className="text-gray-400" />
                Admin Gampong Jeulingke
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gray-900 leading-tight">
              {data.title}
            </h1>
          </header>

          {/* Featured Image */}
          {imageUrl && (
            <div className="w-full rounded-2xl overflow-hidden mb-10 shadow-lg border border-gray-100 bg-gray-50 aspect-video max-h-[480px]">
              <img
                src={imageUrl}
                alt={data.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Rich Content Body with .article-content styling */}
          <div
            className="article-content border-b border-gray-100 pb-12"
            dangerouslySetInnerHTML={{ __html: data.description || '<p>Tidak ada isi artikel.</p>' }}
          />

          {/* Video Embed if available */}
          {data.video_link && (() => {
            const getYoutubeEmbedUrl = (url: string) => {
              const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
              const match = url.match(regExp);
              return match && match[2].length === 11
                ? `https://www.youtube.com/embed/${match[2]}`
                : null;
            };
            const embedUrl = getYoutubeEmbedUrl(data.video_link);

            return (
              <div className="mt-10 mb-8 p-6 rounded-2xl bg-gray-50 border border-gray-200">
                <h3 className="text-base font-bold text-gray-900 mb-4">Video Terkait</h3>
                {embedUrl ? (
                  <div className="relative w-full overflow-hidden rounded-xl shadow-md aspect-video bg-black">
                    <iframe
                      src={embedUrl}
                      className="absolute top-0 left-0 w-full h-full"
                      allowFullScreen
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    />
                  </div>
                ) : (
                  <a
                    href={data.video_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-sm rounded-xl transition-colors shadow-sm"
                  >
                    Tonton Video di YouTube
                  </a>
                )}
              </div>
            );
          })()}

          {/* Share Buttons */}
          <div className="mt-10 pt-8 border-t border-gray-200">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">
              Bagikan Informasi Ini:
            </h3>
            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={() =>
                  window.open(
                    `https://wa.me/?text=${encodeURIComponent(data.title + '\n\n' + window.location.href)}`,
                    '_blank'
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#25D366] text-white text-xs font-bold hover:bg-[#1da851] transition-colors shadow-sm"
                title="Bagikan ke WhatsApp"
              >
                WhatsApp
              </button>
              <button
                onClick={() =>
                  window.open(
                    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`,
                    '_blank'
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm"
                title="Bagikan ke Facebook"
              >
                Facebook
              </button>
              <button
                onClick={() =>
                  window.open(
                    `https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(data.title)}`,
                    '_blank'
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-black text-white text-xs font-bold hover:bg-gray-800 transition-colors shadow-sm"
                title="Bagikan ke X"
              >
                Twitter / X
              </button>
              <button
                onClick={() => {
                  navigator.clipboard
                    .writeText(window.location.href)
                    .then(() => {
                      const btn = document.getElementById('copy-link-btn');
                      if (btn) {
                        btn.textContent = '✓ Link Tersalin!';
                        setTimeout(() => {
                          btn.textContent = 'Salin Link';
                        }, 2000);
                      }
                    })
                    .catch(() => alert('Gagal menyalin link'));
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200 transition-colors border border-gray-200"
                id="copy-link-btn"
              >
                Salin Link
              </button>
            </div>
          </div>
        </div>
      </article>

      <PublicFooter />
    </main>
  );
}
