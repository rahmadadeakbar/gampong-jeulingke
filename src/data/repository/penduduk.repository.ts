import { createServerClient } from "@/lib/supabase/server";

export class PendudukRepository {
  static async getAllPenduduk() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_penduduk')
      .select(`
        *,
        dusun_detail:dusun!jlke_penduduk_dusun_fkey (
          nama
        )
      `)
      .order('nama', { ascending: true });

    if (error) throw new Error(error.message);
    return data;
  }

  static async getPendudukPaginated(page: number, limit: number, searchQuery: string = '', dusunFilter: string = 'all') {
    const supabaseAdmin = await createServerClient();
    let query = supabaseAdmin
      .from('jlke_penduduk')
      .select(`
        *,
        dusun_rel:jlke_dusun!jlke_penduduk_dusun_fkey(id, nama)
      `, { count: 'exact' });

    if (searchQuery) {
      query = query.or(`nik.ilike.%${searchQuery}%,nama.ilike.%${searchQuery}%`);
    }

    if (dusunFilter !== 'all') {
      if (dusunFilter === 'none') {
        query = query.is('dusun', null);
      } else if (dusunFilter === 'registered') {
        query = query.not('dusun', 'is', null);
      } else {
        query = query.eq('dusun', dusunFilter);
      }
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw new Error(error.message);
    return { data, count };
  }

  static async getPendudukByNik(nik: string) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_penduduk')
      .select('*')
      .eq('nik', nik)
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async getPendudukById(id: string) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_penduduk')
      .select(`
        *,
        dusun_rel:jlke_dusun!jlke_penduduk_dusun_fkey(id, nama)
      `)
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async upsertPenduduk(payload: any) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_penduduk')
      .upsert(payload, { onConflict: 'nik' })
      .select();

    if (error) throw new Error(error.message);
    return data;
  }

  static async upsertBulkPenduduk(payload: any[]) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_penduduk')
      .upsert(payload, { onConflict: 'nik' })
      .select();

    if (error) throw new Error(error.message);
    return data;
  }

  static async deletePenduduk(id: string | number) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_penduduk')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
    return data;
  }
}
