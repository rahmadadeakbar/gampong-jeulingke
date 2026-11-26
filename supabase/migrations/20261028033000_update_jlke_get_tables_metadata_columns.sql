-- Migration: Update RPC jlke_get_tables_metadata to return structured column metadata
-- Timestamp: 20261028033000
-- Deskripsi: Memperbarui fungsi jlke_get_tables_metadata agar mengagregasi objek terstruktur
-- yang memuat 'column_name' dan 'data_type' dari information_schema.columns,
-- sehingga nama kolom dan tipe datanya dapat ditampilkan secara lengkap di halaman /tables.

CREATE OR REPLACE FUNCTION public.jlke_get_tables_metadata () RETURNS json LANGUAGE plpgsql SECURITY DEFINER AS $$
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

GRANT EXECUTE ON FUNCTION public.jlke_get_tables_metadata() TO service_role, authenticated, anon;
