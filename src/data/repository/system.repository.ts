import { createServerClient } from "@/lib/supabase/server";

export class SystemRepository {
  /**
   * Mengambil semua data konfigurasi sistem dari tabel jlke_system
   */
  static async getAllSystemData() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_system')
      .select('*');
      
    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Mengambil satu data sistem berdasarkan slug
   */
  static async getSystemBySlug(slug: string) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_system')
      .select('*')
      .eq('slug', slug)
      .single();
      
    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }

  /**
   * Melakukan upsert data sistem
   */
  static async upsertSystemData(payload: any) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_system')
      .upsert(payload, { onConflict: 'slug' })
      .select();
      
    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Mengambil semua data detail desa dari jlke_detail
   */
  static async getAllDetailData() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_detail')
      .select('*');
      
    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Mengambil data detail desa dari jlke_detail
   */
  static async getDetailBySlug(slug: string) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_detail')
      .select('*')
      .eq('slug', slug)
      .single();
      
    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }

  /**
   * Melakukan upsert data detail desa
   */
  static async upsertDetailData(payload: any) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_detail')
      .upsert(payload, { onConflict: 'slug' })
      .select();
      
    if (error) throw new Error(error.message);
    return data;
  }
}
