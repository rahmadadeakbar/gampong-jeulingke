'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { ArrowLeft, Save, Loader2, Plus, Edit, Trash2, X, FileText } from 'lucide-react';
import { getAllBeritaAction, saveBeritaAction, deleteBeritaAction } from '@/actions/berita.action';

const JoditEditor = dynamic(() => import('jodit-react'), { ssr: false });

export default function BeritaPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  
  const [formState, setFormState] = useState({
    id: null as number | null,
    title: '',
    description: '',
    gambar: '',
    video_link: ''
  });
  const [tempIgLink, setTempIgLink] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: beritaData, success, error } = await getAllBeritaAction();
      if (!success) throw new Error(error);
      setData(beritaData || []);
    } catch (error: any) {
      console.error(error);
      alert("Gagal memuat data: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setIsMounted(true);
    fetchData();
  }, []);

  if (!isMounted) return null;

  const handleOpenModal = (item?: any) => {
    if (item) {
      setFormState({
        id: item.id,
        title: item.title || '',
        description: item.description || '',
        gambar: item.gambar || '',
        video_link: item.video_link || ''
      });
    } else {
      setFormState({ id: null, title: '', description: '', gambar: '', video_link: '' });
    }
    setFile(null);
    setTempIgLink('');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setFormState({ id: null, title: '', description: '', gambar: '', video_link: '' });
    setFile(null);
    setTempIgLink('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      let imageFormData: FormData | undefined;

      if (file) {
        imageFormData = new FormData();
        imageFormData.append('file', file);
      }

      const payload: any = {
        title: formState.title,
        description: formState.description,
        gambar: formState.gambar,
        video_link: formState.video_link,
        updated_at: new Date().toISOString()
      };

      if (formState.id) {
        payload.id = formState.id;
      }

      const { success, error } = await saveBeritaAction(payload, imageFormData);
      if (!success) throw new Error(error);

      handleCloseModal();
      fetchData();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus berita ini?")) return;
    
    try {
      const { success, error } = await deleteBeritaAction(id);
      if (!success) throw new Error(error);
      
      fetchData();
    } catch (error: any) {
      alert("Gagal menghapus data: " + error.message);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      <header className="bg-gradient-to-r from-[#0f766e] to-[#084d48] px-6 py-10 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                <FileText size={28} className="text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold font-sans">Manajemen Berita</h1>
                <p className="text-white/80 text-sm">Kelola berita dan pengumuman desa</p>
              </div>
            </div>
            
            <button 
              onClick={() => handleOpenModal()}
              className="inline-flex items-center gap-2 rounded-lg bg-white text-[#0f766e] px-5 py-2.5 text-sm font-bold shadow-md hover:bg-gray-100 transition-all"
            >
              <Plus size={18} /> Tambah Berita
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8 sm:px-8 lg:px-12">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="text-center py-12 text-gray-500">Memuat data...</div>
          ) : data.length === 0 ? (
            <div className="text-center py-12 text-gray-500">Belum ada berita yang ditambahkan.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-50 text-gray-700">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Gambar</th>
                    <th className="px-6 py-4 font-semibold">Judul</th>
                    <th className="px-6 py-4 font-semibold">Deskripsi</th>
                    <th className="px-6 py-4 font-semibold">Video</th>
                    <th className="px-6 py-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-4">
                        {item.gambar ? (
                          <img src={item.gambar} alt={item.title} className="h-12 w-12 object-cover rounded-md border" />
                        ) : (
                          <div className="h-12 w-12 bg-gray-100 rounded-md border flex items-center justify-center text-xs text-gray-400">No Img</div>
                        )}
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-900">{item.title}</td>
                      <td className="px-6 py-4 truncate max-w-xs">{item.description}</td>
                      <td className="px-6 py-4">
                        {item.video_link ? (
                          <a href={item.video_link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline text-xs">Ada Video</a>
                        ) : '-'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => handleOpenModal(item)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                            <Edit size={16} />
                          </button>
                          <button onClick={() => handleDelete(item.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal CRUD */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-800">{formState.id ? 'Edit Berita' : 'Tambah Berita'}</h2>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Judul Berita</label>
                <input 
                  type="text" 
                  required
                  value={formState.title}
                  onChange={(e) => setFormState({...formState, title: e.target.value})}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e] outline-none" 
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi / Konten</label>
                <div className="bg-white rounded-lg border border-gray-300 overflow-hidden">
                  <JoditEditor
                    value={formState.description}
                    config={{
                      readonly: false,
                      height: 450,
                      placeholder: 'Tuliskan isi berita atau pengumuman di sini...',
                      toolbarButtonSize: 'small'
                    }}
                    onBlur={(newContent) => setFormState({...formState, description: newContent})}
                  />
                </div>
                {/* Spacer to prevent overlapping with bottom bar */}
                <div className="h-10 mt-2"></div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Link Video (Opsional)</label>
                <div className="flex gap-2">
                  <input 
                    type="url" 
                    value={formState.video_link}
                    onChange={(e) => setFormState({...formState, video_link: e.target.value})}
                    className="flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e] outline-none" 
                    placeholder="https://youtube.com/..."
                  />
                  {formState.video_link && formState.video_link.includes('youtu') && (
                    <button
                      type="button"
                      onClick={() => {
                        const getYoutubeEmbedUrl = (url: string) => {
                          const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
                          const match = url.match(regExp);
                          return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
                        };
                        const embedUrl = getYoutubeEmbedUrl(formState.video_link);
                        if (embedUrl) {
                          const iframeHtml = `<div style="text-align:center;"><iframe width="560" height="315" src="${embedUrl}" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div><p><br></p>`;
                          setFormState({ ...formState, description: formState.description + iframeHtml, video_link: '' });
                        }
                      }}
                      className="px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 font-medium rounded-lg text-sm border border-blue-200 transition-colors whitespace-nowrap"
                      title="Masukkan video ini ke dalam isi berita"
                    >
                      Sisipkan ke Konten
                    </button>
                  )}
                </div>
                {formState.video_link && (() => {
                  const getYoutubeEmbedUrl = (url: string) => {
                    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
                    const match = url.match(regExp);
                    return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
                  };
                  const embedUrl = getYoutubeEmbedUrl(formState.video_link);
                  if (embedUrl) {
                    return (
                      <div className="mt-3 relative w-full sm:w-1/2 overflow-hidden rounded-lg shadow-sm border border-gray-200 aspect-video bg-black">
                        <iframe 
                          src={embedUrl} 
                          className="absolute top-0 left-0 w-full h-full"
                          allowFullScreen
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        />
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Embed Instagram (Opsional)</label>
                <div className="flex gap-2">
                  <input 
                    type="url" 
                    value={tempIgLink}
                    onChange={(e) => setTempIgLink(e.target.value)}
                    className="flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e] outline-none" 
                    placeholder="https://www.instagram.com/p/..."
                  />
                  {tempIgLink && tempIgLink.includes('instagram.com') && (
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const urlObj = new URL(tempIgLink);
                          const cleanPath = urlObj.pathname.endsWith('/') ? urlObj.pathname : urlObj.pathname + '/';
                          const embedUrl = urlObj.origin + cleanPath + 'embed';
                          const iframeHtml = `<div style="text-align:center;"><iframe src="${embedUrl}" width="400" height="480" frameborder="0" scrolling="no" allowtransparency="true"></iframe></div><p><br></p>`;
                          setFormState({ ...formState, description: formState.description + iframeHtml });
                          setTempIgLink('');
                        } catch(e) {}
                      }}
                      className="px-4 py-2 bg-pink-50 text-pink-600 hover:bg-pink-100 font-medium rounded-lg text-sm border border-pink-200 transition-colors whitespace-nowrap"
                      title="Masukkan konten Instagram ini ke dalam isi berita"
                    >
                      Sisipkan ke Konten
                    </button>
                  )}
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gambar/Banner</label>
                {formState.gambar && !file && (
                  <img src={formState.gambar} alt="Preview" className="h-24 rounded object-cover mb-2 border" />
                )}
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#0f766e]/10 file:text-[#0f766e] hover:file:bg-[#0f766e]/20" 
                />
              </div>
              
              <div className="pt-4 flex justify-end gap-3 sticky bottom-0 bg-white border-t mt-4 -mx-6 px-6 py-4 border-gray-100">
                <button 
                  type="button" 
                  onClick={handleCloseModal}
                  className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0f766e] hover:bg-[#084d48] rounded-lg transition-colors disabled:opacity-50"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {formState.id ? 'Simpan Perubahan' : 'Tambahkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
