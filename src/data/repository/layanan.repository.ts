import { createServerClient } from "@/lib/supabase/server";

export class LayananRepository {
  static async getAllLayanan() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_layanan')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  static async getLayananByLink(link: string) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_layanan')
      .select('*')
      .eq('link', link)
      .single();

    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }

  static async upsertLayanan(payload: any) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_layanan')
      .upsert(payload, { onConflict: 'id' })
      .select();

    if (error) throw new Error(error.message);
    return data;
  }

  static async deleteLayanan(id: string | number) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_layanan')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
    return data;
  }
}
