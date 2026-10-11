-- Function to calculate age from birthdate
CREATE OR REPLACE FUNCTION public.jlke_umur(tgl_lhr DATE) 
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT EXTRACT(YEAR FROM age(CURRENT_DATE, tgl_lhr))::integer;
$$;
