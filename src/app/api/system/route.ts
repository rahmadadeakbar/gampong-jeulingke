import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

// Helper to verify operator role
async function verifyOperator(userId: string) {
  const { data, error } = await supabaseAdmin
    .from('jlke_profiles')
    .select('role')
    .eq('user_id', userId)
    .single();

  if (error || !data) return false;
  return ['administrator', 'operator'].includes(data.role);
}

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from('jlke_system')
      .select('*')
      .order('slug', { ascending: true });

    if (error) throw error;

    // Convert array of objects to key-value map for easier frontend consumption
    const systemData: Record<string, any> = {};
    data.forEach(item => {
      systemData[item.slug] = {
        title: item.title,
        value: item.value
      };
    });

    return NextResponse.json({ data: systemData, raw: data });
  } catch (error: any) {
    console.error('API System GET Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { userId, updates } = body;

    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const isOp = await verifyOperator(userId);
    if (!isOp) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    if (!Array.isArray(updates)) {
      return NextResponse.json({ error: 'Updates must be an array' }, { status: 400 });
    }

    // Upsert items one by one or in bulk
    const upsertData = updates.map((item: any) => ({
      slug: item.slug,
      title: item.title,
      value: item.value,
      updated_by: userId,
      updated_at: new Date().toISOString()
    }));

    const { data, error } = await supabaseAdmin
      .from('jlke_system')
      .upsert(upsertData, { onConflict: 'slug' })
      .select();

    if (error) throw error;

    return NextResponse.json({ data, message: 'Berhasil menyimpan pengaturan' });
  } catch (error: any) {
    console.error('API System PUT Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
