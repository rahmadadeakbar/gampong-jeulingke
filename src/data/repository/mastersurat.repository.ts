import { createServerClient } from "@/lib/supabase/server";

export class MasterSuratRepository {
  static async getAllMasterSurat() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_master_surat')
      .select('*')
      .order('id', { ascending: true });

    if (error) throw new Error(error.message);
    return data;
  }

  static async getActiveMasterSurat() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_master_surat')
      .select('*')
      .eq('flag_aktif', true)
      .order('title', { ascending: true });

    if (error) throw new Error(error.message);
    return data;
  }

  static async getMasterSuratById(id: string) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_master_surat')
      .select('*')
      .eq('id', id)
      .eq('flag_aktif', true)
      .single();

    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }

  static async upsertMasterSurat(payload: any) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_master_surat')
      .upsert(payload, { onConflict: 'id' })
      .select();

    if (error) throw new Error(error.message);
    return data;
  }

  static async deleteMasterSurat(id: string | number) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_master_surat')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
    return data;
  }

  static async getPendudukColumns(): Promise<string[]> {
    const supabase = await createServerClient();
    
    // 1. Coba fetch dari baris data langsung
    const { data: pendudukData } = await supabase
      .from('jlke_penduduk')
      .select('*')
      .limit(1);

    if (pendudukData && pendudukData.length > 0) {
      return Object.keys(pendudukData[0]);
    }

    // 2. Coba fetch dari RPC
    const { data: rpcData, error: rpcError } = await supabase.rpc('jlke_get_tables_metadata');
    if (!rpcError && rpcData) {
      const pTable = rpcData.find((t: any) => t.table_name === 'jlke_penduduk');
      if (pTable && pTable.columns && pTable.columns.length > 0) {
        return pTable.columns;
      }
    }

    // 3. Fallback
    return ['id', 'nik', 'nama', 'kk', 'alamat', 'created_at', 'updated_at'];
  }
}
