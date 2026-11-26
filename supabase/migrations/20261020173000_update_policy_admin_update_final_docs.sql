-- Migration: Update Storage Policy for jlke_data_surat (Admin Update Access for final docs)
-- Timestamp: 20261020173000
-- Deskripsi: Menyamakan role pada policy 'Admin Update Access for final docs' dengan policy 'Admin Insert Access for final docs'
-- agar role 'kepala-desa', 'sekretaris-desa', dan 'kaur-keuangan' memiliki izin UPDATE pada bucket jlke_data_surat.

DROP POLICY IF EXISTS "Admin Update Access for final docs" ON storage.objects;

CREATE POLICY "Admin Update Access for final docs" ON storage.objects
FOR UPDATE
  TO authenticated USING (
    bucket_id = 'jlke_data_surat'
    AND EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN (
          'administrator',
          'operator',
          'kepala-desa',
          'sekretaris-desa',
          'kaur-keuangan',
          'petugas-layanan'
        )
    )
  );
