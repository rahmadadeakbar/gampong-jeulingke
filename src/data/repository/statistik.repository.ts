import { createServerClient } from "@/lib/supabase/server";

export class StatistikRepository {
  static async getFrontpageStats() {
    const supabase = await createServerClient();
    
    // 1. Fetch Penduduk, Surat, Aset, Disabilitas, dan Miskin secara paralel (Promise.all)
    const [
      { data: rpcData, error: rpcError },
      { count: suratDiprosesCount, error: suratError },
      { data: asetData, error: asetError },
      { data: disabilitasRows, count: disabilitasCount, error: disabilitasError },
      miskinResult
    ] = await Promise.all([
      supabase.rpc('get_statistik_penduduk'),
      supabase.from('jlke_data_surat').select('id', { count: 'exact', head: true }).eq('level', 2),
      supabase.from('jlke_assets').select('is_active, quality, jlke_assets_categories(kategori)'),
      supabase
        .from('jlke_penduduk')
        .select('dusun, jlke_dusun!dusun(nama)', { count: 'exact' })
        .eq('is_warga', 1)
        .eq('pnydng_cct', 1),
      supabase
        .from('jlke_penduduk')
        .select('dusun, jlke_dusun!dusun(nama)', { count: 'exact' })
        .eq('is_warga', 1)
        .eq('is_miskin', 1)
    ]);

    if (rpcError) throw new Error(rpcError.message);
    if (suratError) throw new Error(suratError.message);
    if (asetError) throw new Error(asetError.message);

    // Hitung breakdown Disabilitas per dusun
    const disabilitasByDusun: Record<string, number> = {};
    if (!disabilitasError && disabilitasRows) {
      disabilitasRows.forEach((row: any) => {
        const dName = row.jlke_dusun?.nama || 'Belum Ditentukan';
        disabilitasByDusun[dName] = (disabilitasByDusun[dName] || 0) + 1;
      });
    }

    // Hitung breakdown Miskin per dusun (aman jika kolom is_miskin belum ada di DB)
    const miskinByDusun: Record<string, number> = {};
    let miskinCount = 0;
    if (!miskinResult.error && miskinResult.data) {
      miskinCount = miskinResult.count ?? miskinResult.data.length;
      miskinResult.data.forEach((row: any) => {
        const dName = row.jlke_dusun?.nama || 'Belum Ditentukan';
        miskinByDusun[dName] = (miskinByDusun[dName] || 0) + 1;
      });
    }

    // Fetch seluruh baris warga (dalam batch 1000 paralel) untuk kalkulasi akurat Umur, Status Kawin, dan Pendidikan
    const totalWargaExact = rpcData?.totalWarga || 0;
    const pageSize = 1000;
    const totalPages = Math.max(1, Math.ceil(totalWargaExact / pageSize));
    const demoPages = await Promise.all(
      Array.from({ length: totalPages }, (_, i) =>
        supabase
          .from('jlke_penduduk')
          .select('tgl_lhr, status, pddk_akhir')
          .eq('is_warga', 1)
          .range(i * pageSize, (i + 1) * pageSize - 1)
      )
    );
    const wargaDemoRows: Array<{ tgl_lhr: string | null; status: number | null; pddk_akhir: number | null }> = [];
    demoPages.forEach((res) => {
      if (!res.error && res.data) {
        wargaDemoRows.push(...res.data);
      }
    });

    return {
      rpcData,
      suratDiprosesCount,
      asetData,
      disabilitasCount: disabilitasError ? (rpcData?.totalDisabilitas || 0) : (disabilitasCount ?? 0),
      disabilitasByDusun,
      miskinCount,
      miskinByDusun,
      wargaDemoRows
    };
  }
}
