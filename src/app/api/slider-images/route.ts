import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

// Menggabungkan gambar slider dari:
// 1. jlke_galeri  (upload manual / dokumentasi kegiatan)
// 2. jlke_berita  (gambar berita & pengumuman)
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 20);

    const [galeriRes, beritaRes] = await Promise.all([
      supabaseAdmin
        .from('jlke_galeri')
        .select('id, gambar, title, kategori, created_at')
        .not('gambar', 'is', null)
        .order('created_at', { ascending: false })
        .limit(limit),
      supabaseAdmin
        .from('jlke_berita')
        .select('id, gambar, title, created_at')
        .not('gambar', 'is', null)
        .order('created_at', { ascending: false })
        .limit(limit),
    ]);

    if (galeriRes.error) throw galeriRes.error;
    if (beritaRes.error) throw beritaRes.error;

    const gallerySlides = (galeriRes.data || []).map(item => ({
      image: item.gambar,
      title: item.title || 'Dokumentasi Gampong',
      category: item.kategori || 'kegiatan',
      source: 'galeri',
      created_at: item.created_at,
    }));

    const beritaSlides = (beritaRes.data || []).map(item => ({
      image: item.gambar,
      title: item.title || 'Berita Gampong',
      category: 'berita',
      source: 'berita',
      created_at: item.created_at,
    }));

    const slides = [...gallerySlides, ...beritaSlides]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, limit);

    return NextResponse.json({ data: slides });
  } catch (error: any) {
    console.error('API Slider Images Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}