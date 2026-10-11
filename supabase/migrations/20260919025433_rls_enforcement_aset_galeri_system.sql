-- Enable RLS on all related tables
ALTER TABLE public.jlke_system ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jlke_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jlke_assets_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jlke_galleries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jlke_galleries_categories ENABLE ROW LEVEL SECURITY;

-- 1. Policies for jlke_system
CREATE POLICY jlke_system_read_policy ON public.jlke_system FOR SELECT USING (true);
CREATE POLICY jlke_system_insert_policy ON public.jlke_system FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_system_update_policy ON public.jlke_system FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_system_delete_policy ON public.jlke_system FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));

-- 2. Policies for jlke_assets
CREATE POLICY jlke_assets_read_policy ON public.jlke_assets FOR SELECT USING (true);
CREATE POLICY jlke_assets_insert_policy ON public.jlke_assets FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_assets_update_policy ON public.jlke_assets FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_assets_delete_policy ON public.jlke_assets FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));

-- 3. Policies for jlke_assets_categories
CREATE POLICY jlke_assets_categories_read_policy ON public.jlke_assets_categories FOR SELECT USING (true);
CREATE POLICY jlke_assets_categories_insert_policy ON public.jlke_assets_categories FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_assets_categories_update_policy ON public.jlke_assets_categories FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_assets_categories_delete_policy ON public.jlke_assets_categories FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));

-- 4. Policies for jlke_galleries
CREATE POLICY jlke_galleries_read_policy ON public.jlke_galleries FOR SELECT USING (true);
CREATE POLICY jlke_galleries_insert_policy ON public.jlke_galleries FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_galleries_update_policy ON public.jlke_galleries FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_galleries_delete_policy ON public.jlke_galleries FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));

-- 5. Policies for jlke_galleries_categories
CREATE POLICY jlke_galleries_categories_read_policy ON public.jlke_galleries_categories FOR SELECT USING (true);
CREATE POLICY jlke_galleries_categories_insert_policy ON public.jlke_galleries_categories FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_galleries_categories_update_policy ON public.jlke_galleries_categories FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_galleries_categories_delete_policy ON public.jlke_galleries_categories FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
