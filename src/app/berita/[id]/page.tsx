'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, Calendar, ArrowLeft, Share2 } from 'lucide-react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { getBeritaByIdAction } from '@/actions/berita.action';
import { getSystemConfigAction } from '@/actions/system.action';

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
        const { data, success } = await getBeritaByIdAction(id);
        const sysRes = await getSystemConfigAction();
        if (sysRes.success && sysRes.data) {
          const logoItem = sysRes.data.logo || sysRes.data.image_logo;
          if (logoItem) setLogo(logoItem);
        }
          
        if (!success || !data) {
          router.push('/berita');
          return;
        }
        
        setData(data);
      } catch (e) {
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
      <main className="w-full bg-white text-foreground min-h-screen">
        <PublicHeader />
        <div className="py-24 text-center text-gray-500">Memuat artikel...</div>
        <PublicFooter />
      </main>
    );
  }

  if (!data) {
    return (
      <main className="w-full bg-white text-foreground min-h-screen">
        <PublicHeader />
        <div className="py-24 text-center text-gray-500">
          <p className="mb-4">Artikel tidak ditemukan.</p>
          <Link href="/berita" className="text-[#0f766e] font-semibold hover:underline">Kembali ke Indeks Berita</Link>
        </div>
        <PublicFooter />
      </main>
    );
  }

  return (
    <main className="w-full bg-white text-foreground">
      <PublicHeader />

      {/* Breadcrumb */}
      <section className="w-full border-b border-gray-200 bg-gray-50 px-6 py-4 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center gap-2 text-sm flex-wrap">
            <Link href="/" className="text-gray-600 hover:text-[#0f766e]">Beranda</Link>
            <ChevronRight size={16} className="text-gray-400" />
            <Link href="/berita" className="text-gray-600 hover:text-[#0f766e]">Berita</Link>
            <ChevronRight size={16} className="text-gray-400" />
            <span className="text-[#0f766e] font-semibold truncate max-w-[200px] sm:max-w-none">{data.title}</span>
          </div>
        </div>
      </section>

      {/* Article Content */}
      <article className="w-full px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-4xl">
          <Link href="/berita" className="inline-flex items-center gap-2 text-gray-500 hover:text-[#0f766e] mb-8 font-medium">
            <ArrowLeft size={18} /> Kembali ke daftar berita
          </Link>

          <header className="mb-10">
            <div className="flex items-center gap-4 mb-6 text-sm text-gray-600">
              <span className="font-semibold uppercase px-3 py-1 rounded-full bg-[#0f766e]/10 text-[#0f766e]">
                Berita
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar size={16} />
                {new Date(data.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
              <span>Oleh: Admin Desa</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 leading-tight mb-6">
              {data.title}
            </h1>
          </header>

          {data.gambar && (
            <div className="w-full h-64 sm:h-96 rounded-2xl overflow-hidden mb-10 shadow-lg border border-gray-100">
              <img src={data.gambar} alt={data.title} className="w-full h-full object-cover" />
            </div>
          )}

          <div 
            className="prose prose-lg max-w-none prose-p:leading-relaxed prose-p:text-gray-700 prose-headings:text-gray-900 prose-a:text-[#0f766e]"
            dangerouslySetInnerHTML={{ __html: data.description }}
          />

          {data.video_link && (() => {
            const getYoutubeEmbedUrl = (url: string) => {
              const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
              const match = url.match(regExp);
              return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
            };
            const embedUrl = getYoutubeEmbedUrl(data.video_link);
            
            return (
              <div className="mt-10 mb-8">
                {embedUrl ? (
                  <div className="relative w-full overflow-hidden rounded-2xl shadow-lg aspect-video">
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
                    className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors shadow-sm"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/></svg>
                    Tonton Video
                  </a>
                )}
              </div>
            );
          })()}
        
          {/* Share Buttons */}
          <div className="mt-12 pt-8 border-t border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900 mb-4 uppercase tracking-wider">Bagikan Artikel Ini:</h3>
            <div className="flex items-center gap-3 flex-wrap">
              <button 
                onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(data.title + '\n\n' + window.location.href)}`, '_blank')}
                className="w-10 h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center hover:bg-[#1da851] transition-colors shadow-sm"
                title="Bagikan ke WhatsApp"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              </button>
              <button 
                onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`, '_blank')}
                className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 transition-colors shadow-sm"
                title="Bagikan ke Facebook"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>
              </button>
              <button 
                onClick={() => window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(data.title)}`, '_blank')}
                className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center hover:bg-gray-800 transition-colors shadow-sm"
                title="Bagikan ke X (Twitter)"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path></svg>
              </button>
              <button 
                onClick={() => window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(data.title)}`, '_blank')}
                className="w-10 h-10 rounded-full bg-[#0088cc] text-white flex items-center justify-center hover:bg-[#006da3] transition-colors shadow-sm"
                title="Bagikan ke Telegram"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.96 6.504-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
              </button>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href).then(() => {
                    const btn = document.getElementById('copy-link-btn');
                    if (btn) { btn.textContent = '✓ Tersalin!'; setTimeout(() => { btn.textContent = '🔗'; }, 2000); }
                  }).catch(() => alert('Gagal menyalin link'));
                }}
                className="w-10 h-10 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center hover:bg-gray-200 transition-colors shadow-sm border border-gray-200"
                title="Salin Link"
                id="copy-link-btn"
              >
                🔗
              </button>
              <button 
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: data.title,
                      text: (data.description || '').replace(/<[^>]+>/g, '').substring(0, 100),
                      url: window.location.href
                    }).catch(() => {});
                  } else {
                    alert('Browser Anda tidak mendukung fitur berbagi bawaan.');
                  }
                }}
                className="w-10 h-10 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center hover:bg-gray-200 transition-colors shadow-sm border border-gray-200"
                title="Bagikan Lainnya"
              >
                <Share2 size={18} />
              </button>
            </div>
          </div>

        </div>
      </article>

      <PublicFooter />
    </main>
  );
}
