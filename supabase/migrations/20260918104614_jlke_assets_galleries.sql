-- 1. Create jlke_assets_categories
CREATE TABLE public.jlke_assets_categories (
    id SERIAL PRIMARY KEY,
    kategori TEXT NOT NULL
);

-- 2. Create jlke_assets
CREATE TABLE public.jlke_assets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    digunakan DATE,
    is_active BOOLEAN DEFAULT true,
    category_id INTEGER REFERENCES public.jlke_assets_categories(id) ON DELETE SET NULL,
    title TEXT,
    quality INTEGER DEFAULT 100,
    image TEXT
);

-- 3. Create jlke_galleries_categories
CREATE TABLE public.jlke_galleries_categories (
    id SERIAL PRIMARY KEY,
    kategori TEXT NOT NULL
);

-- 4. Create jlke_galleries
CREATE TABLE public.jlke_galleries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    tgl_keg DATE NOT NULL,
    is_active BOOLEAN DEFAULT true,
    category_id INTEGER REFERENCES public.jlke_galleries_categories(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    image TEXT NOT NULL
);

-- Enable RLS
ALTER TABLE public.jlke_assets_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jlke_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jlke_galleries_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jlke_galleries ENABLE ROW LEVEL SECURITY;

-- Policies for Assets Categories
CREATE POLICY jlke_assets_categories_read_policy ON public.jlke_assets_categories FOR SELECT USING (true);
CREATE POLICY jlke_assets_categories_insert_policy ON public.jlke_assets_categories FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator'));
CREATE POLICY jlke_assets_categories_update_policy ON public.jlke_assets_categories FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator'));
CREATE POLICY jlke_assets_categories_delete_policy ON public.jlke_assets_categories FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator'));

-- Policies for Assets
CREATE POLICY jlke_assets_read_policy ON public.jlke_assets FOR SELECT USING (true);
CREATE POLICY jlke_assets_insert_policy ON public.jlke_assets FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator'));
CREATE POLICY jlke_assets_update_policy ON public.jlke_assets FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator'));
CREATE POLICY jlke_assets_delete_policy ON public.jlke_assets FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator'));

-- Policies for Galleries Categories
CREATE POLICY jlke_galleries_categories_read_policy ON public.jlke_galleries_categories FOR SELECT USING (true);
CREATE POLICY jlke_galleries_categories_insert_policy ON public.jlke_galleries_categories FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator'));
CREATE POLICY jlke_galleries_categories_update_policy ON public.jlke_galleries_categories FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator'));
CREATE POLICY jlke_galleries_categories_delete_policy ON public.jlke_galleries_categories FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator'));

-- Policies for Galleries
CREATE POLICY jlke_galleries_read_policy ON public.jlke_galleries FOR SELECT USING (true);
CREATE POLICY jlke_galleries_insert_policy ON public.jlke_galleries FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator'));
CREATE POLICY jlke_galleries_update_policy ON public.jlke_galleries FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator'));
CREATE POLICY jlke_galleries_delete_policy ON public.jlke_galleries FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role = 'operator'));

-- Storage Buckets (Safe insert)
INSERT INTO storage.buckets (id, name, public) VALUES ('jlke_data_assets', 'jlke_data_assets', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('jlke_data_gallery', 'jlke_data_gallery', true) ON CONFLICT (id) DO NOTHING;
