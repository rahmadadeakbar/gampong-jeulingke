-- Memperbaiki fungsi pengecekan role agar lebih presisi dengan menerima argumen UID langsung
CREATE OR REPLACE FUNCTION public.check_is_operator(requesting_user_id uuid)
RETURNS boolean AS $$
DECLARE
  has_access boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.jlke_profiles
    WHERE user_id = requesting_user_id AND role IN ('admin', 'operator')
  ) INTO has_access;
  RETURN has_access;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Hapus policy lama
DROP POLICY IF EXISTS jlke_profiles_select_policy ON public.jlke_profiles;
DROP POLICY IF EXISTS jlke_profiles_update_policy ON public.jlke_profiles;
DROP POLICY IF EXISTS jlke_profiles_delete_policy ON public.jlke_profiles;

-- Buat policy baru untuk SELECT
CREATE POLICY jlke_profiles_select_policy ON public.jlke_profiles
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() OR public.check_is_operator(auth.uid())
  );

-- Buat policy baru untuk UPDATE (dilengkapi WITH CHECK yang eksplisit)
CREATE POLICY jlke_profiles_update_policy ON public.jlke_profiles
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid() OR public.check_is_operator(auth.uid())
  )
  WITH CHECK (
    user_id = auth.uid() OR public.check_is_operator(auth.uid())
  );

-- Buat policy baru untuk DELETE
CREATE POLICY jlke_profiles_delete_policy ON public.jlke_profiles
  FOR DELETE TO authenticated
  USING (
    public.check_is_operator(auth.uid())
  );
