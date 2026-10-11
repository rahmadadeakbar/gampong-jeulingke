import { createServerClient } from "@/lib/supabase/server";

export class GaleriRepository {
  static async getCategories() {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_galleries_categories')
      .select('*')
      .order('id', { ascending: true });
    
    if (error) throw new Error(error.message);
    return data;
  }

  static async getGalleries() {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_galleries')
      .select('*, jlke_galleries_categories(kategori)')
      .order('tgl_keg', { ascending: false });
    
    if (error) throw new Error(error.message);
    return data;
  }

  static async getActiveGalleries() {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_galleries')
      .select('*, jlke_galleries_categories(kategori)')
      .eq('is_active', true)
      .order('tgl_keg', { ascending: false });
    
    if (error) throw new Error(error.message);
    return data;
  }

  static async saveCategory(id: number | null, catName: string) {
    const supabase = await createServerClient();
    if (id) {
      const { error } = await supabase.from('jlke_galleries_categories').update({ kategori: catName }).eq('id', id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from('jlke_galleries_categories').insert({ kategori: catName });
      if (error) throw new Error(error.message);
    }
    return true;
  }

  static async deleteCategory(id: number) {
    const supabase = await createServerClient();
    const { error } = await supabase.from('jlke_galleries_categories').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  }

  static async saveGallery(id: string | null, payload: any) {
    const supabase = await createServerClient();
    if (id) {
      const { error } = await supabase.from('jlke_galleries').update(payload).eq('id', id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from('jlke_galleries').insert(payload);
      if (error) throw new Error(error.message);
    }
    return true;
  }

  static async deleteGallery(id: string) {
    const supabase = await createServerClient();
    const { error } = await supabase.from('jlke_galleries').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  }
}
