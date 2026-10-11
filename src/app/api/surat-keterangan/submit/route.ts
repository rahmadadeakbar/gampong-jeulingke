import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { nik, masterId, userId, fieldData, fullData, fileData, dusun, header, keterangan } = body;

    if (!nik || !masterId) {
      return NextResponse.json({ error: 'NIK dan ID Surat (master) wajib diisi' }, { status: 400 });
    }

    // Prefix file keys
    const prefixedFileData: Record<string, any> = {};
    if (fileData) {
      Object.keys(fileData).forEach(k => {
        prefixedFileData[`file_${k}`] = fileData[k];
      });
    }

    // Gabungkan seluruh data input
    const mergedField = {
      ...(fieldData || {}),
      ...(fullData || {}),
      ...prefixedFileData,
      header: header || '',
      keterangan: keterangan || ''
    };

    // Insert ke jlke_data_surat
    const { data, error } = await supabaseAdmin
      .from('jlke_data_surat')
      .insert({
        nik: nik,
        master_id: masterId,
        created: userId || null, // UUID dari jlke_profiles.user_id jika login
        dusun: dusun || null,
        field: mergedField,
        level: 0 // Status awal (draft/proses)
      })
      .select()
      .single();

    if (error) {
      console.error('Error insert data surat:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error('Unexpected error in /api/surat-keterangan/submit:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
