import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const id = formData.get('id') as string;
    const file = formData.get('file') as File;
    const userId = formData.get('userId') as string;

    if (!userId) return NextResponse.json({ error: 'Unauthorized, missing userId' }, { status: 401 });

    const { data: profile } = await supabaseAdmin
      .from('jlke_profiles')
      .select('role')
      .eq('user_id', userId)
      .single();

    if (!profile || !['operator', 'administrator'].includes(profile.role)) {
      return NextResponse.json({ error: 'Forbidden. Only operator/administrator can upload final document.' }, { status: 403 });
    }

    if (!id || !file) {
      return NextResponse.json({ error: 'ID and File are required' }, { status: 400 });
    }

    // Get current data to get NIK
    const { data: currentData } = await supabaseAdmin
      .from('jlke_data_surat')
      .select('nik, level')
      .eq('id', id)
      .single();

    if (!currentData) return NextResponse.json({ error: 'Data not found' }, { status: 404 });
    
    // Validate level
    if (currentData.level !== 4) {
      return NextResponse.json({ error: 'Data is not ready for finalization (must be level 4 / Disetujui)' }, { status: 400 });
    }

    // Generate path [nik]/[ymdhis].[ext]
    const ext = file.name.split('.').pop();
    const ymdhis = new Date().toISOString().replace(/[:.T-]/g, '').slice(0, 14);
    const fileName = `${currentData.nik}/${ymdhis}.${ext}`;
    
    // Upload to bucket using array buffer
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await supabaseAdmin.storage
      .from('jlke_data_surat')
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) throw uploadError;

    // Update level to 5 (Dicetak/Final) and save filename
    const { data, error } = await supabaseAdmin
      .from('jlke_data_surat')
      .update({ level: 5, final: fileName })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('API POST Upload Final Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
