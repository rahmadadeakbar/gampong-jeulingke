import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
async function run() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/jlke_penduduk?select=*';
  const res = await fetch(url, { headers: { 'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY, 'Authorization': 'Bearer ' + process.env.SUPABASE_SERVICE_ROLE_KEY, 'Prefer': 'count=exact' }, method: 'HEAD' });
  console.log("Count from headers:", res.headers.get('content-range'));
}
run();
