'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { MapPin, ChevronRight, Calendar, Clock, ImageIcon } from 'lucide-react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { getAllAgendaAction } from '@/actions/agenda.action';

export default function AgendaPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAgenda = async () => {
      setLoading(true);
      try {
        const { data, error, success } = await getAllAgendaAction();
          
        if (!success) throw new Error(error);
        setItems(data || []);
      } catch (e) {
        console.error('Failed to fetch agenda:', e);
      } finally {
        setLoading(false);
      }
    };
    
    fetchAgenda();
  }, []);

  return (
    <main className="w-full bg-white text-foreground">
      <PublicHeader />

      <section className="w-full border-b border-gray-200 bg-gray-50 px-6 py-4 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-2 text-sm">
            <Link href="/" className="text-gray-600 hover:text-[#0f766e]">Beranda</Link>
            <ChevronRight size={16} className="text-gray-400" />
            <span className="text-[#0f766e] font-semibold">Agenda Kegiatan</span>
          </div>
        </div>
      </section>

      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="relative mx-auto max-w-6xl">
          <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
            Agenda Kegiatan Desa
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/90">
            Jadwal kegiatan, acara, dan program-program desa yang akan dilaksanakan
          </p>
        </div>
      </section>

      <section className="w-full px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-12 text-[#0f766e] font-semibold animate-pulse">Memuat agenda...</div>
            ) : items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center text-gray-500 bg-white">
                <Calendar size={48} className="mx-auto mb-4 opacity-20" />
                <p>Belum ada agenda yang dijadwalkan.</p>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.uid || item.id} className="group flex flex-col md:flex-row gap-6 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-xl transition-all duration-300">
                  {item.image ? (
                    <div className="w-full aspect-video md:aspect-auto md:w-72 md:min-h-[240px] relative rounded-xl overflow-hidden flex-shrink-0">
                      <img src={item.image} alt={item.title} className="w-full h-full object-cover absolute inset-0 group-hover:scale-105 transition-transform duration-500" />
                    </div>
                  ) : (
                    <div className="w-full aspect-video md:aspect-auto md:w-72 md:min-h-[240px] bg-gray-50 rounded-xl border border-gray-100 flex flex-col items-center justify-center flex-shrink-0 text-gray-400">
                      <ImageIcon size={48} className="mb-2 opacity-30" />
                      <span className="text-sm font-medium">Tanpa Gambar</span>
                    </div>
                  )}
                  <div className="flex-1 flex flex-col py-2 justify-center">
                    <div className="flex flex-wrap items-center gap-3 text-sm text-[#0f766e] font-bold mb-4 bg-[#0f766e]/10 w-fit px-4 py-1.5 rounded-full">
                      <Calendar size={16} />
                      <span>{item.date}</span>
                      {item.interval && (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0f766e]/40"></span>
                          <Clock size={16} />
                          <span>{item.interval}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-[#0f766e] transition-colors leading-tight">
                      {item.title}
                    </h3>
                    <div className="flex items-start gap-2 text-gray-600 mb-4">
                      <MapPin size={18} className="text-[#f59d31] flex-shrink-0 mt-0.5" />
                      <span className="font-semibold text-gray-800">{item.lokasi || 'Lokasi tidak ditentukan'}</span>
                    </div>
                    <p className="text-gray-600 leading-relaxed line-clamp-3">
                      {item.deskripsi}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
