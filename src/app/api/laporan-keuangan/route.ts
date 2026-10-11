import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

// Helper to verify operator/admin role
async function verifyOperator(userId: string) {
  const { data: profile } = await supabaseAdmin
    .from('jlke_profiles')
    .select('role')
    .eq('user_id', userId)
    .single();

  if (!profile || !['operator', 'admin', 'administrator'].includes(profile.role)) {
    return false;
  }
  return true;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = searchParams.get('limit');
    
    let query = supabaseAdmin
      .from('jlke_laporan_keuangan')
      .select('*')
      .order('created_at', { ascending: false });

    if (limit) {
      query = query.limit(parseInt(limit));
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error: any) {
    console.error('API Laporan Keuangan GET Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, title, file, seri, description } = body;

    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const isOp = await verifyOperator(userId);
    if (!isOp) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { data, error } = await supabaseAdmin
      .from('jlke_laporan_keuangan')
      .insert([{ title, file, seri, description }])
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error: any) {
    console.error('API Laporan Keuangan POST Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, userId, title, file, seri, description } = body;

    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!id) return NextResponse.json({ error: 'Missing ID' }, { status: 400 });
    
    const isOp = await verifyOperator(userId);
    if (!isOp) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const payload: any = { title, seri, description };
    if (file) {
      payload.file = file;
    }

    const { data, error } = await supabaseAdmin
      .from('jlke_laporan_keuangan')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error: any) {
    console.error('API Laporan Keuangan PUT Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const userId = searchParams.get('userId');

    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!id) return NextResponse.json({ error: 'Missing ID' }, { status: 400 });

    const isOp = await verifyOperator(userId);
    if (!isOp) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    // Hapus dari database
    const { error } = await supabaseAdmin
      .from('jlke_laporan_keuangan')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('API Laporan Keuangan DELETE Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
