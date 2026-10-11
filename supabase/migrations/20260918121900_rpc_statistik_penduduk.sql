CREATE OR REPLACE FUNCTION safe_extract_year(tgl text) RETURNS integer AS $$
DECLARE
  parsed_year integer;
BEGIN
  IF tgl IS NULL OR tgl = '' THEN RETURN NULL; END IF;
  
  IF tgl ~ '^[0-9]+$' THEN
    parsed_year := 1900 + (tgl::integer / 365);
    RETURN parsed_year;
  END IF;

  IF tgl ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN
    RETURN substring(tgl, 1, 4)::integer;
  END IF;

  IF tgl ~ '^[0-9]{2}-[0-9]{2}-[0-9]{4}$' THEN
    RETURN substring(tgl, 7, 4)::integer;
  END IF;

  RETURN NULL;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_statistik_penduduk()
RETURNS json AS $$
DECLARE
  result json;
BEGIN
  WITH p AS (
    SELECT 
      is_warga,
      gender,
      pnydng_cct,
      dusun,
      agama,
      tgl_lhr,
      status,
      pddk_akhir,
      pekerjaan,
      kk
    FROM jlke_penduduk
  ),
  dusun_agg AS (
    SELECT 
      COALESCE(d.nama, 'Belum Ditentukan') as k,
      COUNT(*) as cnt
    FROM p
    LEFT JOIN jlke_dusun d ON p.dusun = d.id
    WHERE p.is_warga = 1
    GROUP BY d.nama
  ),
  agama_agg AS (
    SELECT COALESCE(agama, 1) as k, COUNT(*) as cnt FROM p WHERE is_warga = 1 GROUP BY COALESCE(agama, 1)
  ),
  umur_agg AS (
    SELECT 
      (EXTRACT(YEAR FROM CURRENT_DATE) - safe_extract_year(tgl_lhr))::integer as k,
      COUNT(*) as cnt
    FROM p 
    WHERE is_warga = 1 AND safe_extract_year(tgl_lhr) IS NOT NULL
    GROUP BY (EXTRACT(YEAR FROM CURRENT_DATE) - safe_extract_year(tgl_lhr))::integer
  ),
  status_kawin_agg AS (
    SELECT COALESCE(status, 0) as k, COUNT(*) as cnt FROM p WHERE is_warga = 1 GROUP BY COALESCE(status, 0)
  ),
  pendidikan_agg AS (
    SELECT COALESCE(pddk_akhir, 0) as k, COUNT(*) as cnt FROM p WHERE is_warga = 1 GROUP BY COALESCE(pddk_akhir, 0)
  ),
  pekerjaan_agg AS (
    SELECT COALESCE(pekerjaan, 'Belum/Tidak Bekerja') as k, COUNT(*) as cnt FROM p WHERE is_warga = 1 GROUP BY COALESCE(pekerjaan, 'Belum/Tidak Bekerja')
  )
  SELECT json_build_object(
    'totalPenduduk', (SELECT COUNT(*) FROM p),
    'totalWarga', (SELECT COUNT(*) FROM p WHERE is_warga = 1),
    'totalWargaPindah', (SELECT COUNT(*) FROM p WHERE is_warga != 1),
    'totalKK', (SELECT COUNT(DISTINCT kk) FROM p),
    'totalLaki', (SELECT COUNT(*) FROM p WHERE is_warga = 1 AND gender = 1),
    'totalPerempuan', (SELECT COUNT(*) FROM p WHERE is_warga = 1 AND gender = 2),
    'totalDisabilitas', (SELECT COUNT(*) FROM p WHERE is_warga = 1 AND pnydng_cct = 1),
    'byDusun', (SELECT COALESCE(json_object_agg(k, cnt), '{}'::json) FROM dusun_agg),
    'byAgama', (SELECT COALESCE(json_object_agg(k, cnt), '{}'::json) FROM agama_agg),
    'byUmur', (SELECT COALESCE(json_object_agg(k, cnt), '{}'::json) FROM umur_agg),
    'byStatusKawin', (SELECT COALESCE(json_object_agg(k, cnt), '{}'::json) FROM status_kawin_agg),
    'byPendidikan', (SELECT COALESCE(json_object_agg(k, cnt), '{}'::json) FROM pendidikan_agg),
    'byPekerjaan', (SELECT COALESCE(json_object_agg(k, cnt), '{}'::json) FROM pekerjaan_agg)
  ) INTO result;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;
