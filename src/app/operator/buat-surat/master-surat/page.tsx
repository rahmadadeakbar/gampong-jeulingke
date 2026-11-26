'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { 
  ChevronRight, 
  FileText, 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  RefreshCw,
  Eye,
  Download,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import Editor from 'react-simple-wysiwyg';


import { getAllMasterSuratAction, saveMasterSuratAction, deleteMasterSuratAction, getPendudukColumnsAction } from '@/actions/mastersurat.action';

// Interface matching Supabase schema
interface MasterSurat {
  id: number;
  kode: string;
  title: string;
  description: string;
  header: string;
  keterangan: string;
  field: any;
  full: any;
  file: any;
  set_gender: number;
  is_warga: boolean;
  is_miskin: boolean;
  flag_aktif: boolean;
  template: string | null;
}

function MasterSuratPageContent() {
  const searchParams = useSearchParams();
  const isDebugMode = searchParams.get('debug') === 'true';

  const [dataList, setDataList] = useState<MasterSurat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [editId, setEditId] = useState<number | null>(null);

  // Form states
  const [formKode, setFormKode] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formHeader, setFormHeader] = useState("");
  const [formKeterangan, setFormKeterangan] = useState("");
  const [formField, setFormField] = useState("");
  const [formFull, setFormFull] = useState("");
  const [formFile, setFormFile] = useState("");
  const [formSetGender, setFormSetGender] = useState<number>(0);
  const [formIsWarga, setFormIsWarga] = useState<boolean>(false);
  const [formIsMiskin, setFormIsMiskin] = useState<boolean>(false);
  const [formFlagAktif, setFormFlagAktif] = useState<boolean>(true);
  // Template upload states
  const [formTemplateFile, setFormTemplateFile] = useState<File | null>(null);
  const [formTemplateUrl, setFormTemplateUrl] = useState<string>("");

  const [pendudukCols, setPendudukCols] = useState<string[]>([]);

  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Preview Modal
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  // Collapse States
  const [showJsonInput, setShowJsonInput] = useState(false);

  useEffect(() => {
    fetchData();
    fetchPendudukColumns();
  }, []);

  const fetchPendudukColumns = async () => {
    try {
      const res = await getPendudukColumnsAction();
      if (res.success && res.columns) {
        setPendudukCols(res.columns);
      } else {
        setPendudukCols(['id', 'nik', 'nama', 'kk', 'alamat', 'created_at', 'updated_at']);
      }
    } catch (e) {
      console.error("Gagal memuat kolom:", e);
      setPendudukCols(['id', 'nik', 'nama', 'kk', 'alamat', 'created_at', 'updated_at']);
    }
  };

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const { data, success, error } = await getAllMasterSuratAction();
      if (!success) throw new Error(error);
      setDataList(data || []);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setModalMode("add");
    setEditId(null);
    setFormKode("");
    setFormTitle("");
    setFormDesc("");
    setFormHeader("");
    setFormKeterangan("");
    const defaultField = {
      "kk": { "text": "No KK", "option": "text" },
      "nik": { "text": "NIK", "option": "text" },
      "nama": { "text": "Nama", "option": "text" },
      "agama": { "text": "Agama", "option": { "1": "Islam", "2": "Kristen", "3": "Hindu", "4": "Budha", "5": "Katolik", "6": "Konghucu" } },
      "alamat": { "text": "Alamat", "option": "text" },
      "gender": { "text": "Jenis kelamin", "option": { "1": "laki-laki", "2": "perempuan" } },
      "status": { "text": "Status Kawin", "option": { "0": "Belum Kawin", "1": "Kawin", "2": "Cerai Hidup", "3": "Cerai Mati" } },
      "tgl_lhr": { "text": "Tanggal Lahir", "option": "text" },
      "nama_ibu": { "text": "Nama Ibu", "option": "text" },
      "tmpt_lhr": { "text": "Tempat Lahir", "option": "text" },
      "nama_ayah": { "text": "Nama Ayah", "option": "text" },
      "pekerjaan": { "text": "Pekerjaan", "option": "text" },
      "pddk_akhir": { "text": "Pendidikan Terakhir", "option": { "0": "Tidak Bersekolah", "1": "Lulus SD / Sederajat", "2": "Lulus SMP / Sederajat", "3": "Lulus SMA / Sederajat", "4": "Diploma (D1-D4)", "5": "Sarjana (S1)", "6": "Magister (S2) / Doktor (S3)", "7": "Profesor" } }
    };

    const defaultFile = {
      "kk": { "text": "upload KK", "mandatory": true },
      "ktp": { "text": "upload ktp", "mandatory": true }
    };

    setFormField(JSON.stringify(defaultField, null, 2));
    setFormFull("{}");
    setFormFile(JSON.stringify(defaultFile, null, 2));
    setFormSetGender(0);
    setFormIsWarga(false);
    setFormIsMiskin(false);
    setFormFlagAktif(true);
    setFormTemplateFile(null);
    setFormTemplateUrl("");
    setFormError("");
    setShowModal(true);
  };

  const handleOpenEditModal = (item: MasterSurat) => {
    setModalMode("edit");
    setEditId(item.id);
    setFormKode(item.kode);
    setFormTitle(item.title);
    setFormDesc(item.description || "");
    setFormHeader(item.header || "");
    setFormKeterangan(item.keterangan || "");
    setFormField(item.field ? JSON.stringify(item.field, null, 2) : "{}");
    setFormFull(item.full ? JSON.stringify(item.full, null, 2) : "{}");
    setFormFile(item.file ? JSON.stringify(item.file, null, 2) : "{}");
    setFormSetGender(item.set_gender || 0);
    setFormIsWarga(item.is_warga || false);
    setFormIsMiskin(item.is_miskin || false);
    setFormFlagAktif(item.flag_aktif !== false);
    setFormTemplateFile(null);
    setFormTemplateUrl(item.template || "");
    setFormError("");
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (confirm("Apakah Anda yakin ingin menghapus template ini?")) {
      try {
        const { success, error } = await deleteMasterSuratAction(id);
        if (!success) throw new Error(error);
        await fetchData();
      } catch (error) {
        console.error("Error deleting item:", error);
        alert("Gagal menghapus data.");
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setIsSaving(true);

    let parsedField, parsedFull, parsedFile;
    try {
      parsedField = JSON.parse(formField || "{}");
      parsedFull = JSON.parse(formFull || "{}");
      parsedFile = JSON.parse(formFile || "{}");
    } catch (e) {
      setFormError("Format Field, Full, dan File harus valid JSON.");
      setIsSaving(false);
      return;
    }

    try {
      let templateFormData: FormData | undefined;

      // Handle File Upload if new file is selected
      if (formTemplateFile) {
        templateFormData = new FormData();
        templateFormData.append('file', formTemplateFile);
      }

      const payload: any = {
        kode: formKode,
        title: formTitle,
        description: formDesc,
        header: formHeader,
        keterangan: formKeterangan,
        field: parsedField,
        full: parsedFull,
        file: parsedFile,
        set_gender: formSetGender,
        is_warga: formIsWarga,
        is_miskin: formIsMiskin,
        flag_aktif: formFlagAktif,
        template: formTemplateUrl,
      };

      if (modalMode === "edit") {
        payload.id = editId;
      }

      const { success, error } = await saveMasterSuratAction(payload, templateFormData);
      if (!success) {
        if (error?.includes("jlke_master_surat_kode_key")) {
          throw new Error("Kode surat sudah digunakan. Silakan gunakan kode lain.");
        }
        throw new Error(error);
      }

      setShowModal(false);
      await fetchData();
    } catch (error: any) {
      console.error("Error saving data:", error);
      setFormError(error.message || "Gagal menyimpan data ke database.");
    } finally {
      setIsSaving(false);
    }
  };

  const filteredData = dataList.filter(item =>
    item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.kode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalSuratCount = dataList.length;
  const aktifSuratCount = dataList.filter(item => item.flag_aktif !== false).length;
  const wargaSuratCount = dataList.filter(item => item.is_warga).length;
  const miskinSuratCount = dataList.filter(item => item.is_miskin).length;

  return (
    <main className="flex-1 w-full bg-slate-50/70 min-h-screen pb-16">
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE HEADER BANNER WITH STAT METRICS                              */}
      {/* ========================================================================= */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-800 to-teal-900 text-white shadow-md border-b border-teal-700/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 text-xs sm:text-sm text-emerald-200/80 mb-3.5">
            <Link href="/operator" className="hover:text-white transition-colors">Dashboard</Link>
            <ChevronRight size={14} className="text-emerald-400/60" />
            <span className="text-emerald-200/90">Buat Surat</span>
            <ChevronRight size={14} className="text-emerald-400/60" />
            <span className="text-white font-semibold">Master Surat</span>
          </div>

          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
            {/* Title & Description */}
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-semibold uppercase tracking-wider mb-2">
                <FileText size={13} />
                <span>Layanan Persuratan &bull; Format &amp; Master Template</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
                Master Template Surat
              </h1>
              <p className="text-sm text-emerald-100/80 mt-1 max-w-2xl leading-relaxed">
                Kelola form isian data, parameter otomatis, aturan pemohon, serta berkas template dokumen Word (.docx) untuk surat resmi Gampong Jeulingke.
              </p>
            </div>

            {/* Quick Metrics Cards & Primary Action */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full lg:w-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15 text-center min-w-[85px] sm:min-w-[95px]">
                  <div className="text-[11px] text-emerald-200 font-medium">Total Surat</div>
                  <div className="text-xl sm:text-2xl font-black text-white mt-0.5">{totalSuratCount}</div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15 text-center min-w-[85px] sm:min-w-[95px]">
                  <div className="text-[11px] text-emerald-200 font-medium">Surat Aktif</div>
                  <div className="text-xl sm:text-2xl font-black text-emerald-300 mt-0.5">{aktifSuratCount}</div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15 text-center min-w-[85px] sm:min-w-[95px]">
                  <div className="text-[11px] text-emerald-200 font-medium">Khusus Warga</div>
                  <div className="text-xl sm:text-2xl font-black text-teal-200 mt-0.5">{wargaSuratCount}</div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15 text-center min-w-[85px] sm:min-w-[95px]">
                  <div className="text-[11px] text-emerald-200 font-medium">Khusus Miskin</div>
                  <div className="text-xl sm:text-2xl font-black text-amber-300 mt-0.5">{miskinSuratCount}</div>
                </div>
              </div>

              <button
                onClick={handleOpenAddModal}
                className="inline-flex items-center justify-center gap-2 bg-emerald-400 hover:bg-emerald-300 text-teal-950 font-bold px-5 py-3 rounded-xl text-sm transition-all shadow-lg hover:shadow-emerald-500/20 active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <Plus size={18} className="stroke-[2.5]" />
                <span>Tambah Surat</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. MAIN BODY CONTENT                                                      */}
      {/* ========================================================================= */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Search & Actions Bar */}
          <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
              <input
                type="text"
                placeholder="Cari surat berdasarkan kode atau judul..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e] transition-all"
              />
            </div>
            <div className="text-xs text-slate-500 font-medium">
              Menampilkan <span className="font-bold text-slate-800">{filteredData.length}</span> dari {totalSuratCount} template surat
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 font-semibold text-gray-600 uppercase tracking-wider text-xs">ID / Kode</th>
                  <th className="px-6 py-4 font-semibold text-gray-600 uppercase tracking-wider text-xs">Informasi Surat</th>
                  <th className="px-6 py-4 font-semibold text-gray-600 uppercase tracking-wider text-xs w-48">Parameter JSON</th>
                  <th className="px-6 py-4 font-semibold text-gray-600 uppercase tracking-wider text-xs w-32 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {isLoading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                      <RefreshCw size={24} className="animate-spin mx-auto mb-3 text-[#0f766e]" />
                      Memuat data dari database...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                      <FileText size={48} className="mx-auto text-gray-300 mb-3" />
                      <p className="text-base font-medium text-gray-900">Tidak ada template surat</p>
                      <p className="text-sm mt-1">Belum ada template surat yang ditambahkan.</p>
                    </td>
                  </tr>
                ) : (
                  filteredData.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-gray-500">#{item.id}</div>
                        <div className="text-sm font-bold text-[#0f766e] mt-1 bg-teal-50 px-2 py-1 rounded inline-block">{item.kode}</div>
                        <div className="mt-2 flex flex-col gap-1 items-start">
                          <span className={`px-2 py-1 text-[10px] font-bold rounded-full uppercase ${item.flag_aktif !== false ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-gray-100 text-gray-500 border border-gray-200'}`}>
                            {item.flag_aktif !== false ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-gray-900">{item.title}</div>
                        <div className="text-sm text-gray-500 mt-1 line-clamp-2">{item.description}</div>

                        {item.template && (
                          <button
                            onClick={() => setPreviewUrl(item.template)}
                            className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-lg text-xs font-semibold transition-colors"
                          >
                            <Eye size={14} />
                            Preview Template Docx
                          </button>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="px-2 py-0.5 text-[9px] font-bold uppercase bg-gray-100 text-gray-500 rounded border border-gray-200" title={JSON.stringify(item.field)}>Field</span>
                          <span className="px-2 py-0.5 text-[9px] font-bold uppercase bg-gray-100 text-gray-500 rounded border border-gray-200" title={JSON.stringify(item.full)}>Full</span>
                          <span className="px-2 py-0.5 text-[9px] font-bold uppercase bg-gray-100 text-gray-500 rounded border border-gray-200" title={JSON.stringify(item.file)}>File</span>
                        </div>
                        <div className="flex flex-col gap-1 mt-1">
                          {item.set_gender > 0 && (
                            <span className="px-2 py-0.5 text-[9px] font-bold uppercase bg-blue-100 text-blue-700 rounded border border-blue-200">
                              Gender: {item.set_gender === 1 ? 'Laki-laki' : 'Perempuan'}
                            </span>
                          )}
                          {item.is_warga && (
                            <span className="px-2 py-0.5 text-[9px] font-bold uppercase bg-emerald-100 text-emerald-700 rounded border border-emerald-200">
                              Khusus Warga
                            </span>
                          )}
                          {item.is_miskin && (
                            <span className="px-2 py-0.5 text-[9px] font-bold uppercase bg-orange-100 text-orange-700 rounded border border-orange-200">
                              Khusus Miskin
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleOpenEditModal(item)}
                            className="p-2 text-gray-400 hover:text-[#0f766e] hover:bg-teal-50 rounded-lg transition-all"
                            title="Edit"
                          >
                            <Edit size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            title="Hapus"
                          >
                            <Trash2 size={18} />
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

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
              <h2 className="text-lg font-bold text-gray-900">
                {modalMode === "add" ? "Tambah Master Surat" : "Edit Master Surat"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50/30">
              {formError && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600 font-medium">
                  {formError}
                </div>
              )}

              <form id="masterSuratForm" onSubmit={handleSubmit} className="space-y-8">
                {/* 1. Informasi Dasar */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#0f766e] text-white text-xs">1</span>
                    Informasi Dasar
                  </h3>
                  <div className="grid gap-4 md:grid-cols-4 bg-white p-5 rounded-xl border border-gray-200">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Kode Surat</label>
                      <input
                        type="text"
                        value={formKode}
                        onChange={(e) => setFormKode(e.target.value)}
                        placeholder="Contoh: SK001"
                        className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] transition-all"
                        required
                      />
                    </div>
                    <div className="col-span-3 flex gap-4">
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Judul Surat</label>
                        <input
                          type="text"
                          value={formTitle}
                          onChange={(e) => setFormTitle(e.target.value)}
                          placeholder="Contoh: Surat Usaha"
                          className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] transition-all"
                          required
                        />
                      </div>
                      <div className="w-1/4">
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Status</label>
                        <div className="flex items-center h-[42px] px-3 border border-gray-300 rounded-lg bg-gray-50">
                          <label className="flex items-center gap-2 cursor-pointer w-full">
                            <input
                              type="checkbox"
                              checked={formFlagAktif}
                              onChange={(e) => setFormFlagAktif(e.target.checked)}
                              className="w-4 h-4 text-[#0f766e] border-gray-300 rounded focus:ring-[#0f766e]"
                            />
                            <span className={`text-sm font-semibold ${formFlagAktif ? 'text-[#0f766e]' : 'text-gray-500'}`}>
                              {formFlagAktif ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="col-span-4">
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Deskripsi Singkat</label>
                      <textarea
                        value={formDesc}
                        onChange={(e) => setFormDesc(e.target.value)}
                        placeholder="Penjelasan singkat mengenai fungsi surat ini..."
                        rows={2}
                        className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Berkas & Teks Cetak */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#0f766e] text-white text-xs">2</span>
                    Template & Teks Keterangan
                  </h3>
                  <div className="grid gap-6 bg-white p-5 rounded-xl border border-gray-200">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">File Template (.doc/.docx)</label>
                      <div className="flex items-center gap-4">
                        <div className="flex-1">
                          <input
                            type="file"
                            accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            onChange={(e) => {
                              if (e.target.files && e.target.files.length > 0) {
                                setFormTemplateFile(e.target.files[0]);
                              }
                            }}
                            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-teal-50 file:text-[#0f766e] hover:file:bg-teal-100 transition-colors border border-gray-300 rounded-lg"
                          />
                        </div>
                        {formTemplateUrl && !formTemplateFile && (
                          <button
                            type="button"
                            onClick={() => setPreviewUrl(formTemplateUrl)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-50 text-blue-700 rounded-lg text-sm font-semibold border border-blue-200 hover:bg-blue-100 transition-colors"
                          >
                            <Eye size={18} />
                            Lihat Template Saat Ini
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-2">Upload file template Microsoft Word (doc/docx) yang digunakan untuk mencetak surat. Maksimal 5MB.</p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Header Surat <span className="text-gray-400 font-normal lowercase">(key: header)</span></label>
                      <textarea
                        value={formHeader}
                        onChange={(e) => setFormHeader(e.target.value)}
                        placeholder="Teks Kop Surat..."
                        rows={3}
                        className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Keterangan Tambahan <span className="text-gray-400 font-normal lowercase">(key: keterangan)</span></label>
                      <div className="bg-white rounded-lg border border-gray-300 overflow-hidden">
                        <Editor
                          value={formKeterangan}
                          onChange={(e) => setFormKeterangan(e.target.value)}
                          containerProps={{ style: { height: '160px', overflowY: 'auto' } }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Parameter Konfigurasi (JSON) */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#0f766e] text-white text-xs">3</span>
                      Info Atribut Input
                    </h3>
                    {isDebugMode && (
                      <button
                        type="button"
                        onClick={() => setShowJsonInput(!showJsonInput)}
                        className="text-[#0f766e] text-sm font-semibold hover:underline flex items-center gap-1"
                      >
                        {showJsonInput ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        {showJsonInput ? "Sembunyikan" : "Tampilkan"} Input Field (JSON)
                      </button>
                    )}
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-gray-200 space-y-6">
                    {/* Spesifik Filters */}
                    <div className="grid gap-4 md:grid-cols-3 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-2">Filter Gender</label>
                        <select
                          value={formSetGender}
                          onChange={(e) => setFormSetGender(parseInt(e.target.value))}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                        >
                          <option value={0}>Semua (Bebas)</option>
                          <option value={1}>Khusus Laki-laki</option>
                          <option value={2}>Khusus Perempuan</option>
                        </select>
                      </div>
                      <div className="flex flex-col justify-center">
                        <label className="flex items-center gap-3 cursor-pointer p-2 rounded-md hover:bg-gray-100 transition-colors">
                          <input
                            type="checkbox"
                            checked={formIsWarga}
                            onChange={(e) => setFormIsWarga(e.target.checked)}
                            className="w-4 h-4 text-[#0f766e] border-gray-300 rounded focus:ring-[#0f766e]"
                          />
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-gray-700">Warga Terdaftar</span>
                            <span className="text-[10px] text-gray-500">Wajib Warga Asli Gampong</span>
                          </div>
                        </label>
                      </div>

                      <div className="flex flex-col justify-center">
                        <label className="flex items-center gap-3 cursor-pointer p-2 rounded-md hover:bg-gray-100 transition-colors">
                          <input
                            type="checkbox"
                            checked={formIsMiskin}
                            onChange={(e) => setFormIsMiskin(e.target.checked)}
                            className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-600"
                          />
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-gray-700">Keluarga Miskin</span>
                            <span className="text-[10px] text-gray-500">Wajib Memiliki SKTM Terverifikasi</span>
                          </div>
                        </label>
                      </div>
                    </div>

                    <div className={`${showJsonInput ? "grid" : "hidden"} gap-6 md:grid-cols-2`}>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Field (JSON)</label>
                        <textarea
                          value={formField}
                          onChange={(e) => setFormField(e.target.value)}
                          rows={6}
                          className="w-full px-3 py-2.5 font-mono text-[11px] border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] bg-gray-50"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Full (JSON)</label>
                        <textarea
                          value={formFull}
                          onChange={(e) => setFormFull(e.target.value)}
                          rows={6}
                          className="w-full px-3 py-2.5 font-mono text-[11px] border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] bg-gray-50"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">File (JSON)</label>
                        <textarea
                          value={formFile}
                          onChange={(e) => setFormFile(e.target.value)}
                          rows={3}
                          className="w-full px-3 py-2.5 font-mono text-[11px] border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] bg-gray-50"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Parameter Detail Warga */}
                {showJsonInput && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#0f766e] text-white text-xs">4</span>
                        Info Atribut Penduduk
                      </h3>
                    </div>
                    <div className="bg-white p-5 rounded-xl border border-gray-200">
                      <p className="text-sm text-gray-600 mb-4">
                        Kolom-kolom di bawah ini diambil secara otomatis dari database (<code className="bg-gray-100 text-pink-600 px-1 py-0.5 rounded text-xs">jlke_penduduk</code>) dan dapat digunakan sebagai referensi untuk struktur JSON di atas.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {pendudukCols.length > 0 ? (
                          pendudukCols.map((col, idx) => (
                            <span key={idx} className="px-3 py-1.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold rounded-md font-mono cursor-default hover:bg-indigo-100 transition-colors">
                              {col}
                            </span>
                          ))
                        ) : (
                          <span className="text-sm text-gray-400 italic">Memuat referensi kolom...</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </form>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-all"
                disabled={isSaving}
              >
                Batal
              </button>
              <button
                type="submit"
                form="masterSuratForm"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0f766e] border border-transparent rounded-lg hover:bg-[#0d645d] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving && <RefreshCw size={16} className="animate-spin" />}
                {isSaving ? "Menyimpan..." : "Simpan Data"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal for Template Docx */}
      {previewUrl && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-gray-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl flex flex-col overflow-hidden h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 bg-[#0f766e] text-white">
              <div className="flex items-center gap-3">
                <FileText size={20} />
                <h2 className="text-lg font-bold">Preview Template Dokumen (.docx)</h2>
              </div>
              <button
                onClick={() => setPreviewUrl(null)}
                className="text-white/80 hover:text-white transition-colors text-2xl leading-none"
              >
                &times;
              </button>
            </div>
            <div className="flex-1 bg-gray-100 p-2 relative">
              <iframe
                src={`https://docs.google.com/gview?url=${encodeURIComponent(previewUrl)}&embedded=true`}
                className="w-full h-full border-0 bg-white rounded-lg shadow-inner"
                title="Document Preview"
              />
              <div className="absolute top-4 right-4 flex gap-2">
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white text-gray-700 p-2 rounded-lg shadow hover:bg-gray-50 flex items-center gap-2 text-sm font-semibold border border-gray-200"
                >
                  <Download size={16} /> Unduh File
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}

export default function MasterSuratPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-500 animate-pulse">Memuat...</div>}>
      <MasterSuratPageContent />
    </Suspense>
  );
}
