import { createServerClient } from "@/lib/supabase/server";

export class PejabatRepository {
  static async getAllPejabat() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_pejabat')
      .select('*')
      .order('id', { ascending: true });

    if (error) throw new Error(error.message);
    return data;
  }

  static async upsertPejabat(payload: any) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_pejabat')
      .upsert(payload, { onConflict: 'slug' })
      .select();

    if (error) throw new Error(error.message);
    return data;
  }

  static async deletePejabat(slug: string) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_pejabat')
      .delete()
      .eq('slug', slug);

    if (error) throw new Error(error.message);
    return data;
  }
}
