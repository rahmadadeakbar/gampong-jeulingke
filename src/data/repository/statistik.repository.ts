import { createServerClient } from "@/lib/supabase/server";

export class StatistikRepository {
  static async getFrontpageStats() {
    const supabase = await createServerClient();
    
    // 1. Fetch Penduduk Data via RPC (Ultra Fast Aggregation)
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_statistik_penduduk');
    if (rpcError) throw new Error(rpcError.message);

    // 2. Fetch Surat Data (Level = 2 diproses)
    const { count: suratDiprosesCount, error: suratError } = await supabase
      .from('jlke_data_surat')
      .select('id', { count: 'exact', head: true })
      .eq('level', 2);
    if (suratError) throw new Error(suratError.message);

    // 3. Fetch Aset Data
    const { data: asetData, error: asetError } = await supabase
      .from('jlke_assets')
      .select('is_active, quality, jlke_assets_categories(kategori)');
    if (asetError) throw new Error(asetError.message);

    return {
      rpcData,
      suratDiprosesCount,
      asetData
    };
  }
}
