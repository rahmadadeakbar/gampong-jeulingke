'use client';
import { getUserAction } from '@/actions/auth.action';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Home, Calendar, Plus, Trash2, Save, X, ArrowLeft, Loader2, Image as ImageIcon, Edit } from 'lucide-react';
import dynamic from 'next/dynamic';

const JoditEditor = dynamic(() => import('jodit-react'), { ssr: false });

import { getAllAgendaAction, saveAgendaAction, deleteAgendaAction } from '@/actions/agenda.action';

interface AgendaItem {
  uid: string;
  title: string;
  deskripsi: string;
  date: string;
  interval: string;
  lokasi: string;
  image: string | null;
}

export default function OperatorAgendaPage() {
  const [items, setItems] = useState<AgendaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [editForm, setEditForm] = useState<Partial<AgendaItem>>({});
  const [file, setFile] = useState<File | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data, success, error } = await getAllAgendaAction();
        
      if (!success) throw new Error(error);
      setItems(data || []);
    } catch (error: any) {
      console.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDelete = async (uid: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus agenda ini?')) {
      try {
        const { success, error } = await deleteAgendaAction(uid);
        if (!success) throw new Error(error);
        setItems(prev => prev.filter(i => i.uid !== uid));
      } catch (error: any) {
        alert('Gagal menghapus: ' + error.message);
      }
    }
  };

  const handleSaveNew = async () => {
    if (!editForm.title || !editForm.date) return alert('Judul dan Tanggal Wajib diisi');
    
    setSaving(true);
    try {
      const { user } = await getUserAction();

      const newAgenda = {
        uid: editForm.uid,
        title: editForm.title,
        deskripsi: editForm.deskripsi || '',
        date: editForm.date,
        interval: editForm.interval || '',
        lokasi: editForm.lokasi || '',
        created_by: user?.id,
        updated_by: user?.id
      };
      
      let imageFormData: FormData | undefined;
      if (file) {
        imageFormData = new FormData();
        imageFormData.append('file', file);
      }

      const { success, error } = await saveAgendaAction(newAgenda, imageFormData);
      if (!success) throw new Error(error);
      
      fetchData();
      setIsAdding(false);
      setEditForm({});
      setFile(null);
    } catch (error: any) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="w-full bg-gray-50 min-h-screen pb-20">
      <header className="bg-gradient-to-r from-[#0f766e] to-[#084d48] px-6 py-8 sm:px-8 lg:px-12 shadow-md">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-4 text-white">
            <div className="p-3 bg-white/20 rounded-lg">
              <Calendar size={24} />
            </div>
            <div>
              <p className="text-xs font-semibold text-white/80 tracking-widest uppercase">Operator CMS</p>
              <h1 className="text-2xl sm:text-3xl font-bold">Manajemen Agenda Desa</h1>
            </div>
          </div>
        </div>
      </header>

      <nav className="border-b border-gray-200 bg-white px-6 py-4 sm:px-8 lg:px-12 mb-8">
        <div className="mx-auto max-w-6xl flex items-center justify-between">
          
          <button 
            onClick={() => { setIsAdding(true); setEditForm({}); setFile(null); }}
            className="flex items-center gap-2 px-4 py-2 bg-[#0f766e] hover:bg-[#084d48] text-white rounded-lg text-sm font-semibold transition-all shadow-sm"
          >
            <Plus size={16} />
            Tambah Agenda
          </button>
        </div>
      </nav>

      <section className="px-6 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            {isAdding && (
              <div className="p-6 border-b border-[#0f766e]/20 bg-[#0f766e]/5">
                <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <Plus size={20} className="text-[#0f766e]" /> {editForm.uid ? 'Edit Agenda' : 'Tambah Agenda Baru'}
                </h3>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4 mb-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Judul Kegiatan</label>
                    <input autoFocus type="text" value={editForm.title || ''} onChange={e => setEditForm({...editForm, title: e.target.value})} className="w-full text-sm rounded-xl border border-gray-300 p-3 focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 outline-none transition-all shadow-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Tanggal (Mis: 10 Mei 2026)</label>
                    <input type="text" value={editForm.date || ''} onChange={e => setEditForm({...editForm, date: e.target.value})} className="w-full text-sm rounded-xl border border-gray-300 p-3 focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 outline-none transition-all shadow-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Waktu (Interval)</label>
                    <input type="text" value={editForm.interval || ''} onChange={e => setEditForm({...editForm, interval: e.target.value})} className="w-full text-sm rounded-xl border border-gray-300 p-3 focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 outline-none transition-all shadow-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Lokasi / Tempat</label>
                    <input type="text" value={editForm.lokasi || ''} onChange={e => setEditForm({...editForm, lokasi: e.target.value})} className="w-full text-sm rounded-xl border border-gray-300 p-3 focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 outline-none transition-all shadow-sm" />
                  </div>
                </div>
                
                <div className="mb-5 space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Deskripsi Agenda</label>
                  <div className="bg-white rounded-xl border border-gray-300 overflow-hidden shadow-sm">
                    <JoditEditor
                      value={editForm.deskripsi || ''}
                      config={{
                        readonly: false,
                        height: 350,
                        placeholder: 'Tuliskan deskripsi lengkap mengenai agenda di sini...',
                        toolbarButtonSize: 'small'
                      }}
                      onBlur={(newContent) => setEditForm({...editForm, deskripsi: newContent})}
                    />
                  </div>
                </div>

                <div className="mb-6 space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Gambar Brosur/Poster (Opsional)</label>
                  {editForm.image && !file && (
                    <div className="mb-3">
                      <img src={editForm.image} alt="Preview" className="h-24 rounded-lg object-cover border border-gray-200 shadow-sm" />
                    </div>
                  )}
                  <input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] || null)} className="w-full text-sm rounded-xl border border-gray-300 p-2 focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 outline-none bg-white file:mr-4 file:py-2.5 file:px-5 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#0f766e]/10 file:text-[#0f766e] hover:file:bg-[#0f766e]/20 transition-all shadow-sm cursor-pointer" />
                </div>
                
                <div className="flex gap-3 pt-2">
                  <button onClick={handleSaveNew} disabled={saving} className="px-6 py-2.5 bg-[#0f766e] text-white text-sm font-bold rounded-xl flex items-center gap-2 hover:bg-[#084d48] transition-all shadow-md shadow-[#0f766e]/20 disabled:opacity-50 hover:-translate-y-0.5">
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Simpan Agenda
                  </button>
                  <button onClick={() => setIsAdding(false)} className="px-6 py-2.5 bg-white border border-gray-300 text-gray-700 text-sm font-bold rounded-xl flex items-center gap-2 hover:bg-gray-50 transition-all shadow-sm hover:-translate-y-0.5"><X size={16} /> Batal</button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-50 text-xs uppercase text-gray-700 border-b">
                  <tr>
                    <th className="px-6 py-4 font-bold">Gambar</th>
                    <th className="px-6 py-4 font-bold">Kegiatan</th>
                    <th className="px-6 py-4 font-bold">Waktu & Tempat</th>
                    <th className="px-6 py-4 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {loading ? (
                    <tr><td colSpan={4} className="text-center py-8">Memuat data...</td></tr>
                  ) : items.length === 0 ? (
                    <tr><td colSpan={4} className="text-center py-8">Belum ada agenda</td></tr>
                  ) : (
                    items.map((item) => (
                      <tr key={item.uid} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                            {item.image ? (
                                <img src={item.image} alt="Agenda" className="w-16 h-16 object-cover rounded" />
                            ) : (
                                <div className="w-16 h-16 bg-gray-100 flex items-center justify-center rounded text-gray-400">
                                    <ImageIcon size={24} />
                                </div>
                            )}
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-bold text-gray-900 mb-1">{item.title}</p>
                          <p className="text-xs text-gray-500 line-clamp-2 max-w-sm">{item.deskripsi}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-xs font-semibold text-[#0f766e]">{item.date}</p>
                          <p className="text-xs text-gray-500">{item.interval}</p>
                          <p className="text-xs text-gray-500 mt-1">{item.lokasi}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex justify-end gap-2">
                            <button onClick={() => { setEditForm(item); setIsAdding(true); setFile(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="p-2 text-blue-600 hover:bg-blue-50 hover:text-blue-700 rounded-lg transition-colors border border-transparent hover:border-blue-100 shadow-sm" title="Edit Agenda">
                              <Edit size={16} />
                            </button>
                            <button onClick={() => handleDelete(item.uid)} className="p-2 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-lg transition-colors border border-transparent hover:border-red-100 shadow-sm" title="Hapus">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
