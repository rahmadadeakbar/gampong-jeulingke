'use client';
import { getUserAction } from '@/actions/auth.action';
import React, { useState, useEffect } from 'react';
import { Save, Plus, Trash2, Home, Loader2, ArrowLeft, Image as ImageIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getAllPejabatAction, savePejabatAction, deletePejabatAction } from '@/actions/pejabat.action';
import Link from 'next/link';

interface Pejabat {
  id: string;
  slug: string;
  title: string;
  value: string;
  photo: string | null;
  isNew?: boolean;
  urut?: number;
}

const PROTECTED_SLUGS = ['keuchik', 'sekretaris', 'operator'];

export default function OperatorPejabatPage() {
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pejabatList, setPejabatList] = useState<Pejabat[]>([]);
  const [files, setFiles] = useState<Record<string, File>>({});

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data, success, error } = await getAllPejabatAction();
      if (!success) throw new Error(error);
      setPejabatList((data || []).sort((a: any, b: any) => (a.urut || 0) - (b.urut || 0)));
    } catch (error: any) {
      console.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setIsClient(true);
    fetchData();
  }, []);

  const handleChange = (id: string, field: keyof Pejabat, value: string) => {
    setPejabatList(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const handleFileChange = (id: string, file: File | null) => {
    if (file) {
      setFiles(prev => ({ ...prev, [id]: file }));
    }
  };

  const handleAdd = () => {
    const newId = `new-${Date.now()}`;
    setPejabatList([
      ...pejabatList,
      { id: newId, slug: `jabatan-${Date.now()}`, title: '', value: '', photo: null, urut: 0, isNew: true }
    ]);
  };

  const handleDelete = async (id: string, slug: string) => {
    if (PROTECTED_SLUGS.includes(slug)) {
      alert('Data ini merupakan jabatan sistem dan tidak dapat dihapus.');
      return;
    }
    if (confirm('Yakin ingin menghapus data pejabat ini?')) {
      if (id.startsWith('new-')) {
        setPejabatList(prev => prev.filter(p => p.id !== id));
        return;
      }

      try {
        const { success, error } = await deletePejabatAction(slug);
        if (!success) throw new Error(error);
        setPejabatList(prev => prev.filter(p => p.id !== id));
      } catch (error: any) {
        alert('Gagal menghapus: ' + error.message);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { user } = await getUserAction();

      await Promise.all(pejabatList.map(async p => {
        let imageFormData: FormData | undefined;
        if (files[p.id]) {
          imageFormData = new FormData();
          imageFormData.append('file', files[p.id]);
        }

        const payload = {
          slug: p.slug,
          title: p.title,
          value: p.value,
          urut: p.urut,
          photo: p.photo,
          updated_by: user?.id,
          updated_at: new Date().toISOString()
        };

        const { success, error } = await savePejabatAction(payload, imageFormData);
        if (!success) throw new Error(error);
      }));
      alert("Data pejabat berhasil disimpan!");
      setFiles({});
      fetchData();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  if (!isClient) return null;

  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      <header className="bg-gradient-to-r from-[#0f766e] to-[#084d48] px-6 py-10 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold font-sans">Pejabat Desa</h1>
              <p className="text-white/80 text-sm mt-1">Manajemen aparatur dan staf pemerintahan desa</p>
            </div>
            <button
              onClick={handleSave}
              disabled={saving || loading}
              className="flex items-center gap-2 rounded-lg bg-white text-[#0f766e] px-5 py-2.5 text-sm font-bold shadow-md hover:bg-gray-100 transition-all disabled:opacity-50"
            >
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} Simpan
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8 sm:px-8 lg:px-12 space-y-6">
        <button onClick={handleAdd} className="flex items-center gap-2 bg-[#0f766e] text-white px-5 py-2.5 rounded-lg hover:bg-[#084d48] transition-colors shadow-sm font-medium">
          <Plus size={18} /> Tambah Pejabat
        </button>

        {loading ? (
          <div className="text-center py-12 text-gray-500">Memuat data...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pejabatList.map((pejabat) => (
              <div key={pejabat.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col relative overflow-hidden">
                {PROTECTED_SLUGS.includes(pejabat.slug) && (
                  <div className="absolute top-0 right-0 bg-[#f59d31] text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">
                    Sistem
                  </div>
                )}

                <div className="flex items-center gap-4 mb-4">
                  <div className="w-16 h-16 rounded-full bg-gray-100 border-2 border-gray-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                    {files[pejabat.id] ? (
                      <img src={URL.createObjectURL(files[pejabat.id])} alt="preview" className="w-full h-full object-cover" />
                    ) : pejabat.photo ? (
                      <img src={pejabat.photo} alt={pejabat.title} className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="text-gray-400 w-8 h-8" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Unggah Foto Baru</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => handleFileChange(pejabat.id, e.target.files?.[0] || null)}
                      className="w-full text-xs text-gray-500 file:mr-2 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:bg-[#0f766e]/10 file:text-[#0f766e] hover:file:bg-[#0f766e]/20"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Nama Pejabat / NIP</label>
                    <input
                      value={pejabat.value}
                      onChange={e => handleChange(pejabat.id, 'value', e.target.value)}
                      placeholder="Cth: Ahmad Fauzi"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Jabatan / Jabatan Lengkap</label>
                    <input
                      value={pejabat.title}
                      onChange={e => handleChange(pejabat.id, 'title', e.target.value)}
                      placeholder="Cth: Kepala Desa"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Nomor Urut</label>
                    <input
                      type="number"
                      value={pejabat.urut ?? ''}
                      onChange={e => handleChange(pejabat.id, 'urut', e.target.value)}
                      placeholder="Cth: 1"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Slug (ID Unik)</label>
                    <input
                      value={pejabat.slug}
                      onChange={e => handleChange(pejabat.id, 'slug', e.target.value)}
                      disabled={PROTECTED_SLUGS.includes(pejabat.slug)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none bg-gray-50 disabled:text-gray-400"
                    />
                  </div>
                </div>

                {!PROTECTED_SLUGS.includes(pejabat.slug) && (
                  <button
                    onClick={() => handleDelete(pejabat.id, pejabat.slug)}
                    className="mt-4 flex items-center justify-center gap-2 w-full py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 text-sm font-medium transition-colors"
                  >
                    <Trash2 size={16} /> Hapus
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
