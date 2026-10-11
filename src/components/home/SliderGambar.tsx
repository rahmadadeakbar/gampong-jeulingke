'use client';

import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, Camera } from 'lucide-react';
import { getSliderImagesAction } from '@/actions/slider.action';

interface Slide {
  image: string;
  title: string;
  category: string;
  source: 'galeri' | 'berita';
  created_at: string;
}

const FALLBACK_SLIDES: Slide[] = [
  {
    image: '',
    title: 'Selamat Datang di Gampong Digital',
    category: 'Profil Desa',
    source: 'galeri',
    created_at: new Date().toISOString(),
  },
];

export default function SliderGambar() {
  const [slides, setSlides] = useState<Slide[] | null>(null);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState<Record<number, boolean>>({});

  useEffect(() => {
    getSliderImagesAction(8)
      .then(res => {
        if (res.success && res.data && res.data.length > 0) {
          setSlides(res.data);
        } else {
          setSlides(FALLBACK_SLIDES);
        }
      })
      .catch(() => setSlides(FALLBACK_SLIDES));
  }, []);

  const next = useCallback(() => {
    setIndex(prev => (slides && slides.length > 1 ? (prev + 1) % slides.length : 0));
  }, [slides]);

  const prev = useCallback(() => {
    setIndex(prev => (slides && slides.length > 1 ? (prev - 1 + slides.length) % slides.length : 0));
  }, [slides]);

  useEffect(() => {
    if (!slides || slides.length <= 1) return;
    const timer = setInterval(next, 5000);
    return () => clearInterval(timer);
  }, [slides, next]);

  if (!slides) {
    return (
      <div className="w-full h-[280px] sm:h-[360px] lg:h-[420px] rounded-2xl bg-white/10 animate-pulse flex items-center justify-center">
        <ImageIcon size={40} className="text-white/20" />
      </div>
    );
  }

  const current = slides[index];
  const isImgLoaded = loaded[index];

  return (
    <div className="relative w-full h-[280px] sm:h-[360px] lg:h-[420px] overflow-hidden rounded-2xl shadow-lg">
      {current.image && (
        <img
          src={current.image}
          alt={current.title}
          onLoad={() => setLoaded(prev => ({ ...prev, [index]: true }))}
          className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ${isImgLoaded ? 'opacity-100' : 'opacity-0'}`}
        />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-[#084d48]/95 via-[#084d48]/40 to-transparent" />

      {!isImgLoaded && (
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] flex items-center justify-center">
          <Camera size={56} className="text-white/30" />
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur px-4 py-1.5 mb-3">
          <span className="text-xs font-bold uppercase tracking-wide text-white">
            {current.category}
          </span>
        </div>
        <h2 className="max-w-3xl text-xl sm:text-3xl font-bold text-white leading-tight drop-shadow">
          {current.title}
        </h2>
      </div>

      {slides.length > 1 && (
        <>
          <button
            onClick={prev}
            aria-label="Slide sebelumnya"
            className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/20 backdrop-blur text-white hover:bg-white/40 transition-all"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={next}
            aria-label="Slide berikutnya"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/20 backdrop-blur text-white hover:bg-white/40 transition-all"
          >
            <ChevronRight size={20} />
          </button>
        </>
      )}

      {slides.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-2 rounded-full transition-all ${i === index ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
