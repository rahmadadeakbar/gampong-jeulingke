import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized, missing userId' }, { status: 401 });
    }

    // Get user profile
    const { data: profile } = await supabaseAdmin
      .from('jlke_profiles')
      .select('role, penduduk_id')
      .eq('user_id', userId)
      .single();

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    // Get NIK if warga
    let nik = null;
    if (profile.penduduk_id) {
      const { data: penduduk } = await supabaseAdmin
        .from('jlke_penduduk')
        .select('nik')
        .eq('id', profile.penduduk_id)
        .single();
      nik = penduduk?.nik;
    }

    let query = supabaseAdmin
      .from('jlke_data_surat')
      .select(`
        *,
        master:jlke_master_surat(title, template)
      `)
      .order('created_at', { ascending: false });

    // Filter by role (Mirroring RLS Policy)
    let isKadus = false;
    let kadusDusunIds: string[] = [];

    if (['operator', 'admin', 'administrator'].includes(profile.role)) {
      // Can see all
    } else {
      // Check if user is Kadus of any dusun
      if (profile.penduduk_id) {
        const { data: dusunList } = await supabaseAdmin
          .from('jlke_dusun')
          .select('id')
          .eq('kadus', profile.penduduk_id);
        
        if (dusunList && dusunList.length > 0) {
          isKadus = true;
          kadusDusunIds = dusunList.map(d => d.id);
        }
      }

      if (isKadus && nik) {
        // Can see own NIK OR data from their dusun
        query = query.or(`nik.eq.${nik},dusun.in.(${kadusDusunIds.join(',')})`);
      } else if (nik) {
        // Only own NIK
        query = query.eq('nik', nik);
      } else {
        // No NIK and Not Kadus -> return empty
        return NextResponse.json({ data: [] });
      }
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json({ data, profile: { role: profile.role, nik, isKadus, kadusDusunIds } });
  } catch (error: any) {
    console.error('API GET Status Data Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, level, action, userId, komentar } = body;

    if (!userId) return NextResponse.json({ error: 'Unauthorized, missing userId' }, { status: 401 });
    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

    const { data: profile } = await supabaseAdmin
      .from('jlke_profiles')
      .select('role, penduduk_id')
      .eq('user_id', userId)
      .single();

    if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

    // Get current data to check NIK and dusun if needed
    const { data: currentData } = await supabaseAdmin
      .from('jlke_data_surat')
      .select('nik, level, dusun')
      .eq('id', id)
      .single();

    if (!currentData) return NextResponse.json({ error: 'Data not found' }, { status: 404 });

    let newLevel = currentData.level;
    const role = profile.role;

    // Check if user is Kadus of the document's dusun
    let isKadusOfThisDusun = false;
    if (profile.penduduk_id && currentData.dusun) {
      const { data: dusunData } = await supabaseAdmin
        .from('jlke_dusun')
        .select('id')
        .eq('id', currentData.dusun)
        .eq('kadus', profile.penduduk_id)
        .maybeSingle();
      if (dusunData) isKadusOfThisDusun = true;
    }

    if (action === 'verifikasi_kadus') {
      if (['operator', 'admin', 'administrator'].includes(role) || isKadusOfThisDusun) {
        if (currentData.level === 0) newLevel = 1;
        else return NextResponse.json({ error: 'Invalid state for verifikasi' }, { status: 400 });
      } else {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    } else if (action === 'proses') {
      if (['operator', 'admin', 'administrator'].includes(role) && currentData.level === 1) newLevel = 2;
      else return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    } else if (action === 'batal') {
      if ((role === 'operator' || role === 'administrator' || role === 'warga' || role === 'penduduk') && currentData.level !== 6) newLevel = 3;
      else return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    } else if (action === 'setujui') {
      if (role === 'kepala-desa' && currentData.level === 2) newLevel = 4;
      else return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    } else if (action === 'selesai') {
      if (role === 'operator' && currentData.level === 5) newLevel = 6;
      else return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    } else if (action === 'komentar') {
      if (role !== 'operator' && role !== 'administrator') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    } else if (level !== undefined && (role === 'operator' || role === 'administrator')) {
      // Manual override by operator or administrator
      newLevel = level;
    } else {
      return NextResponse.json({ error: 'Invalid action or permission' }, { status: 400 });
    }

    const updatePayload: any = { level: newLevel };
    if (action === 'komentar') {
      updatePayload.komentar = komentar;
    }

    const { data, error } = await supabaseAdmin
      .from('jlke_data_surat')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error: any) {
    console.error('API PATCH Status Data Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
