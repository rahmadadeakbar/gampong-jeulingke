-- ==============================================================================
-- GAMPONG DIGITAL - MASTER SEEDER & SCHEMA FIX
-- ==============================================================================

-- 1. FIX SCHEMA: Bikin Tabel Aset dan Galeri yang hilang
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.jlke_assets_categories (
    id SERIAL PRIMARY KEY,
    kategori TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.jlke_assets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    digunakan DATE,
    is_active BOOLEAN DEFAULT true,
    category_id INTEGER REFERENCES public.jlke_assets_categories(id) ON DELETE SET NULL,
    title TEXT,
    quality INTEGER DEFAULT 100,
    image TEXT
);

CREATE TABLE IF NOT EXISTS public.jlke_galleries_categories (
    id SERIAL PRIMARY KEY,
    kategori TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.jlke_galleries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    tgl_keg DATE NOT NULL,
    is_active BOOLEAN DEFAULT true,
    category_id INTEGER REFERENCES public.jlke_galleries_categories(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    image TEXT NOT NULL
);

-- RLS Aset
ALTER TABLE public.jlke_assets_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jlke_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jlke_galleries_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jlke_galleries ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN 
  -- Policies for Assets
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'jlke_assets_categories_read_policy') THEN
      CREATE POLICY jlke_assets_categories_read_policy ON public.jlke_assets_categories FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'jlke_assets_read_policy') THEN
      CREATE POLICY jlke_assets_read_policy ON public.jlke_assets FOR SELECT USING (true);
  END IF;

  -- Policies for Galleries
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'jlke_galleries_categories_read_policy') THEN
      CREATE POLICY jlke_galleries_categories_read_policy ON public.jlke_galleries_categories FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'jlke_galleries_read_policy') THEN
      CREATE POLICY jlke_galleries_read_policy ON public.jlke_galleries FOR SELECT USING (true);
  END IF;
END $$;


-- ==============================================================================
-- 2. RESET DATA KONTEN LAMA (Kecuali Data Penduduk & Auth)
-- ==============================================================================
TRUNCATE TABLE 
  public.jlke_system, 
  public.jlke_layanan, 
  public.jlke_berita, 
  public.jlke_agenda, 
  public.jlke_pejabat, 
  public.jlke_assets_categories, 
  public.jlke_assets, 
  public.jlke_galleries_categories, 
  public.jlke_galleries, 
  public.jlke_master_surat, 
  public.jlke_laporan_keuangan 
RESTART IDENTITY CASCADE;


-- ==============================================================================
-- 3. SEEDING DATA DUMMY PROFESIONAL
-- ==============================================================================

-- A. KONFIGURASI SISTEM (jlke_system)
INSERT INTO public.jlke_system (slug, title, value) VALUES
('title', 'Nama Gampong', 'Gampong Jeulingke'),
('alamat', 'Alamat Kantor', 'Jl. Cendana Utama No. 4, Jeulingke, Kec. Syiah Kuala, Kota Banda Aceh, 23114'),
('telepon', 'Nomor Telepon', '(0651) 1234567'),
('email', 'Email Resmi', 'admin@jeulingke.desa.id');

-- B. LAYANAN DESA (jlke_layanan)
INSERT INTO public.jlke_layanan (title, description, gambar, link) VALUES
('Surat Keterangan', 'Layanan pembuatan berbagai macam surat keterangan seperti SKTM, Surat Domisili, dan Pengantar secara mandiri.', 'https://picsum.photos/id/180/400/300', '/layanan/surat-keterangan'),
('Pusat Pengaduan', 'Sampaikan aspirasi, laporan, atau pengaduan masalah di lingkungan Gampong secara langsung kepada perangkat desa.', 'https://picsum.photos/id/177/400/300', '/layanan/pengaduan'),
('Informasi Publik', 'Akses berbagai dokumen publik, laporan anggaran gampong, serta peraturan desa secara transparan.', 'https://picsum.photos/id/24/400/300', '/layanan/informasi'),
('Klinik Kesehatan', 'Jadwal pelayanan poskesdes, posyandu balita dan lansia terpadu tingkat gampong.', 'https://picsum.photos/id/306/400/300', '/layanan/kesehatan'),
('Perpustakaan Desa', 'Fasilitas perpustakaan dan ruang baca digital untuk anak-anak dan pemuda gampong.', 'https://picsum.photos/id/159/400/300', '/layanan/perpustakaan'),
('Sewa Fasilitas Umum', 'Layanan penyewaan gedung serbaguna dan lapangan olahraga untuk kegiatan masyarakat.', 'https://picsum.photos/id/274/400/300', '/layanan/sewa-fasilitas');

-- C. BERITA & PENGUMUMAN (jlke_berita)
INSERT INTO public.jlke_berita (title, description, gambar) VALUES
('Pelaksanaan Musrenbang Desa Tahun 2026', '<p>Pemerintah Gampong Jeulingke sukses melaksanakan Musyawarah Perencanaan Pembangunan (Musrenbang) tingkat desa. Acara ini dihadiri oleh tokoh masyarakat, Tuha Peuet, dan perwakilan pemuda untuk menyusun prioritas pembangunan gampong ke depan.</p>', 'https://picsum.photos/id/433/800/600'),
('Penyaluran BLT Dana Desa Tahap 3', '<p>Bantuan Langsung Tunai (BLT) Dana Desa tahap ke-3 resmi disalurkan kepada 150 Keluarga Penerima Manfaat (KPM) di balai desa. Diharapkan bantuan ini dapat meringankan beban ekonomi warga kurang mampu.</p>', 'https://picsum.photos/id/342/800/600'),
('Gotong Royong Bersihkan Saluran Drainase', '<p>Sebagai antisipasi musim hujan, warga dusun bergotong royong membersihkan saluran air utama. Geuchik Gampong mengapresiasi partisipasi aktif warga dalam menjaga lingkungan tetap bersih dan bebas banjir.</p>', 'https://picsum.photos/id/381/800/600'),
('Peringatan Hari Kemerdekaan RI ke-81', '<p>Kemeriahan perayaan HUT RI ke-81 di Gampong Jeulingke diwarnai dengan berbagai perlombaan menarik seperti panjat pinang, balap karung, dan tarik tambang yang diikuti seluruh lapisan warga.</p>', 'https://picsum.photos/id/392/800/600'),
('Program Penanaman 1000 Pohon', '<p>Pemuda gampong berkolaborasi dengan mahasiswa KKN menanam 1000 pohon produktif di sepanjang pinggiran sungai dan taman desa untuk program penghijauan.</p>', 'https://picsum.photos/id/28/800/600'),
('Sosialisasi Pencegahan Stunting', '<p>Kader PKK dan Posyandu mengadakan sosialisasi pentingnya gizi seimbang bagi ibu hamil dan balita untuk menekan angka stunting di Gampong.</p>', 'https://picsum.photos/id/177/800/600');

-- D. AGENDA DESA (jlke_agenda)
INSERT INTO public.jlke_agenda (title, deskripsi, date, interval, lokasi, image) VALUES
('Posyandu Balita & Lansia', 'Pemeriksaan kesehatan rutin untuk balita (imunisasi) dan lansia (cek tensi & gula darah).', '2026-10-15', '09:00 - 12:00', 'Polindes Gampong Jeulingke', 'https://picsum.photos/id/177/800/600'),
('Peringatan Maulid Nabi', 'Acara kenduri maulid bersama seluruh warga gampong dengan penceramah tamu dari Banda Aceh.', '2026-11-05', '08:00 - Selesai', 'Meunasah Jeulingke', 'https://picsum.photos/id/164/800/600'),
('Rapat Rutin Tuha Peuet', 'Rapat evaluasi bulanan kinerja aparatur desa dan penetapan qanun gampong baru.', '2026-10-25', '20:00 - 22:00', 'Kantor Keuchik', 'https://picsum.photos/id/180/800/600'),
('Turnamen Futsal Antar Dusun', 'Pembukaan piala bergilir Geuchik Cup 2026 untuk para pemuda gampong.', '2026-11-10', '16:00 - 18:00', 'Lapangan Serbaguna', 'https://picsum.photos/id/235/800/600');

-- E. PERANGKAT DESA / PEJABAT (jlke_pejabat)
INSERT INTO public.jlke_pejabat (slug, title, value, urut, photo) VALUES
('keuchik', 'Keuchik Gampong Jeulingke', 'H. ZULHAN HANAFIAH, S.Kom', 1, 'https://picsum.photos/id/338/400/400'),
('sekretaris', 'Sekretaris', 'MOCH. SYAUKI, SE, MM', 2, 'https://picsum.photos/id/349/400/400'),
('kasi-pemerintahan', 'Kasi Pemerintahan', 'MUHAMMAD IKBAL WIRZA', 3, 'https://picsum.photos/id/375/400/400'),
('kasi-kesejahteraan', 'Kasi Kesejahteraan', 'JANWAR, ST', 4, 'https://picsum.photos/id/350/400/400'),
('kasi-pelayanan', 'Kasi Pelayanan', 'SAHRUL AULIA R, A.Md', 5, 'https://picsum.photos/id/399/400/400'),
('kaur-keuangan', 'Kaur Keuangan', 'ALDI RIVANSYAH, S.Sos', 6, 'https://picsum.photos/id/453/400/400'),
('kaur-umum', 'Kaur Umum', 'AINAL MARDIAH', 7, 'https://picsum.photos/id/1025/400/400'),
('staf-keuangan', 'Staf', 'MALIKUN ULFA, SE', 8, 'https://picsum.photos/id/1024/400/400'),
('staf-umum', 'Staf', 'ERFINA OKTA N.', 9, 'https://picsum.photos/id/1026/400/400'),
('kadus-jeulingke-indah', 'Kadus Jeulingke Indah', 'RONALDI, SE', 10, 'https://picsum.photos/id/1009/400/400'),
('kadus-ujong-krueng', 'Kadus Ujong Krueng', 'EKKI PURNAMA, SE', 11, 'https://picsum.photos/id/1010/400/400'),
('kadus-rawa-bakti', 'Kadus Rawa Bakti', 'AZHARI Z, ST', 12, 'https://picsum.photos/id/1014/400/400'),
('kadus-rajawali', 'Kadus Rajawali', 'H. SUDIRMAN', 13, 'https://picsum.photos/id/1029/400/400'),
('kadus-lampoh-raya', 'Kadus Lampoh Raya', 'FAHRURRAZI', 14, 'https://picsum.photos/id/1033/400/400'),
('kadus-rawa-sakti', 'Kadus Rawa Sakti', 'MIRZA NANDA, S.PD', 15, 'https://picsum.photos/id/1038/400/400');

-- F. ASET & FASILITAS (jlke_assets_categories & jlke_assets)
INSERT INTO public.jlke_assets_categories (id, kategori) VALUES 
(1, 'Infrastruktur'), (2, 'Kendaraan Dinas'), (3, 'Fasilitas Umum'), (4, 'Peralatan Medis');

INSERT INTO public.jlke_assets (category_id, title, digunakan, quality, image) VALUES
(1, 'Meunasah Utama Gampong', '2010-05-01', 95, 'https://picsum.photos/id/164/800/600'),
(2, 'Ambulans Siaga Desa', '2022-01-10', 98, 'https://picsum.photos/id/183/800/600'),
(3, 'Lapangan Serbaguna (Futsal & Voli)', '2019-08-15', 90, 'https://picsum.photos/id/235/800/600'),
(1, 'Gedung Serbaguna (BUMDes)', '2021-03-12', 92, 'https://picsum.photos/id/274/800/600'),
(3, 'Taman Bermain Anak', '2023-06-01', 100, 'https://picsum.photos/id/301/800/600'),
(4, 'Tabung Oksigen & P3K Polindes', '2024-01-15', 99, 'https://picsum.photos/id/306/800/600');

-- G. GALERI FOTO (jlke_galleries_categories & jlke_galleries)
INSERT INTO public.jlke_galleries_categories (id, kategori) VALUES 
(1, 'Kegiatan Warga'), (2, 'Pembangunan'), (3, 'Acara Adat'), (4, 'Prestasi');

INSERT INTO public.jlke_galleries (category_id, title, description, tgl_keg, image) VALUES
(1, 'Lomba 17 Agustus', 'Kegiatan panjat pinang dan balap karung tingkat anak-anak.', '2026-08-17', 'https://picsum.photos/id/392/800/600'),
(2, 'Pembangunan Irigasi Sawah', 'Pengecoran saluran irigasi oleh swadaya masyarakat.', '2026-07-20', 'https://picsum.photos/id/109/800/600'),
(3, 'Kenduri Blang', 'Acara adat turun sawah memohon keberkahan panen.', '2026-05-10', 'https://picsum.photos/id/429/800/600'),
(1, 'Gotong Royong Massal', 'Pembersihan fasilitas umum pasca banjir ringan.', '2025-11-20', 'https://picsum.photos/id/381/800/600'),
(4, 'Juara 1 Lomba Desa Bersih', 'Penyerahan piala desa terbersih tingkat kecamatan.', '2025-10-05', 'https://picsum.photos/id/433/800/600'),
(2, 'Peresmian Polindes Baru', 'Gedung polindes baru yang dibiayai penuh oleh Dana Desa.', '2025-08-25', 'https://picsum.photos/id/274/800/600');

-- H. MASTER SURAT (jlke_master_surat)
-- Menyediakan 4 template surat standar
INSERT INTO public.jlke_master_surat (kode, title, description, header, keterangan, field, "full", is_warga, is_miskin, flag_aktif) VALUES
('SKU-001', 'Surat Keterangan Usaha (SKU)', 'Surat ini diterbitkan untuk menerangkan kepemilikan usaha warga untuk keperluan kredit atau bantuan UMKM.', 'PEMERINTAH KOTA BANDA ACEH\nKECAMATAN SYIAH KUALA\nGAMPONG JEULINGKE', 'Demikian Surat Keterangan Usaha ini diperbuat untuk dapat dipergunakan seperlunya.', '[{"id":"nama_usaha","label":"Nama Usaha","type":"text","required":true},{"id":"jenis_usaha","label":"Jenis Usaha","type":"text","required":true},{"id":"alamat_usaha","label":"Alamat Usaha","type":"textarea","required":true}]', '{"template": "standard"}', true, false, true),
('SKTM-002', 'Surat Keterangan Tidak Mampu (SKTM)', 'Surat untuk menerangkan status ekonomi warga kurang mampu, biasanya untuk keperluan pendidikan atau rumah sakit.', 'PEMERINTAH KOTA BANDA ACEH\nKECAMATAN SYIAH KUALA\nGAMPONG JEULINGKE', 'Demikian Surat Keterangan Tidak Mampu ini diperbuat agar dapat dipergunakan sebagaimana mestinya.', '[{"id":"keperluan","label":"Keperluan Pembuatan SKTM","type":"text","required":true}]', '{"template": "standard"}', true, true, true),
('SKD-003', 'Surat Keterangan Domisili', 'Surat untuk membuktikan tempat tinggal seseorang di gampong.', 'PEMERINTAH KOTA BANDA ACEH\nKECAMATAN SYIAH KUALA\nGAMPONG JEULINGKE', 'Surat domisili ini berlaku selama 6 (enam) bulan sejak tanggal diterbitkan.', '[{"id":"lama_tinggal","label":"Lama Tinggal (Tahun)","type":"number","required":true}]', '{"template": "standard"}', true, false, true),
('SKBD-004', 'Surat Keterangan Belum Menikah', 'Surat keterangan riwayat status pernikahan warga.', 'PEMERINTAH KOTA BANDA ACEH\nKECAMATAN SYIAH KUALA\nGAMPONG JEULINGKE', 'Demikian keterangan ini diperbuat dengan sebenarnya untuk keperluan pengurusan administrasi.', '[{"id":"tujuan","label":"Tujuan Pembuatan","type":"text","required":true}]', '{"template": "standard"}', true, false, true);

-- I. LAPORAN KEUANGAN (jlke_laporan_keuangan)
INSERT INTO public.jlke_laporan_keuangan (title, file, seri, description) VALUES
('Laporan APBG 2026', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'LK-2026-01', 'Laporan Realisasi APBG (Anggaran Pendapatan dan Belanja Gampong) Tahun 2026.'),
('Laporan APBG 2025', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'LK-2025-12', 'Laporan Pertanggungjawaban Akhir Tahun Anggaran 2025.'),
('Laporan APBG 2024', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'LK-2024-12', 'Laporan Pertanggungjawaban Akhir Tahun Anggaran 2024.');


-- ==============================================================================
-- 4. FORCE SCHEMA CACHE RELOAD
-- ==============================================================================
NOTIFY pgrst, 'reload schema';
