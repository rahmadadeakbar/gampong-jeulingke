-- Tambahan: Menambahkan kolom urut pada tabel jlke_pejabat
ALTER TABLE public.jlke_pejabat ADD COLUMN IF NOT EXISTS urut integer DEFAULT 0;
