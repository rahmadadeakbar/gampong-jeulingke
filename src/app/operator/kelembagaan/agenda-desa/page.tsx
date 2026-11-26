'use client';

import { getUserAction } from '@/actions/auth.action';
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Plus,
  Trash2,
  Save,
  X,
  Loader2,
  Image as ImageIcon,
  Edit,
  Globe,
  Lock,
  EyeOff,
  Eye,
  CheckCircle2,
  Filter,
  Search,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import {
  getAllAgendaAction,
  saveAgendaAction,
  deleteAgendaAction,
  togglePublishAgendaAction,
} from '@/actions/agenda.action';
import { isAgendaPublished, cleanAgendaDescription } from '@/lib/formatters';

const JoditEditor = dynamic(() => import('jodit-react'), { ssr: false });

interface AgendaItem {
  uid: string;
  title: string;
  deskripsi: string;
  date: string;
  interval: string;
  lokasi: string;
  image: string | null;
  is_published?: boolean;
  status?: string;
  created_at?: string;
}

export default function OperatorAgendaPage() {
  const [items, setItems] = useState<AgendaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingUid, setTogglingUid] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editForm, setEditForm] = useState<Partial<AgendaItem>>({});
  const [file, setFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState<'semua' | 'published' | 'unpublished'>('semua');
  const [searchQuery, setSearchQuery] = useState('');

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
        setItems((prev) => prev.filter((i) => i.uid !== uid));
      } catch (error: any) {
        alert('Gagal menghapus: ' + error.message);
      }
    }
  };

  const handleTogglePublish = async (uid: string, currentPublished: boolean) => {
    const nextPublished = !currentPublished;
    setTogglingUid(uid);

    // Optimistic state update
    setItems((prev) =>
      prev.map((i) =>
        i.uid === uid
          ? {
              ...i,
              is_published: nextPublished,
              status: nextPublished ? 'published' : 'unpublished',
            }
          : i
      )
    );

    try {
      const { success, error } = await togglePublishAgendaAction(uid, nextPublished);
      if (!success) throw new Error(error);
    } catch (error: any) {
      alert('Gagal mengubah status publikasi: ' + error.message);
      fetchData(); // Rollback jika gagal
    } finally {
      setTogglingUid(null);
    }
  };

  const handleSaveNew = async () => {
    if (!editForm.title || !editForm.date) return alert('Judul dan Tanggal Wajib diisi');

    setSaving(true);
    try {
      const { user } = await getUserAction();
      const isPub = editForm.is_published !== false;

      const newAgenda = {
        uid: editForm.uid,
        title: editForm.title,
        deskripsi: editForm.deskripsi || '',
        date: editForm.date,
        interval: editForm.interval || '',
        lokasi: editForm.lokasi || '',
        is_published: isPub,
        status: isPub ? 'published' : 'unpublished',
        created_by: user?.id,
        updated_by: user?.id,
      };

      let imageFormData: FormData | undefined;
      if (file) {
        imageFormData = new FormData();
        imageFormData.append('file', file);
      }

      const { success, error } = await saveAgendaAction(newAgenda, imageFormData);
      if (!success) throw new Error(error);

      await fetchData();
      setIsAdding(false);
      setEditForm({});
      setFile(null);
    } catch (error: any) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  // Hitung jumlah status
  const counts = useMemo(() => {
    let published = 0;
    let unpublished = 0;
    items.forEach((item) => {
      if (isAgendaPublished(item)) published++;
      else unpublished++;
    });
    return { all: items.length, published, unpublished };
  }, [items]);

  // Filter daftar agenda berdasarkan tab dan query pencarian
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const published = isAgendaPublished(item);
      if (activeTab === 'published' && !published) return false;
      if (activeTab === 'unpublished' && published) return false;

      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.title?.toLowerCase().includes(q) ||
        item.lokasi?.toLowerCase().includes(q) ||
        item.date?.toLowerCase().includes(q) ||
        item.deskripsi?.toLowerCase().includes(q)
      );
    });
  }, [items, activeTab, searchQuery]);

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
              <p className="text-xs text-white/70 mt-1">
                Atur publikasi agenda desa di Beranda publik atau simpan sebagai agenda internal perangkat desa.
              </p>
            </div>
          </div>
        </div>
      </header>

      <nav className="border-b border-gray-200 bg-white px-6 py-4 sm:px-8 lg:px-12 mb-8">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          {/* Tab Filter Status */}
          <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('semua')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'semua' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Semua ({counts.all})
            </button>
            <button
              onClick={() => setActiveTab('published')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'published'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-gray-600 hover:text-emerald-700'
              }`}
            >
              <Globe size={13} />
              <span>Publik di Beranda ({counts.published})</span>
            </button>
            <button
              onClick={() => setActiveTab('unpublished')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'unpublished'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-gray-600 hover:text-amber-700'
              }`}
            >
              <Lock size={13} />
              <span>Internal Perangkat ({counts.unpublished})</span>
            </button>
          </div>

          <button
            onClick={() => {
              setIsAdding(true);
              setEditForm({ is_published: true });
              setFile(null);
            }}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-[#0f766e] hover:bg-[#084d48] text-white rounded-lg text-sm font-semibold transition-all shadow-sm"
          >
            <Plus size={16} />
            Tambah Agenda
          </button>
        </div>
      </nav>

      <section className="px-6 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl">
          {/* Form Tambah/Edit */}
          {isAdding && (
            <div className="bg-white rounded-2xl border border-[#0f766e]/30 shadow-md overflow-hidden mb-8 p-6 bg-gradient-to-b from-teal-50/20 to-white">
              <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2 border-b pb-3">
                <Plus size={20} className="text-[#0f766e]" />
                {editForm.uid ? 'Edit Agenda Desa' : 'Tambah Agenda Baru'}
              </h3>

              {/* Status Publikasi Selector */}
              <div className="mb-6 p-4 rounded-xl border border-gray-200 bg-white shadow-xs">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wide block mb-2">
                  Status Publikasi Agenda
                </label>
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setEditForm({ ...editForm, is_published: true, status: 'published' })}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-start gap-3 ${
                      editForm.is_published !== false
                        ? 'border-[#0f766e] bg-teal-50/70 ring-2 ring-[#0f766e]/20'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-lg mt-0.5 ${
                        editForm.is_published !== false ? 'bg-[#0f766e] text-white' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      <Globe size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                        <span>Publikasikan di Beranda</span>
                        {editForm.is_published !== false && (
                          <span className="text-[10px] font-extrabold uppercase bg-emerald-600 text-white px-2 py-0.5 rounded">
                            Aktif
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                        Agenda tampil di Beranda desa dan halaman informasi publik yang dapat dilihat oleh seluruh warga.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditForm({ ...editForm, is_published: false, status: 'unpublished' })}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-start gap-3 ${
                      editForm.is_published === false
                        ? 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-lg mt-0.5 ${
                        editForm.is_published === false ? 'bg-amber-500 text-white' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      <Lock size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                        <span>Unpublish / Khusus Perangkat</span>
                        {editForm.is_published === false && (
                          <span className="text-[10px] font-extrabold uppercase bg-amber-600 text-white px-2 py-0.5 rounded">
                            Aktif
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                        Hanya perangkat desa (Kepala Desa, Sekretaris, Operator) yang dapat melihat di dashboard.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4 mb-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Judul Kegiatan *</label>
                  <input
                    autoFocus
                    type="text"
                    value={editForm.title || ''}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full text-sm rounded-xl border border-gray-300 p-3 focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 outline-none transition-all shadow-sm"
                    placeholder="Nama agenda kegiatan..."
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                    Tanggal (Mis: 10 Mei 2026) *
                  </label>
                  <input
                    type="text"
                    value={editForm.date || ''}
                    onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                    className="w-full text-sm rounded-xl border border-gray-300 p-3 focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 outline-none transition-all shadow-sm"
                    placeholder="YYYY-MM-DD atau 15 Mei 2026"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Waktu (Interval)</label>
                  <input
                    type="text"
                    value={editForm.interval || ''}
                    onChange={(e) => setEditForm({ ...editForm, interval: e.target.value })}
                    className="w-full text-sm rounded-xl border border-gray-300 p-3 focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 outline-none transition-all shadow-sm"
                    placeholder="09:00 - 12:00 WIB"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Lokasi / Tempat</label>
                  <input
                    type="text"
                    value={editForm.lokasi || ''}
                    onChange={(e) => setEditForm({ ...editForm, lokasi: e.target.value })}
                    className="w-full text-sm rounded-xl border border-gray-300 p-3 focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 outline-none transition-all shadow-sm"
                    placeholder="Kantor Keuchik / Meunasah..."
                  />
                </div>
              </div>

              <div className="mb-5 space-y-1.5">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Deskripsi Agenda</label>
                <div className="bg-white rounded-xl border border-gray-300 overflow-hidden shadow-sm">
                  <JoditEditor
                    value={cleanAgendaDescription(editForm.deskripsi || '')}
                    config={{
                      readonly: false,
                      height: 300,
                      placeholder: 'Tuliskan deskripsi lengkap mengenai agenda di sini...',
                      toolbarButtonSize: 'small',
                    }}
                    onBlur={(newContent) => setEditForm({ ...editForm, deskripsi: newContent })}
                  />
                </div>
              </div>

              <div className="mb-6 space-y-1.5">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                  Gambar Brosur/Poster (Opsional)
                </label>
                {editForm.image && !file && (
                  <div className="mb-3">
                    <img
                      src={editForm.image}
                      alt="Preview"
                      className="h-24 rounded-lg object-cover border border-gray-200 shadow-sm"
                    />
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-sm rounded-xl border border-gray-300 p-2 focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 outline-none bg-white file:mr-4 file:py-2.5 file:px-5 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#0f766e]/10 file:text-[#0f766e] hover:file:bg-[#0f766e]/20 transition-all shadow-sm cursor-pointer"
                />
              </div>

              <div className="flex gap-3 pt-2 border-t">
                <button
                  onClick={handleSaveNew}
                  disabled={saving}
                  className="px-6 py-2.5 bg-[#0f766e] text-white text-sm font-bold rounded-xl flex items-center gap-2 hover:bg-[#084d48] transition-all shadow-md shadow-[#0f766e]/20 disabled:opacity-50 hover:-translate-y-0.5"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Simpan Agenda
                </button>
                <button
                  onClick={() => setIsAdding(false)}
                  className="px-6 py-2.5 bg-white border border-gray-300 text-gray-700 text-sm font-bold rounded-xl flex items-center gap-2 hover:bg-gray-50 transition-all shadow-sm hover:-translate-y-0.5"
                >
                  <X size={16} /> Batal
                </button>
              </div>
            </div>
          )}

          {/* Table Card */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            {/* Search Input Bar */}
            <div className="p-4 border-b border-gray-200 bg-gray-50/50 flex items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul, lokasi, atau deskripsi agenda..."
                  className="w-full text-xs sm:text-sm pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 outline-none transition-all"
                />
              </div>
              <span className="text-xs text-gray-500 font-medium hidden sm:inline-block">
                Menampilkan {filteredItems.length} dari {items.length} agenda
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-50 text-xs uppercase text-gray-700 border-b">
                  <tr>
                    <th className="px-6 py-4 font-bold">Gambar</th>
                    <th className="px-6 py-4 font-bold">Kegiatan</th>
                    <th className="px-6 py-4 font-bold">Waktu & Tempat</th>
                    <th className="px-6 py-4 font-bold">Status Publikasi</th>
                    <th className="px-6 py-4 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="text-center py-10">
                        <div className="flex items-center justify-center gap-2 text-gray-500 text-sm">
                          <Loader2 size={18} className="animate-spin text-[#0f766e]" />
                          <span>Memuat agenda desa...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-10">
                        <Calendar size={36} className="mx-auto text-gray-300 mb-2" />
                        <p className="text-gray-500 font-medium">Tidak ada agenda yang ditemukan.</p>
                        {searchQuery && (
                          <button
                            onClick={() => setSearchQuery('')}
                            className="text-xs text-[#0f766e] hover:underline mt-1 font-semibold"
                          >
                            Reset pencarian
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const published = isAgendaPublished(item);
                      const isToggling = togglingUid === item.uid;

                      return (
                        <tr key={item.uid} className="hover:bg-gray-50/80 transition-colors">
                          <td className="px-6 py-4">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt="Agenda"
                                className="w-16 h-16 object-cover rounded-lg border border-gray-100 shadow-2xs"
                              />
                            ) : (
                              <div className="w-16 h-16 bg-gray-100 flex items-center justify-center rounded-lg text-gray-400 border border-gray-200">
                                <ImageIcon size={24} />
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <p className="font-bold text-gray-900 mb-1 leading-snug">{item.title}</p>
                            <p className="text-xs text-gray-500 line-clamp-2 max-w-sm">
                              {cleanAgendaDescription(item.deskripsi)}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-xs font-semibold text-[#0f766e]">{item.date}</p>
                            {item.interval && <p className="text-xs text-gray-500 mt-0.5">{item.interval}</p>}
                            {item.lokasi && <p className="text-xs text-gray-500 mt-0.5">{item.lokasi}</p>}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-2 items-start">
                              {published ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                                  <Globe size={13} className="text-emerald-600" />
                                  <span>Publik (Beranda)</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs">
                                  <Lock size={13} className="text-amber-600" />
                                  <span>Internal Perangkat</span>
                                </span>
                              )}

                              <button
                                disabled={isToggling}
                                onClick={() => handleTogglePublish(item.uid, published)}
                                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-all flex items-center gap-1.5 disabled:opacity-50 ${
                                  published
                                    ? 'text-gray-600 border-gray-200 bg-white hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200 shadow-2xs'
                                    : 'text-emerald-700 border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100 hover:border-emerald-300 shadow-2xs'
                                }`}
                                title={
                                  published
                                    ? 'Ubah ke status Unpublish (hanya perangkat desa yang dapat melihat)'
                                    : 'Publikasikan ke Beranda dan warga'
                                }
                              >
                                {isToggling ? (
                                  <Loader2 size={12} className="animate-spin" />
                                ) : published ? (
                                  <>
                                    <EyeOff size={12} />
                                    <span>Unpublish</span>
                                  </>
                                ) : (
                                  <>
                                    <Globe size={12} />
                                    <span>Publish ke Beranda</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => {
                                  setEditForm({
                                    ...item,
                                    is_published: published,
                                    status: published ? 'published' : 'unpublished',
                                  });
                                  setIsAdding(true);
                                  setFile(null);
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="p-2 text-blue-600 hover:bg-blue-50 hover:text-blue-700 rounded-lg transition-colors border border-transparent hover:border-blue-100 shadow-2xs"
                                title="Edit Agenda"
                              >
                                <Edit size={16} />
                              </button>
                              <button
                                onClick={() => handleDelete(item.uid)}
                                className="p-2 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-lg transition-colors border border-transparent hover:border-red-100 shadow-2xs"
                                title="Hapus Agenda"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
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
