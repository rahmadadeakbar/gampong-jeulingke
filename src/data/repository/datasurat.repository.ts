import { createServerClient } from "@/lib/supabase/server";

export class DataSuratRepository {
  static async getAllDataSurat() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_data_surat')
      .select(`
        *,
        master:master_id (
          title,
          template
        ),
        dusun_detail:dusun (
          nama
        )
      `)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    // Fetch penduduk_detail manually to avoid schema cache issues with the new FK
    const niks = Array.from(new Set(data.map(d => d.nik).filter(Boolean)));
    if (niks.length > 0) {
      const { data: pendudukData } = await supabaseAdmin
        .from('jlke_penduduk')
        .select('id, nik')
        .in('nik', niks);

      if (pendudukData) {
        const pendudukMap = new Map(pendudukData.map(p => [p.nik, p]));
        data.forEach(d => {
          if (d.nik && pendudukMap.has(d.nik)) {
            d.penduduk_detail = { id: pendudukMap.get(d.nik)!.id };
          }
        });
      }
    }

    return data;
  }

  static async getDataSuratById(id: string | number) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_data_surat')
      .select('*')
      .eq('id', id)
      .single();

    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }

  static async insertDataSurat(payload: any) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_data_surat')
      .insert(payload)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async updateDataSurat(id: string | number, payload: any) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_data_surat')
      .update(payload)
      .eq('id', id)
      .select();

    if (error) throw new Error(error.message);
    if (!data || data.length === 0) throw new Error('Update failed or no rows affected (possible RLS or missing ID)');
    return data;
  }
}
