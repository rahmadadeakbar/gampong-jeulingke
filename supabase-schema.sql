-- dioptimalkan di tanggal 29-09-2026
-- Supabase Schema Initialization for Gampong Digital
-- Table Prefix: jlke_
-- ============================================================
-- 0. Cleanup existing objects (Reset)
-- ============================================================
DO $$
DECLARE r RECORD;
BEGIN -- Cek & Drop seluruh Storage Policies yang dibuat script ini (agar idempotent)
FOR r IN (
  SELECT policyname
  FROM pg_policies
  WHERE schemaname = 'storage'
    AND tablename = 'objects'
    AND policyname IN (
      'Public Access Profile Photos',
      'Admin Upload Profile Photos',
      'Admin Update Profile Photos',
      'Admin Delete Profile Photos',
      'Public Template Access',
      'Operator Template Insert',
      'Operator Template Update',
      'Operator Template Delete',
      'Public Access for final docs',
      'Admin Insert Access for final docs',
      'Admin Update Access for final docs',
      'Admin Delete Access for final docs',
      'Public Read Access for Laporan Keuangan',
      'Operator Insert Access for Laporan Keuangan',
      'Operator Delete Access for Laporan Keuangan',
      'Public Access for System Data',
      'Operator Insert Access for System Data',
      'Operator Update Access for System Data',
      'Operator Delete Access for System Data',
      'Public Access for Layanan Data',
      'Operator Insert Access for Layanan Data',
      'Operator Update Access for Layanan Data',
      'Operator Delete Access for Layanan Data',
      'Public Access for Berita Data',
      'Operator Insert Access for Berita Data',
      'Operator Update Access for Berita Data',
      'Operator Delete Access for Berita Data',
      'Public Access for Galeri Data',
      'Operator Insert Access for Galeri Data',
      'Operator Update Access for Galeri Data',
      'Operator Delete Access for Galeri Data',
      'Public Preview Access',
      'Authenticated Upload Preview',
      'Authenticated Update Preview',
      'Authenticated Delete Preview',
      'Public Access for Detail Data',
      'Operator Insert Access for Detail Data',
      'Operator Update Access for Detail Data',
      'Operator Delete Access for Detail Data',
      'Public Access for Pejabat Data',
      'Operator Insert Access for Pejabat Data',
      'Operator Update Access for Pejabat Data',
      'Operator Delete Access for Pejabat Data',
      'Public Access for Agenda Data',
      'Operator Insert Access for Agenda Data',
      'Operator Update Access for Agenda Data',
      'Operator Delete Access for Agenda Data'
    )
) LOOP EXECUTE format(
  'DROP POLICY IF EXISTS %I ON storage.objects',
  r.policyname
);
END LOOP;
-- Cek & Drop Functions
IF EXISTS (
  SELECT 1
  FROM pg_proc
  WHERE proname = 'jlke_get_tables_metadata'
) THEN DROP FUNCTION public.jlke_get_tables_metadata() CASCADE;
END IF;
IF EXISTS (
  SELECT 1
  FROM pg_proc
  WHERE proname = 'jlke_get_buckets_metadata'
) THEN DROP FUNCTION public.jlke_get_buckets_metadata() CASCADE;
END IF;
-- Dynamic Cleanup (Reset): drop all tables in public schema starting with 'jlke_'
FOR r IN (
  SELECT tablename
  FROM pg_tables
  WHERE schemaname = 'public'
    AND tablename LIKE 'jlke_%'
) LOOP EXECUTE 'DROP TABLE IF EXISTS public.' || quote_ident(r.tablename) || ' CASCADE';
END LOOP;
END $$;

-- Hapus Trigger di auth.users (jika ada)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Hapus Storage (Gunakan query ini secara manual jika diperlukan)
-- DELETE FROM storage.objects WHERE bucket_id = 'jlke_profile_photos';
-- DELETE FROM storage.buckets WHERE id = 'jlke_profile_photos';
-- ============================================================
-- Helper Function: Get Tables Metadata (Used for /tables endpoint)
CREATE OR REPLACE FUNCTION jlke_get_tables_metadata () RETURNS json LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE rec record;
result_array jsonb := '[]'::jsonb;
current_count bigint;
BEGIN FOR rec IN (
  SELECT t.table_name,
    t.table_schema as schema_name,
    c.relrowsecurity as rls_enabled,
    c.oid as relid
  FROM information_schema.tables t
    JOIN pg_class c ON c.relname = t.table_name
    JOIN pg_namespace n ON n.oid = c.relnamespace
    AND n.nspname = t.table_schema
  WHERE (
      t.table_schema = 'public'
      AND t.table_name LIKE 'jlke_%'
    )
    OR (
      t.table_schema = 'auth'
      AND t.table_name = 'users'
    )
) LOOP EXECUTE format(
  'SELECT count(*) FROM %I.%I',
  rec.schema_name,
  rec.table_name
) INTO current_count;
result_array := result_array || jsonb_build_object(
  'table_name',
  rec.table_name,
  'schema_name',
  rec.schema_name,
  'row_count',
  current_count,
  'rls_enabled',
  rec.rls_enabled,
  'policies',
  COALESCE(
    (
      SELECT json_agg(
          json_build_object(
            'policy_name',
            p.polname,
            'cmd',
            CASE
              p.polcmd
              WHEN 'r' THEN 'SELECT'
              WHEN 'a' THEN 'INSERT'
              WHEN 'w' THEN 'UPDATE'
              WHEN 'd' THEN 'DELETE'
              WHEN '*' THEN 'ALL'
              ELSE p.polcmd::text
            END,
            'roles',
            (
              SELECT COALESCE(json_agg(r.rolname), '["public"]'::json)
              FROM unnest(p.polroles) AS role_oid
                LEFT JOIN pg_roles r ON r.oid = role_oid
              WHERE role_oid != 0
            ),
            'qual',
            pg_get_expr(p.polqual, p.polrelid),
            'with_check',
            pg_get_expr(p.polwithcheck, p.polrelid)
          )
        )
      FROM pg_policy p
      WHERE p.polrelid = rec.relid
    ),
    '[]'::json
  ),
  'columns',
  COALESCE(
    (
      SELECT json_agg(
        json_build_object(
          'column_name', column_name,
          'data_type', data_type
        )
      )
      FROM information_schema.columns
      WHERE table_schema = rec.schema_name
        AND table_name = rec.table_name
    ),
    '[]'::json
  ),
  'relations',
  COALESCE(
    (
      SELECT json_agg(
          json_build_object(
            'column',
            kcu.column_name,
            'foreign_table',
            ccu.table_name,
            'foreign_column',
            ccu.column_name
          )
        )
      FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_name = rec.table_name
        AND tc.table_schema = rec.schema_name
    ),
    '[]'::json
  )
);
END LOOP;
RETURN result_array::json;
END;
$$;

-- Database schema for Profiles, Penduduk, and Staff
CREATE TABLE IF NOT EXISTS public.jlke_master_surat (
  id SERIAL PRIMARY KEY,
  kode TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  header TEXT,
  keterangan TEXT,
  field JSONB,
  "full" JSONB,
  file JSONB,
  filter JSONB,
  set_gender INT,
  is_warga BOOLEAN,
  is_miskin BOOLEAN,
  flag_aktif BOOLEAN DEFAULT true,
  template TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Buat jlke_dusun terlebih dahulu (tanpa FK ke penduduk) untuk menghindari
-- circular reference saat pembuatan jlke_penduduk
CREATE TABLE IF NOT EXISTS public.jlke_dusun (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.jlke_penduduk (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nik TEXT UNIQUE NOT NULL,
  nama TEXT NOT NULL,
  kk TEXT,
  alamat TEXT,
  gender INT,
  is_warga INT DEFAULT 1,
  tmpt_lhr TEXT,
  tgl_lhr TEXT,
  status INT,
  akta_kwn INT,
  no_akta_kwn TEXT,
  gdr TEXT,
  klain_fsk INT,
  pnydng_cct INT,
  shdk TEXT,
  akta_lhr INT,
  agama INT,
  pddk_akhir INT,
  pekerjaan TEXT,
  nama_ibu TEXT,
  nama_ayah TEXT,
  nama_kep_kel TEXT,
  dusun UUID REFERENCES public.jlke_dusun (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.jlke_dusun ENABLE ROW LEVEL SECURITY;

-- Tambahkan kolom kadus + FK ke jlke_penduduk setelah kedua tabel ada
ALTER TABLE public.jlke_dusun
ADD COLUMN IF NOT EXISTS kadus UUID;

ALTER TABLE public.jlke_dusun
ADD CONSTRAINT jlke_dusun_kadus_fkey FOREIGN KEY (kadus) REFERENCES public.jlke_penduduk (id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.jlke_staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nip TEXT UNIQUE,
  nama TEXT NOT NULL,
  jabatan TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.jlke_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES auth.users (id) ON DELETE CASCADE,
  penduduk_id UUID REFERENCES public.jlke_penduduk (id) ON DELETE SET NULL,
  staff_id UUID REFERENCES public.jlke_staff (id) ON DELETE SET NULL,
  role TEXT NOT NULL DEFAULT 'warga',
  email TEXT,
  photo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS setup (basic)
ALTER TABLE public.jlke_master_surat ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.jlke_penduduk ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.jlke_staff ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.jlke_profiles ENABLE ROW LEVEL SECURITY;

-- Dusun Policies (Setelah jlke_profiles ada, karena subquery mengacu ke tabel tsb)
ALTER TABLE public.jlke_dusun ENABLE ROW LEVEL SECURITY;

CREATE POLICY jlke_dusun_read_policy ON public.jlke_dusun FOR
SELECT
  TO authenticated USING (true);

CREATE POLICY jlke_dusun_insert_policy ON public.jlke_dusun FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator')
    )
  );

CREATE POLICY jlke_dusun_update_policy ON public.jlke_dusun
FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator')
    )
  );

CREATE POLICY jlke_dusun_delete_policy ON public.jlke_dusun FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role IN ('administrator', 'operator')
  )
);

-- Profiles Policies & Roles Helper
CREATE OR REPLACE FUNCTION public.check_is_operator(requesting_user_id uuid)
RETURNS boolean AS $$
DECLARE
  has_access boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.jlke_profiles
    WHERE user_id = requesting_user_id AND role IN ('admin', 'administrator', 'operator')
  ) INTO has_access;
  RETURN has_access;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE POLICY jlke_profiles_select_policy ON public.jlke_profiles
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() OR public.check_is_operator(auth.uid())
  );

CREATE POLICY jlke_profiles_update_policy ON public.jlke_profiles
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid() OR public.check_is_operator(auth.uid())
  )
  WITH CHECK (
    user_id = auth.uid() OR public.check_is_operator(auth.uid())
  );

CREATE POLICY jlke_profiles_delete_policy ON public.jlke_profiles
  FOR DELETE TO authenticated
  USING (
    public.check_is_operator(auth.uid())
  );

-- Penduduk Policies
CREATE POLICY jlke_penduduk_read_policy ON public.jlke_penduduk FOR
SELECT
  TO authenticated USING (true);

CREATE POLICY jlke_penduduk_insert_policy ON public.jlke_penduduk FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator')
    )
  );

CREATE POLICY jlke_penduduk_update_policy ON public.jlke_penduduk
FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator')
    )
  );

CREATE POLICY jlke_penduduk_delete_policy ON public.jlke_penduduk FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role IN ('administrator', 'operator')
  )
);

-- Master Surat Policies
CREATE POLICY jlke_master_surat_read_policy ON public.jlke_master_surat FOR
SELECT
  TO authenticated USING (true);

CREATE POLICY jlke_master_surat_insert_policy ON public.jlke_master_surat FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator', 'petugas-layanan')
    )
  );

CREATE POLICY jlke_master_surat_update_policy ON public.jlke_master_surat
FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator', 'petugas-layanan')
    )
  );

CREATE POLICY jlke_master_surat_delete_policy ON public.jlke_master_surat FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role IN ('administrator', 'operator', 'petugas-layanan')
  )
);

-- ==========================================
-- STORAGE BUCKET: jlke_surat_templates
-- ==========================================
INSERT INTO
  storage.buckets (id, name, public)
VALUES
  (
    'jlke_surat_templates',
    'jlke_surat_templates',
    true
  )
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Template Access" ON storage.objects FOR
SELECT
  TO public USING (bucket_id = 'jlke_surat_templates');

CREATE POLICY "Operator Template Insert" ON storage.objects FOR INSERT TO authenticated
WITH
  CHECK (
    bucket_id = 'jlke_surat_templates'
    AND EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator', 'petugas-layanan')
    )
  );

CREATE POLICY "Operator Template Update" ON storage.objects
FOR UPDATE
  TO authenticated USING (
    bucket_id = 'jlke_surat_templates'
    AND EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator', 'petugas-layanan')
    )
  );

CREATE POLICY "Operator Template Delete" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'jlke_surat_templates'
  AND EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role IN ('administrator', 'operator', 'petugas-layanan')
  )
);

-- Staff Policies
CREATE POLICY jlke_staff_read_policy ON public.jlke_staff FOR
SELECT
  TO authenticated USING (true);

-- Setup Storage for Profile Photos
INSERT INTO
  storage.buckets (id, name, public)
VALUES
  (
    'jlke_profile_photos',
    'jlke_profile_photos',
    true
  )
ON CONFLICT DO NOTHING;

INSERT INTO
  storage.buckets (id, name, public)
VALUES
  ('jlke_data_surat', 'jlke_data_surat', true)
ON CONFLICT DO NOTHING;

-- Storage Policies for jlke_profile_photos
CREATE POLICY "Public Access Profile Photos" ON storage.objects FOR
SELECT
  TO public USING (bucket_id = 'jlke_profile_photos');

CREATE POLICY "Admin Upload Profile Photos" ON storage.objects FOR INSERT TO authenticated
WITH
  CHECK (
    bucket_id = 'jlke_profile_photos'
    AND EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator', 'petugas-layanan')
    )
  );

CREATE POLICY "Admin Update Profile Photos" ON storage.objects
FOR UPDATE
  TO authenticated USING (
    bucket_id = 'jlke_profile_photos'
    AND EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator', 'petugas-layanan')
    )
  );

CREATE POLICY "Admin Delete Profile Photos" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'jlke_profile_photos'
  AND EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role IN ('administrator', 'operator', 'petugas-layanan')
  )
);

-- ==========================================
-- BUCKETS METADATA RPC
-- ==========================================
CREATE OR REPLACE FUNCTION jlke_get_buckets_metadata () RETURNS json LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE rec record;
result_array jsonb := '[]'::jsonb;
current_count bigint;
bucket_folders json;
obj_policies json;
BEGIN -- Get object policies once for storage.objects
SELECT COALESCE(
    json_agg(
      json_build_object(
        'policy_name',
        p.polname,
        'cmd',
        CASE
          p.polcmd
          WHEN 'r' THEN 'SELECT'
          WHEN 'a' THEN 'INSERT'
          WHEN 'w' THEN 'UPDATE'
          WHEN 'd' THEN 'DELETE'
          WHEN '*' THEN 'ALL'
          ELSE p.polcmd::text
        END,
        'roles',
        (
          SELECT COALESCE(json_agg(r.rolname), '["public"]'::json)
          FROM unnest(p.polroles) AS role_oid
            LEFT JOIN pg_roles r ON r.oid = role_oid
          WHERE role_oid != 0
        ),
        'qual',
        pg_get_expr(p.polqual, p.polrelid),
        'with_check',
        pg_get_expr(p.polwithcheck, p.polrelid)
      )
    ),
    '[]'::json
  ) INTO obj_policies
FROM pg_policy p
WHERE p.polrelid = 'storage.objects'::regclass;
FOR rec IN (
  SELECT id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
  FROM storage.buckets
  WHERE id LIKE 'jlke_%'
) LOOP -- File count
EXECUTE 'SELECT count(*) FROM storage.objects WHERE bucket_id = $1' INTO current_count USING rec.id;
-- Unique Folders (anything before the first slash)
EXECUTE 'SELECT COALESCE(json_agg(DISTINCT split_part(name, ''/'', 1)), ''[]''::json) FROM storage.objects WHERE bucket_id = $1 AND name LIKE ''%/%''' INTO bucket_folders USING rec.id;
result_array := result_array || jsonb_build_object(
  'bucket_id',
  rec.id,
  'name',
  rec.name,
  'is_public',
  rec.public,
  'file_size_limit',
  rec.file_size_limit,
  'allowed_mime_types',
  rec.allowed_mime_types,
  'file_count',
  current_count,
  'folders',
  bucket_folders,
  'policies',
  obj_policies
);
END LOOP;
RETURN result_array::json;
END;
$$;

-- ==========================================
-- SURAT DATA TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.jlke_data_surat (
  id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  nik TEXT NOT NULL REFERENCES public.jlke_penduduk (nik) ON UPDATE CASCADE ON DELETE CASCADE,
  master_id INT REFERENCES public.jlke_master_surat (id) ON DELETE CASCADE,
  created UUID REFERENCES public.jlke_profiles (user_id) ON DELETE SET NULL,
  dusun UUID REFERENCES public.jlke_dusun (id) ON DELETE SET NULL,
  field JSONB,
  level INT DEFAULT 0,
  final TEXT,
  komentar TEXT,
  nosurat TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.jlke_data_surat ENABLE ROW LEVEL SECURITY;

-- Policies for Data Surat (CRUD)
CREATE POLICY "Users can create own data surat or operator" ON public.jlke_data_surat FOR INSERT TO public
WITH
  CHECK (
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
    OR EXISTS (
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

CREATE POLICY "Users can read own data surat or operator" ON public.jlke_data_surat FOR
SELECT
  TO public USING (
    -- 1. Role login adalah operator/admin/administrator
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

CREATE POLICY "Allow authenticated update jlke_data_surat" ON public.jlke_data_surat
FOR UPDATE
  TO authenticated USING (true)
WITH
  CHECK (true);

CREATE POLICY "Users can delete own data surat or operator" ON public.jlke_data_surat FOR DELETE TO authenticated USING (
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
  OR EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role IN ('administrator', 'operator', 'petugas-layanan')
  )
);

-- Bucket: jlke_data_surat (Upload Dokumen Final)
CREATE POLICY "Public Access for final docs" ON storage.objects FOR
SELECT
  USING (bucket_id = 'jlke_data_surat');

CREATE POLICY "Admin Insert Access for final docs" ON storage.objects FOR INSERT TO authenticated
WITH
  CHECK (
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

CREATE POLICY "Admin Delete Access for final docs" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'jlke_data_surat'
  AND EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role IN ('administrator', 'operator', 'petugas-layanan')
  )
);

-- Laporan Keuangan
CREATE TABLE IF NOT EXISTS public.jlke_laporan_keuangan (
  id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  title TEXT NOT NULL,
  file TEXT NOT NULL,
  seri TEXT,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone ('utc'::text, now()) NOT NULL
);

ALTER TABLE public.jlke_laporan_keuangan ENABLE ROW LEVEL SECURITY;

CREATE POLICY jlke_laporan_keuangan_read_policy ON public.jlke_laporan_keuangan FOR
SELECT
  USING (true);

CREATE POLICY jlke_laporan_keuangan_insert_policy ON public.jlke_laporan_keuangan FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN (
          'administrator',
          'operator',
          'kaur-keuangan',
          'petugas-layanan'
        )
    )
  );

CREATE POLICY jlke_laporan_keuangan_update_policy ON public.jlke_laporan_keuangan
FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN (
          'administrator',
          'operator',
          'kaur-keuangan',
          'petugas-layanan'
        )
    )
  );

CREATE POLICY jlke_laporan_keuangan_delete_policy ON public.jlke_laporan_keuangan FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role IN (
        'administrator',
        'operator',
        'kaur-keuangan',
        'petugas-layanan'
      )
  )
);

-- Setup Storage for Laporan Keuangan
INSERT INTO
  storage.buckets (id, name, public)
VALUES
  (
    'jlke_file_laporan_keuangan',
    'jlke_file_laporan_keuangan',
    true
  )
ON CONFLICT (id) DO NOTHING;

-- RLS untuk Laporan Keuangan Storage
CREATE POLICY "Public Read Access for Laporan Keuangan" ON storage.objects FOR
SELECT
  TO public USING (bucket_id = 'jlke_file_laporan_keuangan');

CREATE POLICY "Operator Insert Access for Laporan Keuangan" ON storage.objects FOR INSERT TO authenticated
WITH
  CHECK (
    bucket_id = 'jlke_file_laporan_keuangan'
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
          'kaur-keuangan',
          'petugas-layanan'
        )
    )
  );

CREATE POLICY "Operator Delete Access for Laporan Keuangan" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'jlke_file_laporan_keuangan'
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
        'kaur-keuangan',
        'petugas-layanan'
      )
  )
);

-- 15. Tabel System (Pengaturan Detail Informasi Gampong)
CREATE TABLE IF NOT EXISTS public.jlke_system (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  value TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users (id) ON DELETE SET NULL
);

ALTER TABLE public.jlke_system ENABLE ROW LEVEL SECURITY;

CREATE POLICY jlke_system_read_policy ON public.jlke_system FOR
SELECT
  USING (true);

CREATE POLICY jlke_system_insert_policy ON public.jlke_system FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator', 'petugas-layanan')
    )
  );

CREATE POLICY jlke_system_update_policy ON public.jlke_system
FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator', 'petugas-layanan')
    )
  );

CREATE POLICY jlke_system_delete_policy ON public.jlke_system FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role IN ('administrator', 'operator', 'petugas-layanan')
  )
);

-- Seed data awal untuk jlke_system
INSERT INTO
  public.jlke_system (slug, title, value)
VALUES
  ('logo', 'Logo Gampong', ''),
  ('title', 'Judul Website', 'Gampong Jeulingke'),
  (
    'subtitle',
    'Sub-judul Website',
    'Portal Informasi dan Layanan Mandiri'
  ),
  (
    'label',
    'Label/Slogan',
    'Menuju Gampong Digital yang Mandiri dan Sejahtera'
  ),
  (
    'email',
    'Email Gampong',
    'kantor@jeulingke.desa.id'
  ),
  ('telp', 'Nomor Telepon', '(0651) 123456'),
  (
    'website',
    'Website Resmi',
    'www.jeulingke.desa.id'
  ),
  (
    'alamat',
    'Alamat Lengkap',
    'Jl. Utama Gampong Jeulingke No. 1, Kec. Syiah Kuala, Kota Banda Aceh'
  ),
  (
    'visi',
    'Visi Gampong',
    'Terwujudnya Gampong Jeulingke yang Islami, Mandiri, Sejahtera, dan Berkeadilan'
  ),
  (
    'misi',
    'Misi Gampong',
    '<ol><li>Meningkatkan pengamalan nilai-nilai syariat Islam dalam kehidupan bermasyarakat.</li><li>Mewujudkan tata kelola pemerintahan gampong yang baik, bersih, dan transparan.</li><li>Meningkatkan kualitas infrastruktur dan layanan dasar bagi seluruh warga.</li></ol>'
  ),
  (
    'deskripsi',
    'Deskripsi Gampong',
    'Gampong Jeulingke adalah salah satu gampong yang terletak di Kecamatan Syiah Kuala, Kota Banda Aceh.'
  )
ON CONFLICT (slug) DO NOTHING;

-- Tambahan: Bucket untuk jlke_data_system (Aset Sistem seperti logo, nopict)
INSERT INTO
  storage.buckets (id, name, public)
VALUES
  ('jlke_data_system', 'jlke_data_system', true)
ON CONFLICT (id) DO NOTHING;

-- Kebijakan RLS untuk Storage jlke_data_system
CREATE POLICY "Public Access for System Data" ON storage.objects FOR
SELECT
  USING (bucket_id = 'jlke_data_system');

CREATE POLICY "Operator Insert Access for System Data" ON storage.objects FOR INSERT TO authenticated
WITH
  CHECK (
    bucket_id = 'jlke_data_system'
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY "Operator Update Access for System Data" ON storage.objects
FOR UPDATE
  TO authenticated USING (
    bucket_id = 'jlke_data_system'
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY "Operator Delete Access for System Data" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'jlke_data_system'
  AND EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role IN ('administrator', 'operator')
  )
);

-- Tambah seed nopict jika belum ada
INSERT INTO
  public.jlke_system (slug, title, value)
VALUES
  ('nopict', 'Gambar Default (No Picture)', '')
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- Tabel: jlke_layanan (Manajemen Layanan Publik Gampong)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.jlke_layanan (
  id SERIAL PRIMARY KEY,
  gambar TEXT,
  title TEXT NOT NULL,
  description TEXT,
  link TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.jlke_layanan ENABLE ROW LEVEL SECURITY;

CREATE POLICY jlke_layanan_read_policy ON public.jlke_layanan FOR
SELECT
  USING (true);

CREATE POLICY jlke_layanan_insert_policy ON public.jlke_layanan FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator', 'petugas-layanan')
    )
  );

CREATE POLICY jlke_layanan_update_policy ON public.jlke_layanan
FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator', 'petugas-layanan')
    )
  );

CREATE POLICY jlke_layanan_delete_policy ON public.jlke_layanan FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role IN ('administrator', 'operator', 'petugas-layanan')
  )
);

-- ============================================================
-- Storage: jlke_data_layanan (Gambar Layanan Publik)
-- ============================================================
INSERT INTO
  storage.buckets (id, name, public)
VALUES
  ('jlke_data_layanan', 'jlke_data_layanan', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Access for Layanan Data" ON storage.objects FOR
SELECT
  USING (bucket_id = 'jlke_data_layanan');

CREATE POLICY "Operator Insert Access for Layanan Data" ON storage.objects FOR INSERT TO authenticated
WITH
  CHECK (
    bucket_id = 'jlke_data_layanan'
    AND EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator', 'petugas-layanan')
    )
  );

CREATE POLICY "Operator Update Access for Layanan Data" ON storage.objects
FOR UPDATE
  TO authenticated USING (
    bucket_id = 'jlke_data_layanan'
    AND EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role IN ('administrator', 'operator', 'petugas-layanan')
    )
  );

CREATE POLICY "Operator Delete Access for Layanan Data" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'jlke_data_layanan'
  AND EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role IN ('administrator', 'operator', 'petugas-layanan')
  )
);

-- ============================================================
-- Tabel: jlke_berita (Manajemen Berita & Pengumuman Gampong)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.jlke_berita (
  id SERIAL PRIMARY KEY,
  gambar TEXT,
  title TEXT NOT NULL,
  description TEXT,
  video_link TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.jlke_berita ENABLE ROW LEVEL SECURITY;

-- Kebijakan Akses Baca (Semua Orang/Publik)
CREATE POLICY jlke_berita_read_policy ON public.jlke_berita FOR
SELECT
  USING (true);

-- Kebijakan Akses Tulis (Hanya Admin & Operator)
CREATE POLICY jlke_berita_insert_policy ON public.jlke_berita FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY jlke_berita_update_policy ON public.jlke_berita
FOR UPDATE
  TO authenticated USING (
    EXISTS (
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY jlke_berita_delete_policy ON public.jlke_berita FOR DELETE TO authenticated USING (
  EXISTS (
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
        'petugas-layanan'
      )
  )
);

-- ============================================================
-- Storage: jlke_data_berita (Gambar Berita/Pengumuman)
-- ============================================================
INSERT INTO
  storage.buckets (id, name, public)
VALUES
  ('jlke_data_berita', 'jlke_data_berita', true)
ON CONFLICT (id) DO NOTHING;

-- Kebijakan Akses Baca Storage (Semua Orang/Publik)
CREATE POLICY "Public Access for Berita Data" ON storage.objects FOR
SELECT
  USING (bucket_id = 'jlke_data_berita');

-- Kebijakan Akses Tulis Storage (Hanya Admin & Operator)
CREATE POLICY "Operator Insert Access for Berita Data" ON storage.objects FOR INSERT TO authenticated
WITH
  CHECK (
    bucket_id = 'jlke_data_berita'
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY "Operator Update Access for Berita Data" ON storage.objects
FOR UPDATE
  TO authenticated USING (
    bucket_id = 'jlke_data_berita'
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY "Operator Delete Access for Berita Data" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'jlke_data_berita'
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
        'petugas-layanan'
      )
  )
);

-- ==========================================
-- STORAGE BUCKET: jlke_surat_previews
-- (Digunakan oleh /api/generate-docx untuk preview surat)
-- ==========================================
INSERT INTO
  storage.buckets (id, name, public)
VALUES
  (
    'jlke_surat_previews',
    'jlke_surat_previews',
    true
  )
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Preview Access" ON storage.objects FOR
SELECT
  TO public USING (bucket_id = 'jlke_surat_previews');

CREATE POLICY "Authenticated Upload Preview" ON storage.objects FOR INSERT TO authenticated
WITH
  CHECK (bucket_id = 'jlke_surat_previews');

CREATE POLICY "Authenticated Update Preview" ON storage.objects
FOR UPDATE
  TO authenticated USING (bucket_id = 'jlke_surat_previews');

CREATE POLICY "Authenticated Delete Preview" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'jlke_surat_previews');

-- ============================================================
-- GALLERY / SLIDER IMAGES
-- ============================================================
-- Tabel jlke_galeri: sumber gambar slider & galeri.
-- Kategori: 'kegiatan', 'fasilitas', 'keagamaan', 'umum', dst.
-- Gambar-gambar ini otomatis dikombinasikan dengan gambar berita
-- di slider halaman utama (lihat /api/slider-images).
CREATE TABLE IF NOT EXISTS public.jlke_galeri (
  id SERIAL PRIMARY KEY,
  gambar TEXT NOT NULL,
  title TEXT,
  kategori TEXT DEFAULT 'kegiatan',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.jlke_galeri ENABLE ROW LEVEL SECURITY;

CREATE POLICY jlke_galeri_read_policy ON public.jlke_galeri FOR
SELECT
  TO public USING (true);

CREATE POLICY jlke_galeri_insert_policy ON public.jlke_galeri FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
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

CREATE POLICY jlke_galeri_update_policy ON public.jlke_galeri
FOR UPDATE
  TO authenticated USING (
    EXISTS (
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

CREATE POLICY jlke_galeri_delete_policy ON public.jlke_galeri FOR DELETE TO authenticated USING (
  EXISTS (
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

-- Storage: jlke_data_galeri (Gambar Galeri & Slider)
INSERT INTO
  storage.buckets (id, name, public)
VALUES
  ('jlke_data_galeri', 'jlke_data_galeri', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Access for Galeri Data" ON storage.objects FOR
SELECT
  USING (bucket_id = 'jlke_data_galeri');

CREATE POLICY "Operator Insert Access for Galeri Data" ON storage.objects FOR INSERT TO authenticated
WITH
  CHECK (
    bucket_id = 'jlke_data_galeri'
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

CREATE POLICY "Operator Update Access for Galeri Data" ON storage.objects
FOR UPDATE
  TO authenticated USING (
    bucket_id = 'jlke_data_galeri'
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

CREATE POLICY "Operator Delete Access for Galeri Data" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'jlke_data_galeri'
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

-- ============================================================
-- Tables for Blueprint 17 tasks (jlke_detail, jlke_pejabat, jlke_agenda)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.jlke_detail (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  value TEXT,
  image TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users (id) ON DELETE SET NULL
);

ALTER TABLE public.jlke_detail ENABLE ROW LEVEL SECURITY;

CREATE POLICY jlke_detail_read_policy ON public.jlke_detail FOR
SELECT
  USING (true);

CREATE POLICY jlke_detail_insert_policy ON public.jlke_detail FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY jlke_detail_update_policy ON public.jlke_detail
FOR UPDATE
  TO authenticated USING (
    EXISTS (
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY jlke_detail_delete_policy ON public.jlke_detail FOR DELETE TO authenticated USING (
  EXISTS (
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
        'petugas-layanan'
      )
  )
);

CREATE TABLE IF NOT EXISTS public.jlke_pejabat (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  value TEXT,
  photo TEXT,
  urut integer DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users (id) ON DELETE SET NULL
);

ALTER TABLE public.jlke_pejabat ENABLE ROW LEVEL SECURITY;

CREATE POLICY jlke_pejabat_read_policy ON public.jlke_pejabat FOR
SELECT
  USING (true);

CREATE POLICY jlke_pejabat_insert_policy ON public.jlke_pejabat FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY jlke_pejabat_update_policy ON public.jlke_pejabat
FOR UPDATE
  TO authenticated USING (
    EXISTS (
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY jlke_pejabat_delete_policy ON public.jlke_pejabat FOR DELETE TO authenticated USING (
  EXISTS (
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
        'petugas-layanan'
      )
  )
);

CREATE TABLE IF NOT EXISTS public.jlke_agenda (
  uid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  deskripsi TEXT,
  date TEXT,
  interval TEXT,
  lokasi TEXT,
  image TEXT,
  is_published BOOLEAN DEFAULT true,
  status TEXT DEFAULT 'published',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users (id) ON DELETE SET NULL
);

ALTER TABLE public.jlke_agenda ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true;
ALTER TABLE public.jlke_agenda ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'published';

ALTER TABLE public.jlke_agenda ENABLE ROW LEVEL SECURITY;

CREATE POLICY jlke_agenda_read_policy ON public.jlke_agenda FOR
SELECT
  USING (true);

CREATE POLICY jlke_agenda_insert_policy ON public.jlke_agenda FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY jlke_agenda_update_policy ON public.jlke_agenda
FOR UPDATE
  TO authenticated USING (
    EXISTS (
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY jlke_agenda_delete_policy ON public.jlke_agenda FOR DELETE TO authenticated USING (
  EXISTS (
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
        'petugas-layanan'
      )
  )
);

-- Storage buckets
INSERT INTO
  storage.buckets (id, name, public)
VALUES
  ('jlke_image_detail', 'jlke_image_detail', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Access for Detail Data" ON storage.objects FOR
SELECT
  USING (bucket_id = 'jlke_image_detail');

CREATE POLICY "Operator Insert Access for Detail Data" ON storage.objects FOR INSERT TO authenticated
WITH
  CHECK (
    bucket_id = 'jlke_image_detail'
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY "Operator Update Access for Detail Data" ON storage.objects
FOR UPDATE
  TO authenticated USING (
    bucket_id = 'jlke_image_detail'
    AND EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
    )
  );

CREATE POLICY "Operator Delete Access for Detail Data" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'jlke_image_detail'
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
        'petugas-layanan'
      )
  )
);

INSERT INTO
  storage.buckets (id, name, public)
VALUES
  ('jlke_photo_pejabat', 'jlke_photo_pejabat', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Access for Pejabat Data" ON storage.objects FOR
SELECT
  USING (bucket_id = 'jlke_photo_pejabat');

CREATE POLICY "Operator Insert Access for Pejabat Data" ON storage.objects FOR INSERT TO authenticated
WITH
  CHECK (
    bucket_id = 'jlke_photo_pejabat'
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY "Operator Update Access for Pejabat Data" ON storage.objects
FOR UPDATE
  TO authenticated USING (
    bucket_id = 'jlke_photo_pejabat'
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY "Operator Delete Access for Pejabat Data" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'jlke_photo_pejabat'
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
        'petugas-layanan'
      )
  )
);

INSERT INTO
  storage.buckets (id, name, public)
VALUES
  ('jlke_image_agenda', 'jlke_image_agenda', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Access for Agenda Data" ON storage.objects FOR
SELECT
  USING (bucket_id = 'jlke_image_agenda');

CREATE POLICY "Operator Insert Access for Agenda Data" ON storage.objects FOR INSERT TO authenticated
WITH
  CHECK (
    bucket_id = 'jlke_image_agenda'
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY "Operator Update Access for Agenda Data" ON storage.objects
FOR UPDATE
  TO authenticated USING (
    bucket_id = 'jlke_image_agenda'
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
          'petugas-layanan'
        )
    )
  );

CREATE POLICY "Operator Delete Access for Agenda Data" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'jlke_image_agenda'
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
        'petugas-layanan'
      )
  )
);

-- Seeds for detail (sejarah, batas, etc)
INSERT INTO
  public.jlke_detail (slug, title, value)
VALUES
  (
    'sejarah',
    'Sejarah Gampong',
    'Gampong Jeulingke memiliki sejarah panjang sebagai salah satu pusat pemukiman yang berkembang pesat di Banda Aceh...'
  ),
  (
    'batas-utara',
    'Batas Utara',
    'Kecamatan Syiah Kuala'
  ),
  ('batas-selatan', 'Batas Selatan', 'Desa Lamgugob'),
  ('batas-barat', 'Batas Barat', 'Desa Pineung'),
  (
    'batas-timur',
    'Batas Timur',
    'Kecamatan Kuta Alam'
  )
ON CONFLICT (slug) DO NOTHING;

-- Seeds for pejabat
INSERT INTO
  public.jlke_pejabat (slug, title, value)
VALUES
  ('keuchik', 'Kepala Desa / Keuchik', ''),
  ('sekretaris', 'Sekretaris Desa', ''),
  ('operator', 'Operator Desa', '')
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- Muat ulang cache skema PostgREST agar tabel baru langsung terdeteksi
-- ============================================================
NOTIFY pgrst,
'reload schema';

-- Function to calculate age
CREATE OR REPLACE FUNCTION public.jlke_umur (tgl_lhr DATE) RETURNS integer LANGUAGE sql IMMUTABLE AS $$
SELECT EXTRACT(
    YEAR
    FROM age(CURRENT_DATE, tgl_lhr)
  )::integer;
$$;

-- Mengupdate fungsi statistik untuk mencakup agregasi Golongan Darah, Hubungan Keluarga, dan status Akta
CREATE OR REPLACE FUNCTION get_statistik_penduduk () RETURNS json SECURITY DEFINER
SET
  search_path = public AS $$
DECLARE result json;
BEGIN WITH p AS (
  SELECT is_warga,
    gender,
    pnydng_cct,
    dusun,
    agama,
    tgl_lhr,
    status,
    pddk_akhir,
    pekerjaan,
    kk,
    gdr,
    shdk,
    akta_lhr,
    akta_kwn
  FROM jlke_penduduk
),
dusun_agg AS (
  SELECT COALESCE(d.nama, 'Belum Ditentukan') as k,
    COUNT(*) as cnt
  FROM p
    LEFT JOIN jlke_dusun d ON p.dusun = d.id
  WHERE p.is_warga = 1
  GROUP BY d.nama
),
agama_agg AS (
  SELECT COALESCE(agama, 1) as k,
    COUNT(*) as cnt
  FROM p
  WHERE is_warga = 1
  GROUP BY COALESCE(agama, 1)
),
umur_agg AS (
  SELECT (
      EXTRACT(
        YEAR
        FROM CURRENT_DATE
      ) - substring(tgl_lhr, 1, 4)::integer
    ) as k,
    COUNT(*) as cnt
  FROM p
  WHERE is_warga = 1
    AND tgl_lhr IS NOT NULL
    AND tgl_lhr ~ '^[0-9]{4}'
  GROUP BY (
      EXTRACT(
        YEAR
        FROM CURRENT_DATE
      ) - substring(tgl_lhr, 1, 4)::integer
    )
),
status_kawin_agg AS (
  SELECT COALESCE(status, 0) as k,
    COUNT(*) as cnt
  FROM p
  WHERE is_warga = 1
  GROUP BY COALESCE(status, 0)
),
pendidikan_agg AS (
  SELECT COALESCE(pddk_akhir, 0) as k,
    COUNT(*) as cnt
  FROM p
  WHERE is_warga = 1
  GROUP BY COALESCE(pddk_akhir, 0)
),
pekerjaan_agg AS (
  SELECT COALESCE(pekerjaan, 'Belum/Tidak Bekerja') as k,
    COUNT(*) as cnt
  FROM p
  WHERE is_warga = 1
  GROUP BY COALESCE(pekerjaan, 'Belum/Tidak Bekerja')
),
gdr_agg AS (
  SELECT COALESCE(gdr, 'Tidak Tahu') as k,
    COUNT(*) as cnt
  FROM p
  WHERE is_warga = 1
  GROUP BY COALESCE(gdr, 'Tidak Tahu')
),
shdk_agg AS (
  SELECT COALESCE(shdk, 'Lainnya') as k,
    COUNT(*) as cnt
  FROM p
  WHERE is_warga = 1
  GROUP BY COALESCE(shdk, 'Lainnya')
)
SELECT json_build_object(
    'totalPenduduk',
    (
      SELECT COUNT(*)
      FROM p
    ),
    'totalWarga',
    (
      SELECT COUNT(*)
      FROM p
      WHERE is_warga = 1
    ),
    'totalWargaPindah',
    (
      SELECT COUNT(*)
      FROM p
      WHERE is_warga != 1
    ),
    'totalKK',
    (
      SELECT COUNT(DISTINCT kk)
      FROM p
    ),
    'totalLaki',
    (
      SELECT COUNT(*)
      FROM p
      WHERE is_warga = 1
        AND gender = 1
    ),
    'totalPerempuan',
    (
      SELECT COUNT(*)
      FROM p
      WHERE is_warga = 1
        AND gender = 2
    ),
    'totalDisabilitas',
    (
      SELECT COUNT(*)
      FROM p
      WHERE is_warga = 1
        AND pnydng_cct = 1
    ),
    'totalAktaLahir',
    (
      SELECT COUNT(*)
      FROM p
      WHERE is_warga = 1
        AND akta_lhr = 1
    ),
    'totalAktaKawin',
    (
      SELECT COUNT(*)
      FROM p
      WHERE is_warga = 1
        AND akta_kwn = 1
    ),
    'byDusun',
    (
      SELECT COALESCE(json_object_agg(k, cnt), '{}'::json)
      FROM dusun_agg
    ),
    'byAgama',
    (
      SELECT COALESCE(json_object_agg(k, cnt), '{}'::json)
      FROM agama_agg
    ),
    'byUmur',
    (
      SELECT COALESCE(json_object_agg(k, cnt), '{}'::json)
      FROM umur_agg
    ),
    'byStatusKawin',
    (
      SELECT COALESCE(json_object_agg(k, cnt), '{}'::json)
      FROM status_kawin_agg
    ),
    'byPendidikan',
    (
      SELECT COALESCE(json_object_agg(k, cnt), '{}'::json)
      FROM pendidikan_agg
    ),
    'byPekerjaan',
    (
      SELECT COALESCE(json_object_agg(k, cnt), '{}'::json)
      FROM pekerjaan_agg
    ),
    'byGdr',
    (
      SELECT COALESCE(json_object_agg(k, cnt), '{}'::json)
      FROM gdr_agg
    ),
    'byShdk',
    (
      SELECT COALESCE(json_object_agg(k, cnt), '{}'::json)
      FROM shdk_agg
    )
  ) INTO result;
RETURN result;
END;
$$ LANGUAGE plpgsql;

GRANT
EXECUTE ON FUNCTION get_statistik_penduduk () TO anon,
authenticated;

-- 1. Create jlke_assets_categories
CREATE TABLE public.jlke_assets_categories (id SERIAL PRIMARY KEY, kategori TEXT NOT NULL);

-- 2. Create jlke_assets
CREATE TABLE public.jlke_assets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  digunakan DATE,
  is_active BOOLEAN DEFAULT true,
  category_id INTEGER REFERENCES public.jlke_assets_categories (id) ON DELETE SET NULL,
  title TEXT,
  quality INTEGER DEFAULT 100,
  image TEXT
);

-- 3. Create jlke_galleries_categories
CREATE TABLE public.jlke_galleries_categories (id SERIAL PRIMARY KEY, kategori TEXT NOT NULL);

-- 4. Create jlke_galleries
CREATE TABLE public.jlke_galleries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tgl_keg DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  category_id INTEGER REFERENCES public.jlke_galleries_categories (id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  image TEXT NOT NULL
);

-- Enable RLS
ALTER TABLE public.jlke_assets_categories ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.jlke_assets ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.jlke_galleries_categories ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.jlke_galleries ENABLE ROW LEVEL SECURITY;

-- Policies for Assets Categories
CREATE POLICY jlke_assets_categories_read_policy ON public.jlke_assets_categories FOR
SELECT
  USING (true);

CREATE POLICY jlke_assets_categories_insert_policy ON public.jlke_assets_categories FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role = 'operator'
    )
  );

CREATE POLICY jlke_assets_categories_update_policy ON public.jlke_assets_categories
FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role = 'operator'
    )
  );

CREATE POLICY jlke_assets_categories_delete_policy ON public.jlke_assets_categories FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role = 'operator'
  )
);

-- Policies for Assets
CREATE POLICY jlke_assets_read_policy ON public.jlke_assets FOR
SELECT
  USING (true);

CREATE POLICY jlke_assets_insert_policy ON public.jlke_assets FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role = 'operator'
    )
  );

CREATE POLICY jlke_assets_update_policy ON public.jlke_assets
FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role = 'operator'
    )
  );

CREATE POLICY jlke_assets_delete_policy ON public.jlke_assets FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role = 'operator'
  )
);

-- Policies for Galleries Categories
CREATE POLICY jlke_galleries_categories_read_policy ON public.jlke_galleries_categories FOR
SELECT
  USING (true);

CREATE POLICY jlke_galleries_categories_insert_policy ON public.jlke_galleries_categories FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role = 'operator'
    )
  );

CREATE POLICY jlke_galleries_categories_update_policy ON public.jlke_galleries_categories
FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role = 'operator'
    )
  );

CREATE POLICY jlke_galleries_categories_delete_policy ON public.jlke_galleries_categories FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role = 'operator'
  )
);

-- Policies for Galleries
CREATE POLICY jlke_galleries_read_policy ON public.jlke_galleries FOR
SELECT
  USING (true);

CREATE POLICY jlke_galleries_insert_policy ON public.jlke_galleries FOR INSERT TO authenticated
WITH
  CHECK (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role = 'operator'
    )
  );

CREATE POLICY jlke_galleries_update_policy ON public.jlke_galleries
FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT
        1
      FROM
        public.jlke_profiles
      WHERE
        user_id = auth.uid ()
        AND role = 'operator'
    )
  );

CREATE POLICY jlke_galleries_delete_policy ON public.jlke_galleries FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT
      1
    FROM
      public.jlke_profiles
    WHERE
      user_id = auth.uid ()
      AND role = 'operator'
  )
);

-- Storage Buckets (Safe insert)
INSERT INTO
  storage.buckets (id, name, public)
VALUES
  ('jlke_data_assets', 'jlke_data_assets', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO
  storage.buckets (id, name, public)
VALUES
  ('jlke_data_gallery', 'jlke_data_gallery', true)
ON CONFLICT (id) DO NOTHING;
