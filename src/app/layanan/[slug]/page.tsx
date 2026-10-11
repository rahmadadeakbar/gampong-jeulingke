'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, ArrowLeft } from 'lucide-react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { getLayananByLinkAction } from '@/actions/layanan.action';

export default function DetailLayananPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const fetchLayananDetail = async () => {
      setLoading(true);
      try {
        const link = `/layanan/${slug}`;
        const { data, success } = await getLayananByLinkAction(link);
        if (!success || !data) {
          router.push('/layanan');
          return;
        }
        setData(data);
      } catch (e) {
        console.error(e);
        router.push('/layanan');
      } finally {
        setLoading(false);
      }
    };
    fetchLayananDetail();
  }, [slug, router]);

  if (loading) {
    return (
      <main className="w-full min-h-screen bg-white flex flex-col">
        <PublicHeader />
        <div className="flex-1 flex flex-col items-center justify-center">
          <div className="w-8 h-8 border-4 border-[#0f766e] border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-gray-500 font-medium">Memuat data layanan...</p>
        </div>
        <PublicFooter />
      </main>
    );
  }

  if (!data) return null;

  return (
    <main className="w-full bg-white text-foreground flex flex-col min-h-screen">
      <PublicHeader />

      {/* Breadcrumb */}
      <section className="w-full border-b border-gray-200 bg-gray-50 px-6 py-4 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center gap-2 text-sm">
            <Link href="/" className="text-gray-600 hover:text-[#0f766e]">Beranda</Link>
            <ChevronRight size={16} className="text-gray-400" />
            <Link href="/layanan" className="text-gray-600 hover:text-[#0f766e]">Layanan</Link>
            <ChevronRight size={16} className="text-gray-400" />
            <span className="text-[#0f766e] font-semibold truncate max-w-[200px] sm:max-w-none">{data.title}</span>
          </div>
        </div>
      </section>

      {/* Article Content */}
      <section className="px-6 py-12 sm:px-8 sm:py-16 lg:px-12 flex-1">
        <div className="mx-auto max-w-4xl">
          <button 
            onClick={() => router.back()}
            className="mb-8 flex items-center gap-2 text-sm font-semibold text-[#0f766e] hover:text-[#084d48] transition-colors"
          >
            <ArrowLeft size={16} /> Kembali ke Daftar Layanan
          </button>

          <article className="bg-white rounded-3xl p-8 sm:p-12 border border-gray-100 shadow-xl relative overflow-hidden">
            {/* Header pattern */}
            <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-r from-[#0f766e]/10 to-transparent pointer-events-none" />
            
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-start gap-8 mb-12 border-b border-gray-100 pb-8">
              {data.gambar ? (
                <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-gray-50 flex items-center justify-center shrink-0 border border-gray-100 shadow-sm p-4">
                  <img 
                    src={data.gambar} 
                    alt={data.title} 
                    className="w-full h-full object-contain" 
                  />
                </div>
              ) : (
                <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-[#0f766e]/5 flex items-center justify-center shrink-0 border border-[#0f766e]/10 shadow-sm">
                  <span className="text-4xl text-[#0f766e] font-bold">{data.title.charAt(0)}</span>
                </div>
              )}
              
              <div className="pt-2">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 leading-tight mb-4">
                  {data.title}
                </h1>
                <div className="inline-block bg-[#0f766e]/10 text-[#0f766e] px-4 py-2 rounded-full font-semibold text-sm">
                  Layanan Publik Gampong
                </div>
              </div>
            </div>

            <div className="prose prose-lg prose-gray max-w-none prose-headings:text-gray-900 prose-a:text-[#0f766e] prose-strong:text-gray-900">
              {data.description ? (
                <div className="text-gray-600 leading-relaxed space-y-4" dangerouslySetInnerHTML={{ __html: data.description }} />
              ) : (
                <p className="text-gray-500 italic">Tidak ada deskripsi tersedia untuk layanan ini.</p>
              )}
            </div>

            <div className="mt-16 pt-8 border-t border-gray-100">
              <div className="bg-blue-50 rounded-2xl p-6 border border-blue-100 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div>
                  <h3 className="text-lg font-bold text-blue-900 mb-1">Butuh bantuan lebih lanjut?</h3>
                  <p className="text-blue-700 text-sm">Hubungi operator Gampong jika Anda membutuhkan panduan terkait layanan ini.</p>
                </div>
                <Link href="/kontak" className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-md hover:shadow-lg text-sm flex items-center gap-2">
                  Hubungi Layanan Bantuan
                </Link>
              </div>
            </div>
          </article>
        </div>
      </section>
      
      <PublicFooter />
    </main>
  );
}
