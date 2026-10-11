import { createServerClient } from "@/lib/supabase/server";

export class DusunRepository {
  static async getAllDusun() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_dusun')
      .select(`
        *,
        kadus_rel:jlke_penduduk!jlke_dusun_kadus_fkey(id, nik, nama)
      `)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  static async upsertDusun(payload: any) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_dusun')
      .upsert(payload)
      .select();

    if (error) throw new Error(error.message);
    return data;
  }

  static async deleteDusun(id: string | number) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_dusun')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
    return data;
  }
}
