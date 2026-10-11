-- Memperbaiki fungsi check_is_operator untuk mencakup role 'administrator'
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
