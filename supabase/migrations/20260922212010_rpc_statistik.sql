-- Mengupdate fungsi statistik untuk mencakup agregasi Golongan Darah, Hubungan Keluarga, dan status Akta
CREATE OR REPLACE FUNCTION get_statistik_penduduk() RETURNS json 
SECURITY DEFINER SET search_path = public 
AS $$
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

GRANT EXECUTE ON FUNCTION get_statistik_penduduk() TO anon, authenticated;