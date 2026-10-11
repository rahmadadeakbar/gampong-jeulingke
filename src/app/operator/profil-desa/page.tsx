'use client';
import { getUserAction } from '@/actions/auth.action';
import React, { useState, useEffect } from 'react';
import { Save, RefreshCw, Home, Loader2, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getProfilDesaDataAction, saveDesaDetailAction } from '@/actions/profildesa.action';
import Editor from 'react-simple-wysiwyg';

export default function OperatorProfilDesaPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<Record<string, string>>({
    sejarah: '',
    'batas-utara': '',
    'batas-selatan': '',
    'batas-barat': '',
    'batas-timur': '',
  });
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [imageFiles, setImageFiles] = useState<Record<string, File | null>>({});

  const fetchData = async () => {
    setLoading(true);
    try {
      const { success, detailData } = await getProfilDesaDataAction();
      if (!success) throw new Error("Gagal mengambil data");

      if (detailData) {
        const initialData: Record<string, string> = { ...data };
        const initialImageUrls: Record<string, string> = {};
        detailData.forEach((item: any) => {
          initialData[item.slug] = item.value || '';
          if (item.image) {
            initialImageUrls[item.slug] = item.image;
          }
        });
        setData(initialData);
        setImageUrls(initialImageUrls);
        setPreviewUrls(initialImageUrls);
      }
    } catch (error: any) {
      console.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setData({ ...data, [e.target.name]: e.target.value });
  };

  const handleEditorChange = (name: string, value: string) => {
    setData({ ...data, [name]: value });
  };

  const handleFileChange = (slug: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFiles({ ...imageFiles, [slug]: file });
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrls({ ...previewUrls, [slug]: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const renderImageUpload = (slug: string, label: string) => (
    <div className="mt-4 space-y-2">
      <label className="block text-sm font-medium text-gray-700">Gambar {label}</label>
      <div className="flex items-center gap-4">
        {previewUrls[slug] && (
          <img src={previewUrls[slug]} alt={`Preview ${slug}`} className="w-24 h-24 object-cover rounded-xl border border-gray-200" />
        )}
        <label className="cursor-pointer bg-white px-4 py-2 border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 flex items-center gap-2">
          <Upload size={16} />
          <span className="text-sm">Pilih Gambar</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFileChange(slug, e)}
          />
        </label>
      </div>
    </div>
  );

  const handleSync = () => {
    fetchData();
    alert('Data berhasil disinkronkan dari database...');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { user } = await getUserAction();
      await Promise.all(Object.keys(data).map(async slug => {
        const payload = {
          slug,
          title: slug.replace('-', ' ').toUpperCase(),
          value: data[slug],
          image: imageUrls[slug] || null,
          updated_by: user?.id,
          updated_at: new Date().toISOString()
        };

        let imageFormData: FormData | undefined;
        if (imageFiles[slug]) {
          imageFormData = new FormData();
          imageFormData.append('file', imageFiles[slug]!);
        }

        const { success, error } = await saveDesaDetailAction(payload, imageFormData);
        if (!success) throw new Error(error);
      }));
      alert("Profil desa berhasil disimpan!");
      fetchData();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="w-full bg-gray-50 min-h-screen pb-12">
      <header className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-12 text-white">
        <div className="mx-auto max-w-6xl flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Manajemen Profil Desa</h1>
            <p className="text-white/80">Kelola informasi profil desa Gampong Jeulingke</p>
          </div>
          <button onClick={() => router.push("/operator")} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-all">
            <Home size={20} />
          </button>
        </div>
      </header>

      <div className="container mx-auto max-w-6xl p-6 space-y-6">
        <button onClick={handleSync} className="flex items-center gap-2 bg-[#0f766e] text-white px-6 py-3 rounded-xl hover:bg-[#084d48] transition-colors shadow-md">
          <RefreshCw size={18} /> Refresh Data
        </button>

        {loading ? (
          <div className="text-center py-12 text-gray-500">Memuat data...</div>
        ) : (
          <form onSubmit={handleSave} className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 space-y-8">
            <div className="space-y-4">
              <label className="block text-lg font-bold text-gray-900">Sejarah Desa</label>
              <Editor
                value={data['sejarah'] || ''}
                onChange={(e) => handleEditorChange('sejarah', e.target.value)}
              />
              {renderImageUpload('sejarah', 'Sejarah Desa')}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block font-semibold text-gray-700">Batas Utara</label>
                <input name="batas-utara" value={data['batas-utara']} onChange={handleInputChange} className="w-full border-gray-200 border rounded-xl p-4 focus:ring-2 focus:ring-[#0f766e]" />
                {renderImageUpload('batas-utara', 'Batas Utara')}
              </div>
              <div className="space-y-2">
                <label className="block font-semibold text-gray-700">Batas Selatan</label>
                <input name="batas-selatan" value={data['batas-selatan']} onChange={handleInputChange} className="w-full border-gray-200 border rounded-xl p-4 focus:ring-2 focus:ring-[#0f766e]" />
                {renderImageUpload('batas-selatan', 'Batas Selatan')}
              </div>
              <div className="space-y-2">
                <label className="block font-semibold text-gray-700">Batas Barat</label>
                <input name="batas-barat" value={data['batas-barat']} onChange={handleInputChange} className="w-full border-gray-200 border rounded-xl p-4 focus:ring-2 focus:ring-[#0f766e]" />
                {renderImageUpload('batas-barat', 'Batas Barat')}
              </div>
              <div className="space-y-2">
                <label className="block font-semibold text-gray-700">Batas Timur</label>
                <input name="batas-timur" value={data['batas-timur']} onChange={handleInputChange} className="w-full border-gray-200 border rounded-xl p-4 focus:ring-2 focus:ring-[#0f766e]" />
                {renderImageUpload('batas-timur', 'Batas Timur')}
              </div>
            </div>

            <button type="submit" disabled={saving} className="flex items-center gap-2 bg-[#f59d31] text-white px-8 py-3 rounded-xl hover:bg-[#e08a20] transition-colors font-bold shadow-md disabled:opacity-50">
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} Simpan Perubahan
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
