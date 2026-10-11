-- Hapus semua policy UPDATE yang ada pada tabel jlke_data_surat
DO $$
DECLARE
    pol record;
BEGIN
    FOR pol IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE schemaname = 'public' 
          AND tablename = 'jlke_data_surat' 
          AND cmd = 'UPDATE'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.jlke_data_surat', pol.policyname);
    END LOOP;
END
$$;

-- Buat policy baru untuk UPDATE hanya bagi user yang authenticated (login)
CREATE POLICY "Allow authenticated update jlke_data_surat"
ON public.jlke_data_surat
FOR UPDATE TO authenticated
USING (true)
WITH CHECK (true);
