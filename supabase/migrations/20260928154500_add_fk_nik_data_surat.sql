ALTER TABLE public.jlke_data_surat
DROP CONSTRAINT IF EXISTS fk_data_surat_nik;

ALTER TABLE public.jlke_data_surat
ADD CONSTRAINT fk_data_surat_nik FOREIGN KEY (nik) REFERENCES public.jlke_penduduk(nik) ON UPDATE CASCADE ON DELETE CASCADE;
