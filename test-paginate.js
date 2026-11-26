import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false }, global: { fetch: fetch }});

async function run() {
  let allData = [];
  let from = 0;
  const step = 1000;
  while(true) {
    const { data, error } = await supabase.from('jlke_penduduk').select('*, jlke_dusun!jlke_penduduk_dusun_fkey(nama)').range(from, from + step - 1);
    if (error) { console.log(error); break; }
    if (!data || data.length === 0) break;
    allData = allData.concat(data);
    if (data.length < step) break;
    from += step;
  }
  console.log("Total Fetched:", allData.length);
}
run();
