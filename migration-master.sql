-- Supabase Schema Initialization for Gampong Digital
-- Table Prefix: jlke_
-- npx supabase migration new [nama_migrasi]
-- npx supabase migration up
-- npx supabase db push
-- npx supabase migration repair 20260907060928 --status applied

-- Penambahan status publikasi pada tabel jlke_agenda
ALTER TABLE public.jlke_agenda ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true;
ALTER TABLE public.jlke_agenda ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'published';
