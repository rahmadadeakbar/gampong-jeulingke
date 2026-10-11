'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Save, Settings, Loader2 } from 'lucide-react';
import Editor from 'react-simple-wysiwyg';
import { getUserAction } from '@/actions/auth.action';
import { uploadSystemImageAction, getSystemConfigAction, updateSystemConfigAction } from '@/actions/system.action';
import { systemInfoFields as fields } from '@/data/constants/operator-config';

export default function DetailInformasiPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, File>>({});
  const [isMounted, setIsMounted] = useState(false);


  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await getSystemConfigAction();
      if (res.success && res.data) {
        const initialData: Record<string, string> = {};
        // the returned data is a map { slug: { title, value } }
        Object.entries(res.data).forEach(([slug, item]: [string, any]) => {
          initialData[slug] = item.value || '';
        });
        setFormData(initialData);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setIsMounted(true);
    fetchData();
  }, []);

  if (!isMounted) {
    return null;
  }

  const handleChange = (slug: string, value: string) => {
    setFormData(prev => ({ ...prev, [slug]: value }));
  };

  const handleFileChange = (slug: string, file: File | null) => {
    if (file) {
      setFiles(prev => ({ ...prev, [slug]: file }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { user, error: authError } = await getUserAction();
      if (authError || !user) throw new Error("Silakan login kembali");

      let updatedFormData = { ...formData };

      // Process file uploads
      for (const slug of Object.keys(files)) {
        const file = files[slug];
        
        const uploadFormData = new FormData();
        uploadFormData.append('slug', slug);
        uploadFormData.append('file', file);
        
        const res = await uploadSystemImageAction(uploadFormData);

        if (!res.success || !res.url) {
          throw new Error(`Gagal mengunggah ${slug}: ${res.error}`);
        }

        updatedFormData[slug] = res.url;
      }

      const updates = Object.keys(updatedFormData).map(slug => ({
        slug,
        title: fields.find(f => f.slug === slug)?.label || slug,
        value: updatedFormData[slug]
      }));

      const res = await updateSystemConfigAction(user.id, updates);

      if (!res.success) throw new Error(res.error || "Gagal menyimpan pengaturan");
      
      alert("Pengaturan berhasil disimpan!");
    } catch (error: any) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0f766e] to-[#084d48] px-6 py-10 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                <Settings size={28} className="text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold font-sans">Detail Informasi Sistem</h1>
                <p className="text-white/80 text-sm">Pengaturan data global gampong</p>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-3">
              <button 
                onClick={handleSave}
                disabled={saving || loading}
                className="inline-flex items-center gap-2 rounded-lg bg-white text-[#0f766e] px-5 py-2.5 text-sm font-bold shadow-md hover:bg-gray-100 transition-all disabled:opacity-50"
              >
                {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} 
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="mx-auto max-w-7xl px-6 py-8 sm:px-8 lg:px-12">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden p-6 md:p-8">
          {loading ? (
            <div className="text-center py-12 text-gray-500">Memuat data...</div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {fields.map(field => (
                  <div key={field.slug} className={field.type === 'textarea' ? 'col-span-1 md:col-span-2' : ''}>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {field.label} <span className="text-gray-400 font-normal text-xs ml-1">(slug: {field.slug})</span>
                    </label>
                    {field.type === 'html' ? (
                      <Editor 
                        value={formData[field.slug] || ''} 
                        onChange={e => handleChange(field.slug, e.target.value)} 
                      />
                    ) : field.type === 'textarea' ? (
                      <textarea
                        value={formData[field.slug] || ''}
                        onChange={e => handleChange(field.slug, e.target.value)}
                        rows={3}
                        className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e] focus:outline-none transition-all"
                      />
                    ) : field.type === 'file' ? (
                      <div>
                        {formData[field.slug] && !files[field.slug] && (
                          <div className="mb-2">
                            <img src={formData[field.slug]} alt={field.label} className="h-16 rounded object-cover border border-gray-200" />
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={e => handleFileChange(field.slug, e.target.files?.[0] || null)}
                          className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#0f766e]/10 file:text-[#0f766e] hover:file:bg-[#0f766e]/20"
                        />
                      </div>
                    ) : (
                      <input
                        type={field.type}
                        value={formData[field.slug] || ''}
                        onChange={e => handleChange(field.slug, e.target.value)}
                        className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e] focus:outline-none transition-all"
                      />
                    )}
                  </div>
                ))}
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
