'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Camera, Sparkles, MapPin } from 'lucide-react';
import { getSliderImagesAction } from '@/actions/slider.action';
import { getAllPejabatAction } from '@/actions/pejabat.action';
import { desaInfo } from '@/data/mock/beranda';
import { sliderDb } from '@/lib/sliderDb';
import { pejabatDb } from '@/lib/pejabatDb';

interface Slide {
  image: string;
  title: string;
  category: string;
  source: 'galeri' | 'berita';
  created_at: string;
}

interface KeuchikData {
  name: string;
  title: string;
  photo?: string | null;
}

const DEFAULT_KEUCHIK: KeuchikData = {
  name: 'H. ZULHAN HANAFIAH, S.Kom',
  title: 'Keuchik Gampong Jeulingke',
  photo: '/images/keuchik-portrait-hd.png',
};

function extractKeuchik(list: any[]): KeuchikData | null {
  if (!Array.isArray(list) || list.length === 0) return null;
  const found =
    list.find((p) => p.slug === 'keuchik' || p.urut === 1) ||
    list.find((p) => (p.title || '').toLowerCase().includes('keuchik'));
  if (!found) return null;

  const rawName =
    found.value && String(found.value).trim().length > 0 && String(found.value).trim() !== 'Belum Diisi'
      ? String(found.value).trim()
      : found.nama && String(found.nama).trim().length > 0
        ? String(found.nama).trim()
        : found.name && String(found.name).trim().length > 0
          ? String(found.name).trim()
          : DEFAULT_KEUCHIK.name;

  const rawTitle =
    found.title && String(found.title).trim().length > 0
      ? String(found.title).trim()
      : DEFAULT_KEUCHIK.title;

  return {
    name: rawName,
    title: rawTitle,
    photo: found.photo || DEFAULT_KEUCHIK.photo,
  };
}

const WELCOME_SLIDE: Slide = {
  image: '/images/banner-keuchik-jeulingke.jpg',
  title: 'Selamat Datang di Gampong Jeulingke',
  category: 'Selamat Datang',
  source: 'galeri',
  created_at: new Date().toISOString(),
};

const FALLBACK_SLIDES: Slide[] = [
  WELCOME_SLIDE,
  {
    image: '',
    title: 'Pesona Gampong Jeulingke',
    category: 'Profil Desa',
    source: 'galeri',
    created_at: new Date().toISOString(),
  },
  {
    image: '',
    title: 'Masyarakat Bersatu, Gampong Berdaya',
    category: 'Kegiatan Warga',
    source: 'galeri',
    created_at: new Date().toISOString(),
  },
  {
    image: '',
    title: 'Pembangunan yang Transparan',
    category: 'Infrastruktur',
    source: 'galeri',
    created_at: new Date().toISOString(),
  },
];

const AUTOPLAY_MS = 6000;

interface BannerSliderProps {
  initialPejabat?: any[];
}

export default function BannerSlider({ initialPejabat }: BannerSliderProps = {}) {
  const [slides, setSlides] = useState<Slide[] | null>(null);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState<Record<number, boolean>>({});
  const [paused, setPaused] = useState(false);
  const [keuchik, setKeuchik] = useState<KeuchikData>(() => {
    if (initialPejabat && initialPejabat.length > 0) {
      return extractKeuchik(initialPejabat) || DEFAULT_KEUCHIK;
    }
    return DEFAULT_KEUCHIK;
  });

  // Re-sync saat initialPejabat dari parent berubah
  useEffect(() => {
    if (initialPejabat && initialPejabat.length > 0) {
      const k = extractKeuchik(initialPejabat);
      if (k) setKeuchik(k);
    }
  }, [initialPejabat]);

  // Load Pejabat Desa: Dexie (0ms) + getAllPejabatAction() async
  useEffect(() => {
    if (pejabatDb) {
      pejabatDb.local_data_pejabat
        .toArray()
        .then((cached) => {
          const k = extractKeuchik(cached);
          if (k) setKeuchik(k);
        })
        .catch(() => { });
    }

    if (typeof navigator === 'undefined' || navigator.onLine) {
      getAllPejabatAction()
        .then((res) => {
          if (res.success && res.data && res.data.length > 0) {
            const k = extractKeuchik(res.data);
            if (k) setKeuchik(k);
          }
        })
        .catch(() => { });
    }
  }, []);

  // Load slider images
  useEffect(() => {
    // 1. Muat dari IndexedDB local_slider_image melalui Dexie.js (0ms)
    if (sliderDb) {
      sliderDb.local_slider_image
        .toArray()
        .then((cached) => {
          if (cached && cached.length > 0) {
            setSlides([WELCOME_SLIDE, ...cached]);
          } else {
            setSlides(FALLBACK_SLIDES);
          }
        })
        .catch(() => setSlides(FALLBACK_SLIDES));
    } else {
      setSlides(FALLBACK_SLIDES);
    }

    // 2. Jika online, perbarui dari server
    if (typeof navigator === 'undefined' || navigator.onLine) {
      getSliderImagesAction(8)
        .then((res) => {
          if (res.success && res.data && res.data.length > 0) {
            setSlides([WELCOME_SLIDE, ...res.data]);
            if (sliderDb) {
              const sDb = sliderDb;
              sDb
                .transaction('rw', sDb.local_slider_image, async () => {
                  await sDb.local_slider_image.clear();
                  await sDb.local_slider_image.bulkAdd(res.data);
                })
                .catch(() => { });
            }
          }
        })
        .catch(() => { });
    }
  }, []);

  const next = useCallback(() => {
    setIndex((prev) => (slides && slides.length > 1 ? (prev + 1) % slides.length : 0));
  }, [slides]);

  const prev = useCallback(() => {
    setIndex((prev) => (slides && slides.length > 1 ? (prev - 1 + slides.length) % slides.length : 0));
  }, [slides]);

  useEffect(() => {
    if (!slides || slides.length <= 1 || paused) return;
    const timer = setInterval(next, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [slides, next, paused]);

  if (!slides) {
    return (
      <div className="relative w-full h-[380px] sm:h-[480px] lg:h-[600px] bg-gradient-to-br from-[#042f2e] via-[#0f766e] to-[#084d48] animate-pulse flex items-center justify-center">
        <Camera size={56} className="text-white/20" />
      </div>
    );
  }

  return (
    <section
      className="relative w-full h-[420px] sm:h-[520px] lg:h-[620px] overflow-hidden bg-[#084d48]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Galeri sorotan Gampong"
    >
      {slides.map((slide, i) => {
        const active = i === index;
        const isImgLoaded = loaded[i];
        const isWelcome = slide.category === 'Selamat Datang';
        return (
          <div
            key={i}
            className={`absolute inset-0 transition-opacity duration-1000 ease-out ${active ? 'opacity-100 z-10' : 'opacity-0 z-0'
              }`}
            aria-hidden={!active}
          >
            {isWelcome ? (
              <div className="absolute inset-0 bg-gradient-to-br from-[#042f2e] via-[#0f766e] to-[#084d48]">
                {/* Technical grid pattern consistent with template */}
                <div
                  className="absolute inset-0 opacity-15"
                  style={{
                    backgroundImage:
                      'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)',
                    backgroundSize: '40px 40px',
                  }}
                />
                {/* Emerald & teal ambient radial glow */}
                <div
                  className="absolute inset-0 opacity-45 pointer-events-none"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 75% 50%, rgba(45, 212, 191, 0.35), transparent 50%), radial-gradient(circle at 20% 30%, rgba(20, 184, 166, 0.4), transparent 45%)',
                  }}
                />
                {/* Decorative teal geometric arcs */}
                <svg
                  className="absolute right-0 top-0 h-full w-3/4 pointer-events-none opacity-20"
                  viewBox="0 0 700 450"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M 50 0 C 250 180, 300 280, 700 450"
                    stroke="#5eead4"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M 150 0 C 350 160, 400 300, 700 380"
                    stroke="#5eead4"
                    strokeWidth="1"
                    strokeDasharray="6 6"
                  />
                  <circle
                    cx="580"
                    cy="225"
                    r="140"
                    stroke="#5eead4"
                    strokeWidth="0.75"
                    opacity="0.4"
                    strokeDasharray="4 4"
                  />
                </svg>
                <div className="absolute right-8 bottom-12 sm:right-16 sm:bottom-16 opacity-15 pointer-events-none">
                  <Sparkles size={160} className="text-emerald-300" strokeWidth={1} />
                </div>
              </div>
            ) : slide.image ? (
              <>
                <img
                  src={slide.image}
                  alt={slide.title}
                  onLoad={() => setLoaded((prev) => ({ ...prev, [i]: true }))}
                  className={`absolute inset-0 h-full w-full object-cover transition-transform ease-out ${active && isImgLoaded ? 'scale-110' : 'scale-100'
                    }`}
                  style={{ transitionDuration: '8000ms' }}
                />
                {!isImgLoaded && (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] flex items-center justify-center">
                    <Camera size={64} className="text-white/25" />
                  </div>
                )}
              </>
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48]">
                <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.35), transparent 45%), radial-gradient(circle at 85% 70%, rgba(245,157,49,0.4), transparent 40%)',
                  }}
                />
                <div
                  className="absolute inset-0 opacity-10"
                  style={{
                    backgroundImage:
                      'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
                    backgroundSize: '48px 48px',
                  }}
                />
                <div className="absolute right-6 bottom-8 sm:right-16 sm:bottom-16 lg:right-32 opacity-15">
                  <Sparkles size={180} className="text-white" strokeWidth={1} />
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Overlays */}
      {slides[index].category !== 'Selamat Datang' ? (
        <>
          <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#041f1c]/95 via-[#041f1c]/30 to-transparent" />
          <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-[#041f1c]/80 via-transparent to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-24 bg-gradient-to-b from-black/40 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24 bg-gradient-to-t from-[#0f766e]/60 to-transparent" />
        </>
      ) : (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-20 bg-gradient-to-b from-black/40 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-gradient-to-t from-black/40 to-transparent" />
        </>
      )}

      {/* Content */}
      <div
        className={`relative z-30 mx-auto flex h-full max-w-7xl px-6 sm:px-8 lg:px-12 ${slides[index].category === 'Selamat Datang'
            ? 'flex-col justify-center py-10 pb-16 sm:pb-20'
            : 'flex-col justify-end pb-20 sm:pb-24 lg:pb-28'
          }`}
      >
        {slides[index].category === 'Selamat Datang' ? (
          <div
            key={index}
            className="reveal-up flex flex-col md:flex-row items-center justify-between gap-6 sm:gap-8 lg:gap-16 w-full"
          >
            {/* Left: Text & CTA */}
            <div className="max-w-2xl space-y-3.5 sm:space-y-5 text-left flex-1">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-950/60 border border-emerald-400/40 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-200 shadow-sm backdrop-blur-md">
                <Sparkles size={14} className="text-emerald-300" />
                <span>Portal Resmi Pemerintahan</span>
              </div>
              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold leading-tight text-white drop-shadow-xl tracking-tight">
                Selamat Datang di Gampong Jeulingke
              </h1>
              <p className="max-w-xl text-xs sm:text-base lg:text-lg leading-relaxed text-emerald-50/90 drop-shadow-md">
                Kota Banda Aceh. Pelayanan publik, informasi, dan transparansi untuk seluruh warga.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href="/profil-desa"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#f59e0b] hover:bg-[#d97706] text-gray-950 font-bold px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm shadow-lg transition-all hover:gap-3 hover:shadow-xl active:scale-95"
                >
                  <span>Profil Gampong</span>
                  <ChevronRight size={18} />
                </Link>
                <Link
                  href="/layanan/surat-keterangan"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-900/50 hover:bg-emerald-800/60 border border-emerald-400/30 text-white font-semibold px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm backdrop-blur-md transition-all active:scale-95"
                >
                  <span>Layanan Warga</span>
                </Link>
              </div>
            </div>

            {/* Right: Keuchik Arch Frame with Dynamic Photo, Name & Title */}
            <div className="relative shrink-0 flex flex-col items-center select-none mt-2 md:mt-0">
              {/* Ambient emerald & gold glow behind arch */}
              <div className="absolute -inset-4 bg-gradient-to-t from-emerald-500/25 via-teal-400/20 to-amber-400/20 rounded-full blur-2xl pointer-events-none" />

              {/* Arch Frame */}
              <div className="relative w-44 sm:w-56 md:w-64 lg:w-72 flex flex-col items-center group">
                {/* Arch Window */}
                <div className="relative w-full aspect-[4/5] rounded-t-full rounded-b-2xl overflow-hidden border-2 sm:border-[3px] border-amber-400/90 shadow-[0_12px_40px_rgba(0,0,0,0.6)] ring-4 ring-emerald-950/70 bg-gradient-to-b from-[#0b3d36] via-[#082e29] to-[#041c19]">
                  <img
                    src={keuchik.photo || '/images/keuchik-portrait-hd.png'}
                    alt={`${keuchik.name} - ${keuchik.title}`}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/images/keuchik-portrait-hd.png';
                    }}
                  />
                  {/* Subtle inner vignette */}
                  <div className="pointer-events-none absolute inset-0 rounded-t-full shadow-[inset_0_0_24px_rgba(0,0,0,0.45)]" />
                </div>

                {/* Dynamic Nameplate Box */}
                <div className="-mt-4 relative z-10 w-[92%] sm:w-[94%] bg-gradient-to-b from-[#062421] via-[#031715] to-[#010a09] border border-amber-400/80 rounded-lg py-2 px-3 text-center shadow-2xl shadow-black/80 backdrop-blur-md">
                  <div className="text-xs sm:text-sm font-bold text-amber-300 tracking-wide font-serif truncate">
                    {keuchik.name}
                  </div>
                  <div className="text-[9px] sm:text-[10px] font-semibold text-amber-200/80 tracking-wider uppercase mt-0.5 truncate">
                    {keuchik.title}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div key={index} className="reveal-up max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md px-4 py-1.5 border border-white/20">
              <MapPin size={14} className="text-[#f59d31]" />
              <span className="text-xs sm:text-sm font-bold uppercase tracking-widest text-white">
                {slides[index].category}
              </span>
            </div>
            <h1 className="text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl drop-shadow-lg">
              {slides[index].title}
            </h1>
            <p className="hidden sm:block max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              Dokumentasi dan momen terbaik dari {desaInfo.name}, {desaInfo.kecamatan}, {desaInfo.kota}.
            </p>
          </div>
        )}
      </div>

      {/* Arrows */}
      {slides.length > 1 && (
        <>
          <button
            onClick={prev}
            aria-label="Slide sebelumnya"
            className="group absolute left-4 top-1/2 z-30 -translate-y-1/2 rounded-full border border-white/30 bg-white/10 p-2.5 text-white backdrop-blur-md transition-all hover:bg-white/25 hover:scale-110 sm:left-6"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            onClick={next}
            aria-label="Slide berikutnya"
            className="group absolute right-4 top-1/2 z-30 -translate-y-1/2 rounded-full border border-white/30 bg-white/10 p-2.5 text-white backdrop-blur-md transition-all hover:bg-white/25 hover:scale-110 sm:right-6"
          >
            <ChevronRight size={22} />
          </button>
        </>
      )}

      {/* Dots */}
      {slides.length > 1 && (
        <div className="absolute bottom-8 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 sm:bottom-10">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${i === index ? 'w-8 bg-[#f59d31]' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
            />
          ))}
        </div>
      )}

      {/* Autoplay progress */}
      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-0 z-30 h-1 bg-white/10">
          <div
            key={index}
            className="h-full bg-gradient-to-r from-[#f59d31] to-[#fbbf24] shadow-[0_0_12px_rgba(245,157,49,0.8)]"
            style={{
              animation: `banner-progress ${AUTOPLAY_MS}ms linear forwards`,
              animationPlayState: paused ? 'paused' : 'running',
            }}
          />
        </div>
      )}
    </section>
  );
}
