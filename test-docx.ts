import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function main() {
  const { data, error } = await supabase.from('jlke_master_surat').select('template').eq('id', 4).single();
  if (error) {
    console.error(error);
    return;
  }
  
  const templateUrl = data.template;
  console.log('Template URL:', templateUrl);
  
  const response = await fetch('http://localhost:3000/api/generate-docx', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      templateUrl,
      data: {
        nik: '1234567890123456',
        nama: 'Test User'
      }
    })
  });
  
  const result = await response.json();
  console.log('API Response:', result);
}
main();
