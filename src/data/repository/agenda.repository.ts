import { createServerClient } from "@/lib/supabase/server";

export class AgendaRepository {
  /**
   * Mengambil semua agenda dari database
   */
  static async getAllAgenda() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_agenda')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Mengambil satu agenda berdasarkan uid
   */
  static async getAgendaByUid(uid: string) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_agenda')
      .select('*')
      .eq('uid', uid)
      .single();

    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }

  /**
   * Melakukan insert atau update pada agenda
   */
  static async upsertAgenda(payload: any) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_agenda')
      .upsert(payload, { onConflict: 'uid' })
      .select();

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Menghapus agenda berdasarkan uid
   */
  static async deleteAgenda(uid: string) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_agenda')
      .delete()
      .eq('uid', uid);

    if (error) throw new Error(error.message);
    return data;
  }
}
