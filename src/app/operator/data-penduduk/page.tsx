'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Users,
  Upload,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Search,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  X,
  Edit2,
  Trash2,
  Plus,
  Loader2,
  LogOut,
  Eye
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  getPendudukPaginatedAction,
  savePendudukAction,
  deletePendudukAction,
  uploadBulkPendudukAction,
  downloadTemplatePendudukAction,
  togglePendudukFlagAction
} from '@/actions/penduduk.action';
import { getAllDusunAction } from '@/actions/dusun.action';
import {
  GENDER_DICT,
  STATUS_KAWIN_DICT,
  AKTA_DICT,
  KLAIN_FSK_DICT,
  PNYDNG_CCT_DICT,
  AGAMA_DICT,
  PDDK_AKHIR_DICT,
  IS_WARGA_DICT,
  toInputDateValue,
  hitungUmur
} from '@/libs/dictionary';

const initialFormState = {
  nik: '',
  nama: '',
  kk: '',
  alamat: '',
  dusun: '',
  gender: '1',
  is_warga: '1',
  tmpt_lhr: '',
  tgl_lhr: '',
  status: '0',
  akta_kwn: '0',
  no_akta_kwn: '',
  gdr: '',
  klain_fsk: '0',
  pnydng_cct: '0',
  is_miskin: '0',
  shdk: '',
  akta_lhr: '0',
  agama: '1',
  pddk_akhir: '0',
  pekerjaan: '',
  nama_ibu: '',
  nama_ayah: '',
  nama_kep_kel: ''
};

export default function DataPendudukPage() {
  const router = useRouter();
  const [data, setData] = useState<any[]>([]);
  const [dusuns, setDusuns] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const itemsPerPage = 25;
  const totalPages = Math.ceil(totalCount / itemsPerPage);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [dusunFilter, setDusunFilter] = useState('all');
  const [kategoriFilter, setKategoriFilter] = useState('all');
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // File Upload State
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadDusunId, setUploadDusunId] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Form State
  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => {
    fetchDusuns();
  }, []);

  useEffect(() => {
    fetchData();
  }, [currentPage, searchQuery, dusunFilter, kategoriFilter]);

  const fetchDusuns = async () => {
    const { data: dData, success } = await getAllDusunAction();
    if (success && dData) setDusuns(dData);
  };

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const { data: pData, count, success, error } = await getPendudukPaginatedAction(
        currentPage,
        itemsPerPage,
        searchQuery,
        dusunFilter,
        kategoriFilter
      );

      if (!success) throw new Error(error || "Gagal mengambil data penduduk");
      
      if (pData) {
        pData.sort((a: any, b: any) => {
          const nameA = a.dusun_rel?.nama || 'zzzzzz';
          const nameB = b.dusun_rel?.nama || 'zzzzzz';
          return nameA.localeCompare(nameB);
        });
      }
      
      setData(pData || []);
      if (count !== null && count !== undefined) setTotalCount(count);
    } catch (error) {
      console.error('Error fetching data:', (error as any)?.message || JSON.stringify(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleFlag = async (item: any, field: 'pnydng_cct' | 'is_miskin') => {
    const key = `${item.id}-${field}`;
    const currentVal = item[field] === 1 ? 1 : 0;
    const nextVal = currentVal === 1 ? 0 : 1;

    setTogglingKey(key);
    try {
      const { success, error } = await togglePendudukFlagAction(item.id, field, nextVal);
      if (!success) throw new Error(error);

      setData((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, [field]: nextVal } : row))
      );
    } catch (err: any) {
      alert(`Gagal memperbarui status: ${err.message}`);
    } finally {
      setTogglingKey(null);
    }
  };

  const openModal = (item: any = null) => {
    if (item) {
      setEditId(item.id);
      setFormData({
        nik: item.nik || '',
        nama: item.nama || '',
        kk: item.kk || '',
        alamat: item.alamat || '',
        dusun: item.dusun || '',
        gender: item.gender?.toString() || '1',
        is_warga: item.is_warga?.toString() || '1',
        tmpt_lhr: item.tmpt_lhr || '',
        tgl_lhr: toInputDateValue(item.tgl_lhr),
        status: item.status !== null && item.status !== undefined ? item.status.toString() : '0',
        akta_kwn: item.akta_kwn !== null && item.akta_kwn !== undefined ? item.akta_kwn.toString() : '0',
        no_akta_kwn: item.no_akta_kwn || '',
        gdr: item.gdr || '',
        klain_fsk: item.klain_fsk !== null && item.klain_fsk !== undefined ? item.klain_fsk.toString() : '0',
        pnydng_cct: item.pnydng_cct !== null && item.pnydng_cct !== undefined ? item.pnydng_cct.toString() : '0',
        is_miskin: item.is_miskin !== null && item.is_miskin !== undefined ? item.is_miskin.toString() : '0',
        shdk: item.shdk || '',
        akta_lhr: item.akta_lhr !== null && item.akta_lhr !== undefined ? item.akta_lhr.toString() : '0',
        agama: item.agama !== null && item.agama !== undefined ? item.agama.toString() : '1',
        pddk_akhir: item.pddk_akhir !== null && item.pddk_akhir !== undefined ? item.pddk_akhir.toString() : '0',
        pekerjaan: item.pekerjaan || '',
        nama_ibu: item.nama_ibu || '',
        nama_ayah: item.nama_ayah || '',
        nama_kep_kel: item.nama_kep_kel || ''
      });
    } else {
      setEditId(null);
      setFormData(initialFormState);
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload: any = {
        nik: formData.nik.trim(),
        nama: formData.nama.trim(),
        kk: formData.kk.trim() || null,
        alamat: formData.alamat.trim() || null,
        dusun: formData.dusun || null,
        gender: parseInt(formData.gender),
        is_warga: parseInt(formData.is_warga),
        tmpt_lhr: formData.tmpt_lhr.trim() || null,
        tgl_lhr: formData.tgl_lhr || null,
        status: parseInt(formData.status),
        akta_kwn: parseInt(formData.akta_kwn),
        no_akta_kwn: formData.akta_kwn === '1' ? (formData.no_akta_kwn.trim() || null) : null,
        gdr: formData.gdr.trim().toUpperCase() || null,
        klain_fsk: parseInt(formData.klain_fsk),
        pnydng_cct: parseInt(formData.pnydng_cct),
        is_miskin: parseInt(formData.is_miskin),
        shdk: formData.shdk.trim() || null,
        akta_lhr: parseInt(formData.akta_lhr),
        agama: parseInt(formData.agama),
        pddk_akhir: parseInt(formData.pddk_akhir),
        pekerjaan: formData.pekerjaan.trim() || null,
        nama_ibu: formData.nama_ibu.trim() || null,
        nama_ayah: formData.nama_ayah.trim() || null,
        nama_kep_kel: formData.nama_kep_kel.trim() || null
      };

      if (editId) {
        payload.id = editId;
      }

      const { success, error } = await savePendudukAction(payload);
      if (!success) throw new Error(error);

      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      alert(`Gagal menyimpan: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin ingin menghapus data penduduk ini?')) return;
    try {
      const { success, error } = await deletePendudukAction(id);
      if (!success) throw new Error(error);
      fetchData();
    } catch (error: any) {
      alert(`Gagal menghapus: ${error.message}`);
    }
  };

  const processUpload = async () => {
    if (!selectedFile) return alert("Pilih file terlebih dahulu!");

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);
        
        const payload = data.map((rawRow: any) => {
          const row: any = {};
          for (const key in rawRow) {
            if (Object.prototype.hasOwnProperty.call(rawRow, key)) {
              row[key.trim().toLowerCase()] = rawRow[key];
            }
          }
          
          let matchedDusunId = uploadDusunId || row.dusun_id || null;
          // Coba cocokkan nama dusun dari string (misal: "Dusun Tgk Diblang")
          if (!matchedDusunId && row.dusun) {
            const dusunNameStr = row.dusun.toString().trim().toLowerCase();
            const found = dusuns.find((d: any) => d.nama.toLowerCase().includes(dusunNameStr) || dusunNameStr.includes(d.nama.toLowerCase()));
            if (found) {
              matchedDusunId = found.id;
            }
          }
          
          let genderVal = 1;
          const rawGenderValue = row.jk !== undefined ? row.jk : row.gender;
          if (rawGenderValue !== undefined && rawGenderValue !== null) {
            const gStr = String(rawGenderValue).trim().toUpperCase();
            if (gStr === '2' || gStr === 'P' || gStr === 'PR' || gStr === 'PEREMPUAN') {
              genderVal = 2;
            } else if (gStr === '1' || gStr === 'L' || gStr === 'LK' || gStr === 'LAKI-LAKI' || gStr === 'LAKI2') {
              genderVal = 1;
            } else {
              genderVal = parseInt(rawGenderValue as string) || 1;
            }
          }
          let agamaVal = 1;
          if (row.agama !== undefined && row.agama !== null) {
            const agStr = String(row.agama).trim().toLowerCase();
            if (agStr === 'islam') agamaVal = 1;
            else if (agStr === 'kristen') agamaVal = 2;
            else if (agStr === 'hindu') agamaVal = 3;
            else if (agStr === 'budha' || agStr === 'buddha') agamaVal = 4;
            else if (agStr === 'katolik' || agStr === 'catholic') agamaVal = 5;
            else if (agStr === 'konghucu') agamaVal = 6;
            else {
              agamaVal = parseInt(row.agama) || 1;
            }
          }
          
          return {
            nik: row.nik?.toString(),
            nama: row.nama,
            gender: genderVal,
            tmpt_lhr: row.tmpt_lhr,
            tgl_lhr: row.tgl_lhr,
            status: parseInt(row.status || '0'),
            akta_kwn: parseInt(row.akta_kwn || '0'),
            no_akta_kwn: row.no_akta_kwn?.toString(),
            gdr: row.gdr,
            klain_fsk: parseInt(row.klain_fsk || '0'),
            pnydng_cct: parseInt(row.pnydng_cct || '0'),
            shdk: row.shdk,
            kk: row.no_kk?.toString(),
            akta_lhr: parseInt(row.akta_lhr || '0'),
            agama: agamaVal,
            pddk_akhir: parseInt(row.pddk_akhir || '0'),
            pekerjaan: row.pekerjaan,
            nama_ibu: row.nama_ibu,
            nama_ayah: row.nama_ayah,
            nama_kep_kel: row.nama_kep_kel,
            alamat: row.alamat,
            dusun: matchedDusunId,
            dusun_name_raw: row.dusun ? row.dusun.toString().trim() : null
          };
        }).filter((item: any) => item.nik && item.nama);

        if (payload.length === 0) throw new Error("Format file tidak valid atau data kosong. Pastikan kolom 'nik' dan 'nama' ada.");

        const { success, error } = await uploadBulkPendudukAction(payload);
        if (!success) throw new Error(error);
        
        alert(`Berhasil mengunggah ${payload.length} data penduduk!`);
        setIsUploadModalOpen(false);
        setSelectedFile(null);
        setUploadDusunId('');
        fetchData();
      } catch (err: any) {
        alert(`Gagal memproses file: ${err.message}`);
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsBinaryString(selectedFile);
  };

  const handleDownloadTemplate = async () => {
    try {
      const { success, data, error } = await downloadTemplatePendudukAction();
      if (!success) throw new Error(error);

      // Create workbook
      const wb = XLSX.utils.book_new();
      
      // If no data, provide empty template with headers
      const exportData = data && data.length > 0 ? data.map((item: any) => ({
        nik: item.nik,
        nama: item.nama,
        jk: item.gender || 1,
        tmpt_lhr: item.tmpt_lhr || '',
        tgl_lhr: item.tgl_lhr || '',
        status: item.status || 0,
        akta_kwn: item.akta_kwn || 0,
        no_akta_kwn: item.no_akta_kwn || '',
        gdr: item.gdr || '',
        klain_fsk: item.klain_fsk || 0,
        pnydng_cct: item.pnydng_cct || 0,
        shdk: item.shdk || '',
        no_kk: item.kk || '',
        akta_lhr: item.akta_lhr || 0,
        agama: item.agama || 1,
        pddk_akhir: item.pddk_akhir || 0,
        pekerjaan: item.pekerjaan || '',
        nama_ibu: item.nama_ibu || '',
        nama_ayah: item.nama_ayah || '',
        nama_kep_kel: item.nama_kep_kel || '',
        alamat: item.alamat || ''
      })) : [{
        nik: '1101012304900001',
        nama: 'Fulan',
        gender: 1,
        tmpt_lhr: 'Banda Aceh',
        tgl_lhr: '1990-04-23',
        status: 1,
        akta_kwn: 1,
        no_akta_kwn: '1234/5678',
        gdr: 'O',
        klain_fsk: 0,
        pnydng_cct: 0,
        shdk: 'Kepala Keluarga',
        no_kk: '1101012304900002',
        akta_lhr: 1,
        agama: 1,
        pddk_akhir: 5,
        pekerjaan: 'PNS',
        nama_ibu: 'Fulanah',
        nama_ayah: 'Fulan bin Fulan',
        nama_kep_kel: 'Fulan',
        alamat: 'Jl. Jeulingke No 1'
      }];

      const ws = XLSX.utils.json_to_sheet(exportData);
      XLSX.utils.book_append_sheet(wb, ws, "Data Penduduk");
      
      // Generate Excel file and trigger download
      XLSX.writeFile(wb, "penduduk2026.xls");
    } catch (error: any) {
      alert(`Gagal mengunduh template: ${error.message}`);
    }
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1), transparent), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.05), transparent)' }} />
        <div className="relative mx-auto max-w-7xl">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                <Users size={28} className="text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white/80 uppercase tracking-[0.15em]">Sistem Informasi</p>
                <h1 className="text-3xl font-bold text-white sm:text-4xl">Data Penduduk</h1>
              </div>
            </div>
            <button onClick={() => router.push("/login")} className="relative z-10 p-3 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer">
              <LogOut size={20} />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <p className="text-white/90 max-w-2xl">Manajemen basis data kependudukan Gampong Jeulingke</p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-white/10 border border-white/20 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/20 transition-all"
              >
                <Upload size={18} /> Unggah Data
              </button>
              <button
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-2 rounded-lg bg-white/10 border border-white/20 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/20 transition-all cursor-pointer relative z-10"
              >
                <FileSpreadsheet size={18} /> Unduh Template
              </button>
              <button
                onClick={() => openModal()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#f59d31] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#f5a844] shadow-lg transition-all cursor-pointer relative z-10"
              >
                <Plus size={18} /> Tambah Data
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 -mt-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {/* Toolbar */}
          <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <div className="relative w-full sm:w-96">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Cari NIK atau Nama..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-11 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e] transition-all"
                />
              </div>
              <select
                value={dusunFilter}
                onChange={(e) => {
                  setDusunFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-52 py-2 px-3 border border-gray-200 rounded-lg bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e] transition-all"
              >
                <option value="all">Semua Penduduk</option>
                <option value="registered">Terdaftar di Dusun (Apapun)</option>
                <option value="none">Belum Tercatat Dusun</option>
                {dusuns.map((dusun) => (
                  <option key={dusun.id} value={dusun.id}>Dusun {dusun.nama}</option>
                ))}
              </select>
              <select
                value={kategoriFilter}
                onChange={(e) => {
                  setKategoriFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-52 py-2 px-3 border border-gray-200 rounded-lg bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e] transition-all"
              >
                <option value="all">Semua Kategori</option>
                <option value="disabilitas">Penyandang Disabilitas</option>
                <option value="miskin">Keluarga Miskin</option>
              </select>
            </div>
            <div className="text-sm text-gray-500 whitespace-nowrap">
              Menampilkan <span className="font-bold text-gray-900">{totalCount}</span> data penduduk
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="bg-gray-50 text-gray-700 font-semibold border-b border-gray-100">
                <tr>
                  <th className="px-4 py-4">NIK</th>
                  <th className="px-4 py-4">Nama Lengkap</th>
                  <th className="px-4 py-4">JK</th>
                  <th className="px-4 py-4">Umur</th>
                  <th className="px-4 py-4">Warga</th>
                  <th className="px-4 py-4">No. KK</th>
                  <th className="px-4 py-4">Dusun</th>
                  <th className="px-4 py-4">Alamat</th>
                  <th className="px-4 py-4 text-center">Disabilitas</th>
                  <th className="px-4 py-4 text-center">Miskin</th>
                  <th className="px-4 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={11} className="px-6 py-12 text-center">
                      <Loader2 className="animate-spin mx-auto text-[#0f766e] mb-2" size={32} />
                      <p className="text-gray-500">Memuat data penduduk...</p>
                    </td>
                  </tr>
                ) : data.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-6 py-12 text-center text-gray-500">
                      Tidak ada data penduduk yang ditemukan.
                    </td>
                  </tr>
                ) : (
                  data.map((item, idx) => {
                    const umur = hitungUmur(item.tgl_lhr);
                    return (
                    <tr key={item.id || idx} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-4 py-4 font-mono text-gray-900">{item.nik}</td>
                      <td className="px-4 py-4 font-medium text-gray-900">{item.nama}</td>
                      <td className="px-4 py-4">{item.gender === 1 ? 'L' : item.gender === 2 ? 'P' : '-'}</td>
                      <td className="px-4 py-4 whitespace-nowrap text-gray-700 font-medium">
                        {umur !== null ? `${umur} thn` : '-'}
                      </td>
                      <td className="px-4 py-4">
                        {item.is_warga === 1 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">Ya</span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">Tidak</span>
                        )}
                      </td>
                      <td className="px-4 py-4 font-mono text-gray-500">{item.kk || '-'}</td>
                      <td className="px-4 py-4">
                        {item.dusun_rel ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-100 text-teal-800">
                            {item.dusun_rel.nama}
                          </span>
                        ) : '-'}
                      </td>
                      <td className="px-4 py-4 text-gray-500 max-w-[180px] truncate" title={item.alamat}>
                        {item.alamat || '-'}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <label className="inline-flex items-center justify-center cursor-pointer" title="Tandai sebagai Penyandang Disabilitas">
                          {togglingKey === `${item.id}-pnydng_cct` ? (
                            <Loader2 size={16} className="animate-spin text-[#0f766e]" />
                          ) : (
                            <input
                              type="checkbox"
                              checked={item.pnydng_cct === 1}
                              onChange={() => handleToggleFlag(item, 'pnydng_cct')}
                              className="h-4 w-4 rounded border-gray-300 text-[#0f766e] focus:ring-[#0f766e] cursor-pointer accent-[#0f766e]"
                            />
                          )}
                        </label>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <label className="inline-flex items-center justify-center cursor-pointer" title="Tandai sebagai Keluarga Miskin">
                          {togglingKey === `${item.id}-is_miskin` ? (
                            <Loader2 size={16} className="animate-spin text-amber-600" />
                          ) : (
                            <input
                              type="checkbox"
                              checked={item.is_miskin === 1}
                              onChange={() => handleToggleFlag(item, 'is_miskin')}
                              className="h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500 cursor-pointer accent-amber-600"
                            />
                          )}
                        </label>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Link href={`/operator/data-penduduk/${item.id}`} className="p-1.5 text-teal-600 hover:bg-teal-50 rounded-md transition-colors" title="Lihat Detail">
                            <Eye size={16} />
                          </Link>
                          <button onClick={() => openModal(item)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors" title="Edit Data">
                            <Edit2 size={16} />
                          </button>
                          <button onClick={() => handleDelete(item.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors" title="Hapus Data">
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

          {/* Pagination */}
          {!isLoading && totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50/50">
              <span className="text-sm text-gray-600">
                Halaman <span className="font-semibold text-gray-900">{currentPage}</span> dari <span className="font-semibold text-gray-900">{totalPages}</span>
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Add/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
              <div>
                <h3 className="font-bold text-lg text-gray-900">
                  {editId ? 'Edit Data Penduduk' : 'Tambah Data Penduduk'}
                </h3>
                <p className="text-xs text-gray-500">Lengkapi data administrasi kependudukan secara detail</p>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex flex-col overflow-hidden">
              <div className="p-6 overflow-y-auto space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Kolom 1: Identitas Utama */}
                  <div className="space-y-3.5">
                    <h4 className="font-bold text-sm text-[#0f766e] uppercase tracking-wider border-b border-gray-100 pb-2">
                      1. Identitas Utama
                    </h4>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">NIK <span className="text-red-500">*</span></label>
                      <input 
                        required
                        maxLength={16}
                        type="text"
                        value={formData.nik}
                        onChange={(e) => setFormData({ ...formData, nik: e.target.value.replace(/\D/g, '') })}
                        placeholder="16 Digit NIK"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Nama Lengkap <span className="text-red-500">*</span></label>
                      <input 
                        required
                        type="text"
                        value={formData.nama}
                        onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                        placeholder="Nama Lengkap sesuai KTP"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Jenis Kelamin <span className="text-red-500">*</span></label>
                      <select
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                      >
                        {Object.entries(GENDER_DICT).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">Tempat Lahir</label>
                        <input 
                          type="text"
                          value={formData.tmpt_lhr}
                          onChange={(e) => setFormData({ ...formData, tmpt_lhr: e.target.value })}
                          placeholder="Kota/Kabupaten"
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">
                          Tanggal Lahir{' '}
                          {hitungUmur(formData.tgl_lhr) !== null && (
                            <span className="text-[#0f766e] font-semibold">
                              ({hitungUmur(formData.tgl_lhr)} thn)
                            </span>
                          )}
                        </label>
                        <input 
                          type="date"
                          value={formData.tgl_lhr}
                          onChange={(e) => setFormData({ ...formData, tgl_lhr: e.target.value })}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">Agama</label>
                        <select
                          value={formData.agama}
                          onChange={(e) => setFormData({ ...formData, agama: e.target.value })}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                        >
                          {Object.entries(AGAMA_DICT).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">Golongan Darah</label>
                        <input 
                          type="text"
                          maxLength={3}
                          value={formData.gdr}
                          onChange={(e) => setFormData({ ...formData, gdr: e.target.value })}
                          placeholder="A / B / AB / O"
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white uppercase focus:border-[#0f766e] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Akta Kelahiran</label>
                      <select
                        value={formData.akta_lhr}
                        onChange={(e) => setFormData({ ...formData, akta_lhr: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                      >
                        {Object.entries(AKTA_DICT).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Kolom 2: Keluarga & Domisili */}
                  <div className="space-y-3.5">
                    <h4 className="font-bold text-sm text-[#0f766e] uppercase tracking-wider border-b border-gray-100 pb-2">
                      2. Keluarga & Domisili
                    </h4>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">No. KK</label>
                      <input 
                        maxLength={16}
                        type="text"
                        value={formData.kk}
                        onChange={(e) => setFormData({ ...formData, kk: e.target.value.replace(/\D/g, '') })}
                        placeholder="16 Digit KK"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Nama Kepala Keluarga</label>
                      <input 
                        type="text"
                        value={formData.nama_kep_kel}
                        onChange={(e) => setFormData({ ...formData, nama_kep_kel: e.target.value })}
                        placeholder="Nama Kepala Keluarga"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Hubungan Dalam Keluarga (SHDK)</label>
                      <input 
                        type="text"
                        value={formData.shdk}
                        onChange={(e) => setFormData({ ...formData, shdk: e.target.value })}
                        placeholder="Contoh: Kepala Keluarga, Istri, Anak"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">Nama Ayah</label>
                        <input 
                          type="text"
                          value={formData.nama_ayah}
                          onChange={(e) => setFormData({ ...formData, nama_ayah: e.target.value })}
                          placeholder="Nama Ayah"
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">Nama Ibu</label>
                        <input 
                          type="text"
                          value={formData.nama_ibu}
                          onChange={(e) => setFormData({ ...formData, nama_ibu: e.target.value })}
                          placeholder="Nama Ibu"
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Dusun Wilayah</label>
                      <select
                        value={formData.dusun}
                        onChange={(e) => setFormData({ ...formData, dusun: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                      >
                        <option value="">-- Pilih Dusun (Opsional) --</option>
                        {dusuns.map(d => (
                          <option key={d.id} value={d.id}>{d.nama}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Alamat Lengkap</label>
                      <textarea
                        value={formData.alamat}
                        onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                        placeholder="Nama jalan, gang, RT/RW, dsb."
                        rows={2}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none resize-none"
                      />
                    </div>
                  </div>

                  {/* Kolom 3: Status, Perkawinan & Lainnya */}
                  <div className="space-y-3.5">
                    <h4 className="font-bold text-sm text-[#0f766e] uppercase tracking-wider border-b border-gray-100 pb-2">
                      3. Status & Lainnya
                    </h4>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Status Warga <span className="text-red-500">*</span></label>
                      <select
                        value={formData.is_warga}
                        onChange={(e) => setFormData({ ...formData, is_warga: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                      >
                        {Object.entries(IS_WARGA_DICT).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Status Perkawinan (Status Kawin)</label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                      >
                        {Object.entries(STATUS_KAWIN_DICT).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">Akta Perkawinan</label>
                        <select
                          value={formData.akta_kwn}
                          onChange={(e) => setFormData({ ...formData, akta_kwn: e.target.value })}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                        >
                          {Object.entries(AKTA_DICT).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">Kelainan Fisik</label>
                        <select
                          value={formData.klain_fsk}
                          onChange={(e) => setFormData({ ...formData, klain_fsk: e.target.value })}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                        >
                          {Object.entries(KLAIN_FSK_DICT).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    {formData.akta_kwn === '1' && (
                      <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">No. Akta Kawin</label>
                        <input 
                          type="text"
                          value={formData.no_akta_kwn}
                          onChange={(e) => setFormData({ ...formData, no_akta_kwn: e.target.value })}
                          placeholder="Nomor Akta Perkawinan"
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                        />
                      </div>
                    )}
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Pendidikan Terakhir</label>
                      <select
                        value={formData.pddk_akhir}
                        onChange={(e) => setFormData({ ...formData, pddk_akhir: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                      >
                        {Object.entries(PDDK_AKHIR_DICT).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Pekerjaan</label>
                      <input 
                        type="text"
                        value={formData.pekerjaan}
                        onChange={(e) => setFormData({ ...formData, pekerjaan: e.target.value })}
                        placeholder="Contoh: Wiraswasta, Pelajar, PNS"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                    <div className="pt-2 space-y-2">
                      <label className="text-xs font-bold text-gray-700 block">Kategori Khusus</label>
                      <div className="grid grid-cols-2 gap-3">
                        <label className="flex items-center gap-2 p-2.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 cursor-pointer text-xs font-semibold text-gray-700">
                          <input
                            type="checkbox"
                            checked={formData.pnydng_cct === '1'}
                            onChange={(e) => setFormData({ ...formData, pnydng_cct: e.target.checked ? '1' : '0' })}
                            className="h-4 w-4 rounded border-gray-300 accent-[#0f766e] cursor-pointer"
                          />
                          Disabilitas
                        </label>
                        <label className="flex items-center gap-2 p-2.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 cursor-pointer text-xs font-semibold text-gray-700">
                          <input
                            type="checkbox"
                            checked={formData.is_miskin === '1'}
                            onChange={(e) => setFormData({ ...formData, is_miskin: e.target.checked ? '1' : '0' })}
                            className="h-4 w-4 rounded border-gray-300 accent-amber-600 cursor-pointer"
                          />
                          Keluarga Miskin
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 flex justify-end gap-3 border-t border-gray-100 bg-gray-50 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2 rounded-lg text-gray-600 font-bold hover:bg-gray-200 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-lg bg-[#0f766e] text-white font-bold hover:bg-[#0d645d] transition-colors shadow-md disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                  Simpan Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Upload */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-lg text-gray-900">Unggah Data Penduduk</h3>
              <button onClick={() => setIsUploadModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Pilih Dusun (Opsional)</label>
                <select
                  value={uploadDusunId}
                  onChange={(e) => setUploadDusunId(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e] focus:outline-none transition-all bg-white"
                >
                  <option value="">-- Dinamis (Baca dari file Excel) --</option>
                  {dusuns.map(d => (
                    <option key={d.id} value={d.id}>{d.nama}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">Pilih dusun jika semua data dalam file Excel ini milik dusun yang sama.</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">File Excel (.xls, .xlsx)</label>
                <input 
                  type="file" 
                  accept=".xls,.xlsx,.csv"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e] focus:outline-none transition-all file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
                />
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100 mt-6">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-5 py-2 rounded-lg text-gray-600 font-bold hover:bg-gray-100 transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={processUpload}
                  disabled={isUploading || !selectedFile}
                  className="px-5 py-2 rounded-lg bg-[#0f766e] text-white font-bold hover:bg-[#0d645d] transition-colors shadow-md disabled:opacity-50 flex items-center gap-2"
                >
                  {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                  Mulai Proses
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}



