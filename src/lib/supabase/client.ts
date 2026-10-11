import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    '[Supabase Client] Variabel lingkungan Supabase belum dikonfigurasi.\n' +
    'Pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY diatur ' +
    'di .env.local (lokal) dan di Environment Variables Vercel (produksi).'
  );
}

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
