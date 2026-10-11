-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS jlke_profiles_update_by_operator_policy ON public.jlke_profiles;
DROP POLICY IF EXISTS jlke_profiles_update_self_policy ON public.jlke_profiles;

-- Izinkan operator untuk merubah data profil orang lain
CREATE POLICY jlke_profiles_update_by_operator_policy ON public.jlke_profiles 
FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator')
);

-- Izinkan user merubah profilnya sendiri
CREATE POLICY jlke_profiles_update_self_policy ON public.jlke_profiles 
FOR UPDATE TO authenticated USING (user_id = auth.uid());
