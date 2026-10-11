import { createServerClient } from "@/lib/supabase/server";

export class AsetRepository {
  static async getCategories() {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_assets_categories')
      .select('*')
      .order('id', { ascending: true });
    
    if (error) throw new Error(error.message);
    return data;
  }

  static async getAssets() {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_assets')
      .select('*, jlke_assets_categories(kategori)')
      .order('created_at', { ascending: false });
    
    if (error) throw new Error(error.message);
    return data;
  }

  static async getHighQualityAssets() {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_assets')
      .select('*, jlke_assets_categories(kategori)')
      .eq('is_active', true)
      .gt('quality', 90)
      .order('quality', { ascending: false })
      .limit(3);
    
    if (error) throw new Error(error.message);
    return data;
  }

  static async saveCategory(id: number | null, catName: string) {
    const supabase = await createServerClient();
    if (id) {
      const { error } = await supabase.from('jlke_assets_categories').update({ kategori: catName }).eq('id', id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from('jlke_assets_categories').insert({ kategori: catName });
      if (error) throw new Error(error.message);
    }
    return true;
  }

  static async deleteCategory(id: number) {
    const supabase = await createServerClient();
    const { error } = await supabase.from('jlke_assets_categories').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  }

  static async saveAsset(id: string | null, payload: any) {
    const supabase = await createServerClient();
    if (id) {
      const { error } = await supabase.from('jlke_assets').update(payload).eq('id', id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from('jlke_assets').insert(payload);
      if (error) throw new Error(error.message);
    }
    return true;
  }

  static async deleteAsset(id: string) {
    const supabase = await createServerClient();
    const { error } = await supabase.from('jlke_assets').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  }
}
