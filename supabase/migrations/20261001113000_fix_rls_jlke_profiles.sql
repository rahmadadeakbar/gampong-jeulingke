-- Memperbaiki kebijakan RLS untuk jlke_profiles agar operator bisa melakukan SELECT, UPDATE, dan DELETE profil lain
-- Menggunakan SECURITY DEFINER function untuk mencegah error 'infinite recursion'

CREATE OR REPLACE FUNCTION public.is_operator()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.jlke_profiles
    WHERE user_id = auth.uid() AND role IN ('admin', 'operator')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP POLICY IF EXISTS jlke_profiles_select_policy ON public.jlke_profiles;
DROP POLICY IF EXISTS jlke_profiles_update_policy ON public.jlke_profiles;
DROP POLICY IF EXISTS jlke_profiles_delete_policy ON public.jlke_profiles;

-- Buat policy baru untuk SELECT:
CREATE POLICY jlke_profiles_select_policy ON public.jlke_profiles
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() OR public.is_operator()
  );

-- Buat policy baru untuk UPDATE:
CREATE POLICY jlke_profiles_update_policy ON public.jlke_profiles
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid() OR public.is_operator()
  );

-- Buat policy baru untuk DELETE:
CREATE POLICY jlke_profiles_delete_policy ON public.jlke_profiles
  FOR DELETE TO authenticated
  USING (
    public.is_operator()
  );

