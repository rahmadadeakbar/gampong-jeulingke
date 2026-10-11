-- Tables for Blueprint 17 tasks
CREATE TABLE IF NOT EXISTS public.jlke_detail (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    value TEXT,
    image TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);
ALTER TABLE public.jlke_detail ENABLE ROW LEVEL SECURITY;
CREATE POLICY jlke_detail_read_policy ON public.jlke_detail FOR SELECT USING (true);
CREATE POLICY jlke_detail_insert_policy ON public.jlke_detail FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_detail_update_policy ON public.jlke_detail FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_detail_delete_policy ON public.jlke_detail FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));

CREATE TABLE IF NOT EXISTS public.jlke_pejabat (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    value TEXT,
    photo TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);
ALTER TABLE public.jlke_pejabat ENABLE ROW LEVEL SECURITY;
CREATE POLICY jlke_pejabat_read_policy ON public.jlke_pejabat FOR SELECT USING (true);
CREATE POLICY jlke_pejabat_insert_policy ON public.jlke_pejabat FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_pejabat_update_policy ON public.jlke_pejabat FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_pejabat_delete_policy ON public.jlke_pejabat FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));

CREATE TABLE IF NOT EXISTS public.jlke_agenda (
    uid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    deskripsi TEXT,
    date TEXT,
    interval TEXT,
    lokasi TEXT,
    image TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);
ALTER TABLE public.jlke_agenda ENABLE ROW LEVEL SECURITY;
CREATE POLICY jlke_agenda_read_policy ON public.jlke_agenda FOR SELECT USING (true);
CREATE POLICY jlke_agenda_insert_policy ON public.jlke_agenda FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_agenda_update_policy ON public.jlke_agenda FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY jlke_agenda_delete_policy ON public.jlke_agenda FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));

-- Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('jlke_image_detail', 'jlke_image_detail', true) ON CONFLICT (id) DO NOTHING;
CREATE POLICY "Public Access for Detail Data" ON storage.objects FOR SELECT USING (bucket_id = 'jlke_image_detail');
CREATE POLICY "Operator Insert Access for Detail Data" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'jlke_image_detail' AND EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY "Operator Update Access for Detail Data" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'jlke_image_detail' AND EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY "Operator Delete Access for Detail Data" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'jlke_image_detail' AND EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));

INSERT INTO storage.buckets (id, name, public) VALUES ('jlke_photo_pejabat', 'jlke_photo_pejabat', true) ON CONFLICT (id) DO NOTHING;
CREATE POLICY "Public Access for Pejabat Data" ON storage.objects FOR SELECT USING (bucket_id = 'jlke_photo_pejabat');
CREATE POLICY "Operator Insert Access for Pejabat Data" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'jlke_photo_pejabat' AND EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY "Operator Update Access for Pejabat Data" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'jlke_photo_pejabat' AND EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY "Operator Delete Access for Pejabat Data" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'jlke_photo_pejabat' AND EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));

INSERT INTO storage.buckets (id, name, public) VALUES ('jlke_image_agenda', 'jlke_image_agenda', true) ON CONFLICT (id) DO NOTHING;
CREATE POLICY "Public Access for Agenda Data" ON storage.objects FOR SELECT USING (bucket_id = 'jlke_image_agenda');
CREATE POLICY "Operator Insert Access for Agenda Data" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'jlke_image_agenda' AND EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY "Operator Update Access for Agenda Data" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'jlke_image_agenda' AND EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));
CREATE POLICY "Operator Delete Access for Agenda Data" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'jlke_image_agenda' AND EXISTS (SELECT 1 FROM public.jlke_profiles WHERE user_id = auth.uid() AND role IN ('admin', 'operator')));

-- Seeds for detail (sejarah, batas, etc)
INSERT INTO public.jlke_detail (slug, title, value) VALUES
('sejarah', 'Sejarah Gampong', 'Gampong Jeulingke memiliki sejarah panjang sebagai salah satu pusat pemukiman yang berkembang pesat di Banda Aceh...'),
('batas-utara', 'Batas Utara', 'Kecamatan Syiah Kuala'),
('batas-selatan', 'Batas Selatan', 'Desa Lamgugob'),
('batas-barat', 'Batas Barat', 'Desa Pineung'),
('batas-timur', 'Batas Timur', 'Kecamatan Kuta Alam')
ON CONFLICT (slug) DO NOTHING;

-- Seeds for pejabat
INSERT INTO public.jlke_pejabat (slug, title, value) VALUES
('keuchik', 'Kepala Desa / Keuchik', ''),
('sekretaris', 'Sekretaris Desa', ''),
('operator', 'Operator Desa', '')
ON CONFLICT (slug) DO NOTHING;
