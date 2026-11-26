'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Calendar, Clock, MapPin, ChevronRight, ArrowRight, Sparkles } from 'lucide-react';
import { getAllAgendaAction } from '@/actions/agenda.action';
import { isAgendaPublished, formatAgendaDate, stripHtml } from '@/lib/formatters';

interface AgendaItem {
  uid: string;
  title: string;
  deskripsi: string;
  date: string;
  interval?: string;
  lokasi?: string;
  image?: string | null;
  is_published?: boolean;
  status?: string;
}

export default function AgendaBeranda() {
  const [items, setItems] = useState<AgendaItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('cached_agenda');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed)) {
            return parsed.filter(isAgendaPublished);
          }
        }
      } catch {}
    }
    return [];
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    // Timeout race 4 detik
    const timer = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 4000);

    getAllAgendaAction()
      .then((res) => {
        if (!isMounted) return;
        if (res.success && Array.isArray(res.data)) {
          // Hanya ambil agenda yang dipublikasikan di Beranda
          const published = res.data.filter(isAgendaPublished);
          setItems(published);
          try {
            localStorage.setItem('cached_agenda', JSON.stringify(res.data));
          } catch {}
        }
      })
      .catch((err) => {
        console.warn('[AgendaBeranda] Gagal memuat agenda online:', err);
      })
      .finally(() => {
        if (isMounted) {
          clearTimeout(timer);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, []);

  // Jika tidak ada agenda yang dipublikasikan dan loading selesai, jangan tampilkan section
  if (!loading && items.length === 0) {
    return null;
  }

  // Ambil maksimal 3 agenda terbaru untuk ditampilkan di beranda
  const displayItems = items.slice(0, 3);

  return (
    <section className="w-full bg-white px-6 py-16 sm:px-8 sm:py-24 lg:px-12 border-t border-gray-200">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#0f766e]/10 px-4 py-2 mb-4">
              <Calendar size={16} className="text-[#0f766e]" />
              <span className="text-sm font-semibold text-[#0f766e] uppercase tracking-wider">
                Agenda Gampong
              </span>
            </div>
            <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl lg:text-5xl tracking-tight">
              Agenda & Kegiatan Terkini
            </h2>
            <p className="text-gray-600 mt-2 max-w-xl text-sm sm:text-base leading-relaxed">
              Jadwal kegiatan musyawarah, gotong royong, dan agenda resmi yang dipublikasikan untuk seluruh warga Gampong Jeulingke.
            </p>
          </div>
          <Link
            href="/agenda"
            className="inline-flex items-center gap-2 rounded-lg border-2 border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 transition-all hover:border-[#0f766e] hover:text-[#0f766e] active:scale-95 shrink-0"
          >
            <span>Semua Agenda</span>
            <ChevronRight size={16} />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {displayItems.map((item) => (
            <article
              key={item.uid}
              className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-all duration-300 hover:shadow-xl hover:border-[#0f766e]/40 hover:-translate-y-1"
            >
              {item.image ? (
                <div className="relative aspect-video w-full overflow-hidden bg-gray-100">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 rounded-full bg-[#0f766e] px-3 py-1 text-xs font-bold text-white shadow-md">
                    {formatAgendaDate(item.date)}
                  </div>
                </div>
              ) : (
                <div className="p-6 pb-2 border-b border-gray-100 bg-gradient-to-br from-teal-50/40 to-white">
                  <div className="inline-flex items-center gap-2 rounded-full bg-teal-100/70 text-[#0f766e] px-3 py-1 text-xs font-bold">
                    <Calendar size={13} />
                    <span>{formatAgendaDate(item.date)}</span>
                  </div>
                </div>
              )}

              <div className="flex flex-1 flex-col p-6">
                <h3 className="mb-2 text-lg sm:text-xl font-bold text-gray-900 group-hover:text-[#0f766e] transition-colors line-clamp-2">
                  {item.title}
                </h3>

                <div className="space-y-1.5 mb-4 text-xs text-gray-500">
                  {item.interval && (
                    <div className="flex items-center gap-2">
                      <Clock size={13} className="text-[#0f766e] shrink-0" />
                      <span>{item.interval}</span>
                    </div>
                  )}
                  {item.lokasi && (
                    <div className="flex items-center gap-2">
                      <MapPin size={13} className="text-[#0f766e] shrink-0" />
                      <span className="truncate">{item.lokasi}</span>
                    </div>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-gray-600 line-clamp-3 mb-6 flex-1 leading-relaxed">
                  {stripHtml(item.deskripsi) || 'Agenda resmi Pemerintah Gampong Jeulingke.'}
                </p>

                <div className="mt-auto pt-4 border-t border-gray-100">
                  <Link
                    href="/agenda"
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0f766e] group-hover:gap-2.5 transition-all"
                  >
                    <span>Lihat Detail Agenda</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
