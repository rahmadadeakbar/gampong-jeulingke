import { createServerClient } from "@/lib/supabase/server";

export class SliderRepository {
  static async getSliderImages(limit: number = 10) {
    const supabase = await createServerClient();
    
    const [galeriRes, beritaRes] = await Promise.all([
      supabase
        .from('jlke_galleries')
        .select('id, image, title, jlke_galleries_categories(kategori), tgl_keg')
        .not('image', 'is', null)
        .order('tgl_keg', { ascending: false })
        .limit(limit),
      supabase
        .from('jlke_berita')
        .select('id, gambar, title, created_at')
        .not('gambar', 'is', null)
        .order('created_at', { ascending: false })
        .limit(limit),
    ]);

    if (galeriRes.error) throw new Error(galeriRes.error.message);
    if (beritaRes.error) throw new Error(beritaRes.error.message);

    const gallerySlides = (galeriRes.data || []).map((item: any) => ({
      image: item.image,
      title: item.title || 'Dokumentasi Gampong',
      category: item.jlke_galleries_categories?.kategori || 'Kegiatan',
      source: 'galeri',
      created_at: item.tgl_keg,
    }));

    const beritaSlides = (beritaRes.data || []).map((item: any) => ({
      image: item.gambar,
      title: item.title || 'Berita Gampong',
      category: 'Berita',
      source: 'berita',
      created_at: item.created_at,
    }));

    const slides = [...gallerySlides, ...beritaSlides]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, limit);

    return slides;
  }
}
