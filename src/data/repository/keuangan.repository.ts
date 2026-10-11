import { createServerClient } from "@/lib/supabase/server";

export class KeuanganRepository {
  static async getAllLaporan() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_laporan_keuangan')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  static async upsertLaporan(payload: any) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_laporan_keuangan')
      .upsert(payload)
      .select();

    if (error) throw new Error(error.message);
    return data;
  }

  static async deleteLaporan(id: string | number) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_laporan_keuangan')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
    return data;
  }
}
