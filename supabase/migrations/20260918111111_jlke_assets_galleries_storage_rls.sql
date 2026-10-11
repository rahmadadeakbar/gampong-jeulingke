-- Storage Policies for jlke_data_assets
CREATE POLICY jlke_data_assets_read_policy ON storage.objects FOR SELECT USING (bucket_id = 'jlke_data_assets');
CREATE POLICY jlke_data_assets_insert_policy ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'jlke_data_assets');
CREATE POLICY jlke_data_assets_update_policy ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'jlke_data_assets');
CREATE POLICY jlke_data_assets_delete_policy ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'jlke_data_assets');

-- Storage Policies for jlke_data_gallery
CREATE POLICY jlke_data_gallery_read_policy ON storage.objects FOR SELECT USING (bucket_id = 'jlke_data_gallery');
CREATE POLICY jlke_data_gallery_insert_policy ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'jlke_data_gallery');
CREATE POLICY jlke_data_gallery_update_policy ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'jlke_data_gallery');
CREATE POLICY jlke_data_gallery_delete_policy ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'jlke_data_gallery');
