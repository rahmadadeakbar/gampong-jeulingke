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

  static async getPendudukPaginated(
    page: number,
    limit: number,
    searchQuery: string = '',
    dusunFilter: string = 'all',
    kategoriFilter: string = 'all'
  ) {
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

    if (kategoriFilter === 'disabilitas') {
      query = query.eq('pnydng_cct', 1);
    } else if (kategoriFilter === 'miskin') {
      query = query.eq('is_miskin', 1);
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

    if (error) {
      // Fallback jika kolom is_miskin belum ditambahkan ke database
      if (error.message?.includes('is_miskin')) {
        if (payload.is_miskin === 1) {
          throw new Error(
            "Kolom 'is_miskin' belum ada di database Supabase. Jalankan migrasi: ALTER TABLE public.jlke_penduduk ADD COLUMN IF NOT EXISTS is_miskin INT DEFAULT 0;"
          );
        }
        const { is_miskin: _ignored, ...restPayload } = payload;
        const { data: retryData, error: retryError } = await supabaseAdmin
          .from('jlke_penduduk')
          .upsert(restPayload, { onConflict: 'nik' })
          .select();
        if (retryError) throw new Error(retryError.message);
        return retryData;
      }
      throw new Error(error.message);
    }
    return data;
  }

  static async updatePendudukFlag(id: string, field: 'pnydng_cct' | 'is_miskin', value: number) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_penduduk')
      .update({ [field]: value })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (field === 'is_miskin' && error.message?.includes('is_miskin')) {
        throw new Error(
          "Kolom 'is_miskin' belum tersedia di database Supabase. Jalankan SQL migrasi: ALTER TABLE public.jlke_penduduk ADD COLUMN IF NOT EXISTS is_miskin INT DEFAULT 0;"
        );
      }
      throw new Error(error.message);
    }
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
