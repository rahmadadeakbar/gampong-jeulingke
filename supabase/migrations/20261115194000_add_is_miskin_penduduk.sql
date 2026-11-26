ALTER TABLE public.jlke_penduduk
ADD COLUMN IF NOT EXISTS is_miskin INT DEFAULT 0;
