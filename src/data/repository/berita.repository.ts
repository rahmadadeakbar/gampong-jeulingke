import { createServerClient } from "@/lib/supabase/server";

export class BeritaRepository {
  static async getAllBerita() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_berita')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  static async getBeritaById(id: string | number) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_berita')
      .select('*')
      .eq('id', id)
      .single();

    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }

  static async upsertBerita(payload: any) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_berita')
      .upsert(payload)
      .select();

    if (error) throw new Error(error.message);
    return data;
  }

  static async deleteBerita(id: string | number) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_berita')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
    return data;
  }
}
