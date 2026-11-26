import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
async function run() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/rpc/get_statistik_penduduk';
  const res = await fetch(url, { headers: { 'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY, 'Authorization': 'Bearer ' + process.env.SUPABASE_SERVICE_ROLE_KEY }, method: 'POST' });
  const data = await res.json();
  console.log(data);
}
run();
