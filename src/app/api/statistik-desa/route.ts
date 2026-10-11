import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function GET() {
  try {
    // 1. Warga by Gender
    const { data: genderData, error: genderError } = await supabaseAdmin
      .from('jlke_penduduk')
      .select('gender')
      .eq('is_warga', 1);

    if (genderError) throw genderError;

    let laki = 0;
    let perempuan = 0;
    let totalWarga = 0;
    const uniqueKK = new Set<string>();

    genderData.forEach(item => {
      totalWarga++;
      if (item.gender == 1) laki++;
      if (item.gender == 2) perempuan++;
    });

    const wargaByGender = [
      { name: 'Laki-laki', value: laki },
      { name: 'Perempuan', value: perempuan }
    ];

    // 2. Warga by Dusun + count KK
    const { data: dusunPenduduk, error: dusunError } = await supabaseAdmin
      .from('jlke_penduduk')
      .select('dusun, kk, jlke_dusun!dusun(nama)')
      .eq('is_warga', 1);

    if (dusunError) throw dusunError;

    const dusunMap: Record<string, number> = {};
    dusunPenduduk.forEach(item => {
      // @ts-ignore
      const dName = item.jlke_dusun?.nama || 'Belum Ditentukan';
      dusunMap[dName] = (dusunMap[dName] || 0) + 1;
      if (item.kk) uniqueKK.add(item.kk);
    });

    const wargaByDusun = Object.keys(dusunMap).map(k => ({
      name: k,
      value: dusunMap[k]
    }));

    // 3. Surat by Level
    const { data: suratData, error: suratError } = await supabaseAdmin
      .from('jlke_data_surat')
      .select('level');

    if (suratError) throw suratError;

    const levelMap: Record<number, number> = {};
    let suratDiproses = 0;
    suratData.forEach(item => {
      levelMap[item.level] = (levelMap[item.level] || 0) + 1;
      if ([0, 1, 2, 4, 5].includes(item.level)) suratDiproses++;
    });

    const getStatusText = (level: number) => {
      switch (level) {
        case 0: return 'Draft';
        case 1: return 'Verifikasi Kadus';
        case 2: return 'Diproses';
        case 3: return 'Dibatalkan';
        case 4: return 'Disetujui Kades';
        case 5: return 'Dicetak/Final';
        case 6: return 'Diambil/Selesai';
        default: return 'Lainnya';
      }
    };

    const suratByLevel = Object.keys(levelMap).map(k => ({
      name: getStatusText(Number(k)),
      value: levelMap[Number(k)]
    }));

    // 4. Hitung warga pindah (is_warga = 0)
    const { count: wargaPindahCount } = await supabaseAdmin
      .from('jlke_penduduk')
      .select('id', { count: 'exact', head: true })
      .eq('is_warga', 0);

    return NextResponse.json({
      wargaByGender,
      wargaByDusun,
      totalWarga,
      totalKK: uniqueKK.size,
      suratDiproses,
      suratByLevel,
      wargaPindah: wargaPindahCount || 0,
    });

  } catch (error: any) {
    console.error('API Statistik Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
