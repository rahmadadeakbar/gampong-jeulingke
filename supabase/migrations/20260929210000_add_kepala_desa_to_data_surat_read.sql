DROP POLICY IF EXISTS "Users can read own data surat or operator" ON public.jlke_data_surat;

CREATE POLICY "Users can read own data surat or operator" ON public.jlke_data_surat FOR
SELECT
  TO public USING (
    -- 1. Role login adalah operator/admin/administrator/kepala-desa
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'admin', 'operator', 'kepala-desa')
    )
    OR -- 2. NIK pada data surat sama dengan NIK penduduk yang sedang login
    nik = (
      SELECT
        p.nik
      FROM
        public.jlke_penduduk p
        JOIN public.jlke_profiles prof ON prof.penduduk_id = p.id
      WHERE
        prof.user_id = auth.uid ()
      LIMIT
        1
    )
    OR -- 3. Data surat memiliki dusun dimana Kadus-nya adalah pengguna yang sedang login
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles prof
        JOIN public.jlke_dusun d ON d.kadus = prof.penduduk_id
      WHERE
        prof.user_id = auth.uid ()
        AND d.id = public.jlke_data_surat.dusun
    )
  );
