import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Fetch Penduduk Data via RPC (Ultra Fast Aggregation)
    const { data: rpcData, error: rpcError } = await supabaseAdmin.rpc('get_statistik_penduduk');
    if (rpcError) throw rpcError;

    // 2. Fetch Surat Data (Level = 2 diproses)
    const { count: suratDiprosesCount } = await supabaseAdmin
      .from('jlke_data_surat')
      .select('id', { count: 'exact', head: true })
      .eq('level', 2);

    // 3. Fetch Aset Data
    const { data: asetData, error: asetError } = await supabaseAdmin
      .from('jlke_assets')
      .select('is_active, quality, jlke_assets_categories(kategori)');

    if (asetError) console.error("Error fetching assets", asetError);

    // Data dari RPC
    const {
      totalPenduduk,
      totalWarga,
      totalWargaPindah,
      totalLaki,
      totalPerempuan,
      totalDisabilitas,
      totalKK,
      byDusun,
      byAgama,
      byUmur,
      byStatusKawin,
      byPendidikan,
      byPekerjaan
    } = rpcData || {};

    const asetStats = {
      'Sangat Baik': 0, // 90-100
      'Baik': 0,        // 70-89
      'Rusak Ringan': 0, // 50-69
      'Rusak Berat': 0  // <50
    };

    let totalAset = 0;
    let asetAktif = 0;
    let asetBaik = 0;
    const asetByKategori: Record<string, number> = {};

    asetData?.forEach((aset: any) => {
      totalAset++;
      if (aset.is_active) asetAktif++;
      if (aset.quality >= 90) asetBaik++;

      const cat = aset.jlke_assets_categories?.kategori || 'Lainnya';
      asetByKategori[cat] = (asetByKategori[cat] || 0) + 1;

      if (aset.is_active) {
        const q = aset.quality || 0;
        if (q >= 90) asetStats['Sangat Baik']++;
        else if (q >= 70) asetStats['Baik']++;
        else if (q >= 50) asetStats['Rusak Ringan']++;
        else asetStats['Rusak Berat']++;
      }
    });

    return NextResponse.json({
      totalWarga,
      totalPenduduk,
      totalWargaPindah,
      totalKK,
      totalLaki,
      totalPerempuan,
      totalDisabilitas,
      totalSuratDiproses: suratDiprosesCount || 0,
      byDusun,
      byAgama,
      byUmur,
      byStatusKawin,
      byPendidikan,
      byPekerjaan,
      asetStats,
      asetSummary: {
        total: totalAset,
        aktif: asetAktif,
        kondisiBaik: asetBaik,
        byKategori: asetByKategori
      }
    });

  } catch (error: any) {
    console.error('API Statistik Frontpage Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
