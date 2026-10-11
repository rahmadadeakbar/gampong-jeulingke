-- Storage Policies for jlke_surat_previews
DROP POLICY IF EXISTS jlke_surat_previews_read_policy ON storage.objects;
DROP POLICY IF EXISTS jlke_surat_previews_insert_policy ON storage.objects;
DROP POLICY IF EXISTS jlke_surat_previews_update_policy ON storage.objects;
DROP POLICY IF EXISTS jlke_surat_previews_delete_policy ON storage.objects;

CREATE POLICY jlke_surat_previews_read_policy ON storage.objects FOR SELECT USING (bucket_id = 'jlke_surat_previews');
CREATE POLICY jlke_surat_previews_insert_policy ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'jlke_surat_previews');
CREATE POLICY jlke_surat_previews_update_policy ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'jlke_surat_previews');
CREATE POLICY jlke_surat_previews_delete_policy ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'jlke_surat_previews');

-- Storage Policies for jlke_data_surat
DROP POLICY IF EXISTS jlke_data_surat_read_policy ON storage.objects;
DROP POLICY IF EXISTS jlke_data_surat_insert_policy ON storage.objects;
DROP POLICY IF EXISTS jlke_data_surat_update_policy ON storage.objects;
DROP POLICY IF EXISTS jlke_data_surat_delete_policy ON storage.objects;

CREATE POLICY jlke_data_surat_read_policy ON storage.objects FOR SELECT USING (bucket_id = 'jlke_data_surat');
CREATE POLICY jlke_data_surat_insert_policy ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'jlke_data_surat');
CREATE POLICY jlke_data_surat_update_policy ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'jlke_data_surat');
CREATE POLICY jlke_data_surat_delete_policy ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'jlke_data_surat');
