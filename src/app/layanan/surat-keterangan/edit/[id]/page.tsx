'use client';
import { getSessionAction } from '@/actions/auth.action';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useParams, useRouter, useSearchParams } from 'next/navigation';

const JoditEditor = dynamic(() => import('jodit-react'), { ssr: false });
import { CheckCircle, ArrowLeft, Loader2, Upload, FileText, File, Download, Image as ImageIcon, ChevronRight, Search, X, ChevronDown, ChevronUp } from 'lucide-react';
import { getMasterSuratByIdAction } from '@/actions/mastersurat.action';
import { getCurrentProfileAction } from '@/actions/auth.action';
import { getPendudukByIdAction, getPendudukByNikAction } from '@/actions/penduduk.action';
import { submitSuratAction, editSuratAction, getDataSuratByIdAction } from '@/actions/surat.action';
import { generateDocxAction } from '@/actions/generateDocx.action';
import { getAllPejabatAction } from '@/actions/pejabat.action';
import { db } from '@/lib/dexie';
import { suratService, isAppOffline } from '@/lib/suratService';
import { masterSurat2Db } from '@/lib/masterSurat2Db';
import { pejabatDb } from '@/lib/pejabatDb';

export default function EditSuratKeteranganForm() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const suratId = params.id as string;
  const isDebugMode = searchParams.get('debug') === 'true';

  const [isLoading, setIsLoading] = useState(true);
  const [masterSurat, setMasterSurat] = useState<any>(null);
  const [dataSurat, setDataSurat] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [preservedData, setPreservedData] = useState<any>(null);

  // Preserved Variable States
  const [keuchikName, setKeuchikName] = useState('');
  const [todayDate, setTodayDate] = useState('');

  // NIK Search States
  const [searchNik, setSearchNik] = useState('');
  const [isSearchingNik, setIsSearchingNik] = useState(false);
  const [nikError, setNikError] = useState('');
  const [pendudukData, setPendudukData] = useState<any>(null);

  // Form States
  const [fieldData, setFieldData] = useState<Record<string, any>>({});
  const [fullData, setFullData] = useState<Record<string, any>>({});
  const [fileData, setFileData] = useState<Record<string, string | null>>({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    fetchDataToEdit();
  }, [suratId]);

  const applyAndValidatePenduduk = (pData: any, mSurat: any) => {
    if (mSurat?.set_gender !== null && mSurat?.set_gender !== undefined && Number(mSurat.set_gender) !== 0) {
      if (String(pData.gender) !== String(mSurat.set_gender)) {
        alert('Maaf, persyaratan gender Anda tidak memenuhi syarat untuk permohonan surat ini.');
        router.push('/layanan/surat');
        return false;
      }
    }
    if (mSurat?.is_warga) {
      const isPendudukWarga = Boolean(Number(pData.is_warga));
      if (!isPendudukWarga) {
        alert('Maaf, persyaratan status warga/kependudukan Anda tidak memenuhi syarat untuk permohonan surat ini.');
        router.push('/layanan/surat');
        return false;
      }
    }

    setPendudukData(pData);

    // Auto-fill fieldData based on masterSurat.field
    const newFieldData: Record<string, any> = {};
    if (mSurat?.field) {
      Object.keys(mSurat.field).forEach(key => {
        // Map table column to form state if exists
        newFieldData[key] = pData[key] || '';
      });
    }
    setFieldData(newFieldData);

    return true;
  };

  const fetchDataToEdit = async () => {
    setIsLoading(true);
    try {
      let dSurat: any = null;
      let data: any = null;

      // 1. Fetch data_surat: prioritaskan data lokal IndexedDB jika offline
      if (isAppOffline()) {
        try {
          dSurat = await db.local_data_surat.get(Number(suratId));
        } catch (dbErr) {
          console.warn('[EditSurat] Gagal baca local_data_surat:', dbErr);
        }
      } else {
        try {
          const suratRes = await getDataSuratByIdAction(suratId);
          if (suratRes.success && suratRes.data) {
            dSurat = suratRes.data;
          }
        } catch (netErr) {
          console.warn('[EditSurat] Gagal fetch server, coba fallback local_data_surat:', netErr);
        }

        if (!dSurat) {
          try {
            dSurat = await db.local_data_surat.get(Number(suratId));
          } catch (dbErr) {
            console.warn('[EditSurat] Fallback local_data_surat gagal:', dbErr);
          }
        }
      }

      if (!dSurat) {
        setMasterSurat(null);
        return;
      }
      
      setDataSurat(dSurat);
      
      // 2. Fetch master_surat: server atau fallback masterSurat2Db
      const targetMasterId = Number(dSurat.master_id ?? dSurat.masterId);
      if (!isAppOffline()) {
        try {
          const mRes = await getMasterSuratByIdAction(String(targetMasterId));
          if (mRes.success && mRes.data) {
            data = mRes.data;
          }
        } catch (netErr) {
          console.warn('[EditSurat] Gagal fetch master dari server:', netErr);
        }
      }

      if (!data && masterSurat2Db) {
        try {
          data = await masterSurat2Db.local_master_surat2.get(targetMasterId);
        } catch (mDbErr) {
          console.warn('[EditSurat] Gagal baca masterSurat2Db:', mDbErr);
        }
      }

      if (!data && dSurat.master) {
        data = {
          id: targetMasterId,
          title: dSurat.master.title || 'Surat Keterangan',
          template: dSurat.master.template || ''
        };
      }

      if (!data) {
        setMasterSurat(null);
        return;
      }
      
      setMasterSurat(data);

      // Fetch Keuchik and Date
      const todayStr = new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
      setTodayDate(todayStr);
      let fetchedKeuchik = '';

      if (!isAppOffline()) {
        try {
          const pRes = await getAllPejabatAction();
          if (pRes.success && pRes.data) {
            const k = pRes.data.find((x: any) => x.slug?.toLowerCase() === 'keuchik');
            if (k) {
              fetchedKeuchik = k.title;
              setKeuchikName(k.title);
            }
          }
        } catch { }
      }

      if (!fetchedKeuchik && pejabatDb) {
        try {
          const cachedPejabat = await pejabatDb.local_data_pejabat.toArray();
          const k = cachedPejabat.find((x: any) => x.slug?.toLowerCase() === 'keuchik');
          if (k && k.title) {
            fetchedKeuchik = k.title;
            setKeuchikName(k.title);
          }
        } catch { }
      }

      // Initialize Preserved Data from existing field JSON
      const dbField = dSurat.field || {};
      setPreservedData({
        header: dbField.header || data.header || '',
        keterangan: dbField.keterangan || data.keterangan || '',
        keuchik: dbField.keuchik || fetchedKeuchik,
        nosurat: dSurat.nosurat || dbField.nosurat || '',
        today: dbField.today || todayStr
      });

      // Populate file state from existing DB field
      const fileKeys = data.file ? Object.keys(data.file) : [];
      const initFileData: any = {};
      fileKeys.forEach(k => {
        initFileData[k] = dbField[`file_${k}`] || null;
      });
      setFileData(initFileData);

      // Fetch Profile for Role context
      if (!isAppOffline()) {
        try {
          const profRes = await getCurrentProfileAction();
          if (profRes.success && profRes.profile) {
            setUserProfile(profRes.profile);
          }
        } catch { }
      }

      if (typeof window !== 'undefined') {
        const cachedMeta = sessionStorage.getItem('user_profile_meta');
        if (cachedMeta) {
          try { setUserProfile(JSON.parse(cachedMeta)); } catch { }
        }
      }

      // Pre-fill existing data from dbField
      const extractedFields: any = {};
      const extractedFulls: any = {};
      
      // Separate the JSON fields according to the master schema
      if (data.field) {
        Object.keys(data.field).forEach(k => extractedFields[k] = dbField[k] || '');
      }
      if (data.full) {
        Object.keys(data.full).forEach(k => extractedFulls[k] = dbField[k] || '');
      }
      
      setFieldData(extractedFields);
      setFullData(extractedFulls);
      
      // Finally, set NIK and load Penduduk
      if (dSurat.nik) {
        setSearchNik(dSurat.nik);
        const pendRes = await getPendudukByNikAction(dSurat.nik);
        if (pendRes.success && pendRes.data) {
          setPendudukData(pendRes.data);
        }
      }

    } catch (error) {
      console.error('Error fetching data for edit:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePreviewTemplate = async () => {
    if (!masterSurat?.template) return;
    setIsPreviewLoading(true);
    try {
      // Collect all variables available for substitution
      const docData = {
        ...preservedData,
        ...pendudukData,
        ...fieldData,
        ...fullData
      };

      const res = await generateDocxAction(masterSurat.template, docData, searchNik || 'temp');

      if (!res.success) {
        throw new Error(res.error || 'Gagal menyiapkan preview dokumen');
      }
      // Provide the public link to the generated document for Google Docs Viewer
      // from the Supabase Storage URL returned by the Action
      const generatedUrl = `${res.url}?v=${Date.now()}`;
      setPreviewUrl(generatedUrl);
    } catch (error: any) {
      console.error(error);
      alert(`Gagal membuat preview dokumen: ${error.message}`);
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleSearchNik = async () => {
    if (!searchNik || searchNik.length < 16) {
      setNikError('Masukkan NIK yang valid (16 digit)');
      return;
    }

    setIsSearchingNik(true);
    setNikError('');
    try {
      const res = await getPendudukByNikAction(searchNik);
      const data = res.data;
      const error = !res.success;

      if (error || !data) {
        setNikError('Data NIK tidak ditemukan di database gampong.');
        setPendudukData(null);
        setFieldData({});
      } else {
        // Validate demographics before setting data
        const isValid = applyAndValidatePenduduk(data, masterSurat);
        if (!isValid) return;
      }
    } catch (error) {
      setNikError('Terjadi kesalahan sistem saat mencari NIK.');
    } finally {
      setIsSearchingNik(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, fieldKey: string) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFileData(prev => ({ ...prev, [fieldKey]: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendudukData) {
      alert('Silakan verifikasi NIK terlebih dahulu!');
      return;
    }

    // Check mandatory files
    let hasError = false;
    if (masterSurat?.file) {
      Object.keys(masterSurat.file).forEach(k => {
        if (masterSurat.file[k].mandatory && !fileData[k]) {
          alert(`File ${masterSurat.file[k].text} wajib diunggah!`);
          hasError = true;
        }
      });
    }
    if (hasError) return;

    setIsSubmitting(true);

    // Call API Route
    try {
      const payload = {
        nik: searchNik,
        masterId: masterSurat.id,
        userId: null as string | null,
        fieldData,
        fullData,
        fileData,
        preservedData,
        dusun: pendudukData.dusun,
        nosurat: preservedData?.nosurat || ''
      };

      const mergedField = {
        ...(dataSurat?.field || {}),
        ...fieldData,
        ...fullData,
        ...fileData,
        preservedData
      };

      // Jika offline: simpan langsung perubahan ke IndexedDB local_data_surat via Offline Mutation Engine
      if (isAppOffline()) {
        await suratService.mutateSuratFieldOffline(Number(suratId), mergedField, payload.nosurat);
        setIsSubmitting(false);
        setMessage('Perubahan data surat berhasil disimpan secara offline di IndexedDB (local_data_surat).');
        alert('Mode Offline: Perubahan berhasil disimpan di IndexedDB lokal. Data akan disinkronkan ke server saat kembali online.');
        return;
      }

      try {
        const { session } = await getSessionAction();
        payload.userId = session?.user?.id || null;

        const res = await editSuratAction(suratId, payload);

        if (!res.success) {
          throw new Error(res.error || 'Gagal menyimpan perubahan data surat.');
        }

        // Sinkronkan juga ke cache IndexedDB lokal
        await suratService.mutateSuratFieldOffline(Number(suratId), mergedField, payload.nosurat);

        setTimeout(() => {
          setIsSubmitting(false);
          setMessage('Perubahan data surat berhasil disimpan!');
        }, 1200);
      } catch (netErr: any) {
        console.warn('Mode offline terdeteksi saat menyimpan perubahan:', netErr);
        await suratService.mutateSuratFieldOffline(Number(suratId), mergedField, payload.nosurat);
        setIsSubmitting(false);
        setMessage('Perubahan data surat berhasil disimpan secara offline di IndexedDB (local_data_surat).');
        alert('Mode Offline: Perubahan berhasil disimpan di IndexedDB lokal.');
      }
    } catch (err: any) {
      console.error(err);

      const errorMessage = err.message || '';
      alert(errorMessage || 'Terjadi kesalahan sistem saat menyimpan perubahan.');

      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Memuat formulir layanan...</div>
      </div>
    );
  }

  if (!masterSurat) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center flex-col gap-4">
        <FileText size={64} className="text-gray-300" />
        <h2 className="text-xl font-bold text-gray-700">Layanan Surat Tidak Ditemukan</h2>
        <p className="text-gray-500">Surat yang Anda cari mungkin tidak aktif atau telah dihapus.</p>
        <Link href="/layanan/surat" className="text-[#0f766e] font-semibold hover:underline mt-4">
          &larr; Kembali ke Daftar Layanan
        </Link>
      </div>
    );
  }

  // Parse JSON definitions
  const fieldConfig = masterSurat.field || {};
  const fullConfig = masterSurat.full || {};
  const fileConfig = masterSurat.file || {};

  return (
    <main className="min-h-screen bg-gray-50 pb-20">
      {/* Header Navigation */}
      <nav className="w-full border-b border-gray-200 bg-white px-6 py-4 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center flex-wrap gap-2 text-sm">
              <Link href="/" className="text-gray-600 hover:text-[#0f766e]">Beranda</Link>
              <ChevronRight size={16} className="text-gray-400" />
              <Link href="/layanan/surat" className="text-gray-600 hover:text-[#0f766e]">Layanan Surat</Link>
              <ChevronRight size={16} className="text-gray-400" />
              <span className="text-[#0f766e] font-semibold truncate max-w-[200px]">{masterSurat.kode}</span>
            </div>
            <Link
              href="/layanan/surat-keterangan/status"
              className="inline-flex items-center justify-center rounded-lg bg-[#0f766e] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#084d48] shadow-sm"
            >
              Cek Status Permohonan
            </Link>
          </div>
        </div>
      </nav>

      <section className="px-6 py-12 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-4xl">
          <div className="mb-10 text-center">
            <span className="inline-block px-3 py-1 bg-teal-100 text-teal-800 text-xs font-bold rounded-full mb-3 uppercase tracking-wider border border-teal-200">
              {masterSurat.kode}
            </span>
            <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">Edit Data: {masterSurat.title}</h1>
            <p className="mt-4 text-gray-600">Perbarui data permohonan yang telah dibuat sebelumnya.</p>
          </div>

          <div className="grid gap-8 lg:grid-cols-1">
            {/* Form Section */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
              <form onSubmit={handleSubmit} className="space-y-8">
                {/* 1. Verifikasi NIK (Master Warga) */}
                <div className="space-y-4">
                  <h3 className="font-bold text-gray-900 border-l-4 border-[#0f766e] pl-3 text-lg flex items-center justify-between">
                    1. Identitas Pemohon
                    {pendudukData && (
                      <span className="text-xs font-bold bg-green-100 text-green-700 px-2 py-1 rounded-md flex items-center gap-1">
                        <CheckCircle size={12} /> NIK Terverifikasi
                      </span>
                    )}
                  </h3>
                  <div className="bg-gray-50 p-5 rounded-xl border border-gray-200">
                    <label className="text-sm font-bold text-gray-700 block mb-2">Verifikasi NIK Warga</label>
                    <div className="flex gap-3">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                          type="text"
                          maxLength={16}
                          value={searchNik}
                          onChange={(e) => setSearchNik(e.target.value.replace(/\D/g, ''))}
                          placeholder="Masukkan 16 digit NIK Anda..."
                          className={`w-full rounded-lg border border-gray-300 pl-11 pr-4 py-3 focus:border-[#0f766e] focus:outline-none focus:ring-1 focus:ring-[#0f766e] transition-all ${!!pendudukData || userProfile?.role !== 'operator' ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''}`}
                          readOnly={userProfile?.role !== 'operator'}
                        />
                      </div>
                      {!pendudukData ? (
                        <button
                          type="button"
                          onClick={handleSearchNik}
                          disabled={isSearchingNik || searchNik.length < 16}
                          className="bg-[#0f766e] text-white px-6 py-3 rounded-lg font-bold hover:bg-[#0d645d] transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          {isSearchingNik ? 'Mencari...' : 'Cek NIK'}
                        </button>
                      ) : (userProfile?.role === 'operator') ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPendudukData(null);
                            setFieldData({});
                            setSearchNik('');
                          }}
                          className="bg-gray-200 text-gray-700 px-6 py-3 rounded-lg font-bold hover:bg-gray-300 transition-colors whitespace-nowrap"
                        >
                          Ganti NIK
                        </button>
                      ) : null}
                    </div>
                    {nikError && <p className="text-red-500 text-sm mt-2 font-medium">{nikError}</p>}
                    {!pendudukData && !nikError && (
                      <p className="text-gray-500 text-xs mt-2">Data Anda akan terisi otomatis setelah NIK terverifikasi dengan database kependudukan desa.</p>
                    )}
                  </div>
                </div>

                {/* 2. Parameter Field (Auto-filled) */}
                {pendudukData && Object.keys(fieldConfig).length > 0 && (
                  <div className="space-y-4 animate-in fade-in duration-500 slide-in-from-top-4">
                    <h3 className="font-bold text-gray-900 border-l-4 border-[#0f766e] pl-3 text-lg">
                      2. Data Diri (Otomatis)
                    </h3>
                    <div className="grid gap-6 md:grid-cols-2 bg-white p-5 rounded-xl border border-gray-200">
                      {Object.keys(fieldConfig).map(key => {
                        const config = fieldConfig[key];
                        const isSelect = typeof config.option === 'object' && config.option !== null;
                        return (
                          <div key={key} className="space-y-2">
                            <label className="text-sm font-bold text-gray-700 capitalize">
                              {config.text || key} <span className="text-gray-400 font-normal lowercase text-xs">(key: {key})</span> {config.mandatory && <span className="text-red-500">*</span>}
                            </label>
                            {isSelect ? (
                              <select
                                disabled
                                required={config.mandatory}
                                value={fieldData[key] || ''}
                                onChange={e => setFieldData(prev => ({ ...prev, [key]: e.target.value }))}
                                className="w-full rounded-lg border border-gray-200 bg-gray-100 px-4 py-2.5 text-gray-600 appearance-none cursor-not-allowed focus:outline-none transition-all"
                              >
                                <option value="">-- Pilih --</option>
                                {Object.entries(config.option).map(([optVal, optLabel]) => (
                                  <option key={optVal} value={optVal}>{optLabel as string}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                readOnly
                                required={config.mandatory}
                                type="text"
                                value={fieldData[key] || ''}
                                onChange={e => setFieldData(prev => ({ ...prev, [key]: e.target.value }))}
                                className="w-full rounded-lg border border-gray-200 bg-gray-100 px-4 py-2.5 text-gray-600 cursor-not-allowed focus:outline-none transition-all"
                              />
                            )}
                            <p className="text-[10px] text-[#0f766e] font-medium">Terisi otomatis dari pangkalan data</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. Parameter Full (Free Input) */}
                {pendudukData && Object.keys(fullConfig).length > 0 && (
                  <div className="space-y-4 animate-in fade-in duration-500 slide-in-from-top-4 delay-100">
                    <h3 className="font-bold text-gray-900 border-l-4 border-[#0f766e] pl-3 text-lg">
                      3. Data Tambahan
                    </h3>
                    <div className="grid gap-6 md:grid-cols-2 bg-white p-5 rounded-xl border border-gray-200">
                      {Object.keys(fullConfig).map(key => {
                        const config = fullConfig[key];
                        const isSelect = typeof config.option === 'object' && config.option !== null;
                        return (
                          <div key={key} className="space-y-2">
                            <label className="text-sm font-bold text-gray-700 capitalize">
                              {config.text || key} <span className="text-gray-400 font-normal lowercase text-xs">(key: {key})</span> {config.mandatory && <span className="text-red-500">*</span>}
                            </label>
                            {isSelect ? (
                              <select
                                required={config.mandatory}
                                value={fullData[key] || ''}
                                onChange={e => setFullData(prev => ({ ...prev, [key]: e.target.value }))}
                                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 focus:border-[#0f766e] focus:outline-none focus:ring-1 focus:ring-[#0f766e] transition-all"
                              >
                                <option value="">-- Pilih {config.text || key} --</option>
                                {Object.entries(config.option).map(([optKey, optVal]) => (
                                  <option key={optKey} value={optKey}>{String(optVal)}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                required={config.mandatory}
                                value={fullData[key] || ''}
                                onChange={e => setFullData(prev => ({ ...prev, [key]: e.target.value }))}
                                placeholder={`Masukkan ${config.text || key}`}
                                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:border-[#0f766e] focus:outline-none focus:ring-1 focus:ring-[#0f766e] transition-all"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. Dokumen Pendukung (File Upload) */}
                {pendudukData && Object.keys(fileConfig).length > 0 && (
                  <div className="space-y-4 pt-2 animate-in fade-in duration-500 slide-in-from-top-4 delay-200">
                    <h3 className="font-bold text-gray-900 border-l-4 border-[#0f766e] pl-3 text-lg">
                      4. Dokumen Pendukung
                    </h3>

                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {Object.keys(fileConfig).map(key => {
                        const config = fileConfig[key];
                        const hasFile = !!fileData[key];
                        return (
                          <div key={key} className="space-y-2">
                            <label className="text-xs font-bold text-gray-600 uppercase">
                              {config.text || key} <span className="text-gray-400 font-normal lowercase">(key: {key})</span> {config.mandatory && <span className="text-red-500">*</span>}
                            </label>
                            <div className={`relative h-32 w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center transition-all ${hasFile ? 'bg-teal-50 border-teal-300' : 'bg-gray-50 border-gray-300 hover:border-[#0f766e] hover:bg-gray-100'}`}>
                              {hasFile ? (
                                <div className="text-center p-2">
                                  <CheckCircle size={24} className="text-teal-600 mx-auto mb-1" />
                                  <p className="text-[10px] text-teal-700 truncate max-w-full font-semibold">Berhasil dipilih</p>
                                  <button
                                    type="button"
                                    onClick={() => setFileData(prev => ({ ...prev, [key]: null }))}
                                    className="mt-2 text-[10px] font-bold text-red-500 hover:underline px-2 py-1 bg-red-50 rounded"
                                  >
                                    Hapus
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <Upload size={20} className="text-gray-400 mb-2" />
                                  <p className="text-[10px] text-gray-500 text-center px-4">Klik untuk upload lampiran</p>
                                </>
                              )}
                              <input
                                type="file"
                                accept="image/*,.pdf"
                                required={config.mandatory && !hasFile}
                                onChange={e => handleFileUpload(e, key)}
                                className="absolute inset-0 opacity-0 cursor-pointer"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 5. Data Tambahan (Preserved Variables) */}
                {pendudukData && (
                  <div className="space-y-4 pt-2 animate-in fade-in duration-500 slide-in-from-top-4 delay-300">
                    <h3 className="font-bold text-gray-900 border-l-4 border-[#0f766e] pl-3 text-lg">
                      5. Atribut Utama
                    </h3>
                    <div className="grid gap-6 md:grid-cols-2 bg-white p-5 rounded-xl border border-gray-200">
                      {preservedData && Object.keys(preservedData).map(key => (
                        <div key={key} className={`space-y-2 ${key === 'keterangan' ? 'md:col-span-2' : ''}`}>
                          <label className="text-sm font-bold text-gray-700 capitalize">
                            {key === 'keuchik' ? 'Keuchik' :
                              key === 'today' ? 'Tanggal Pengajuan' :
                                key === 'nosurat' ? 'Nomor Surat' :
                                  key === 'header' ? 'Header Surat' :
                                    key === 'keterangan' ? 'Keterangan Tambahan' : key} <span className="text-gray-400 font-normal lowercase text-xs">(key: {key})</span>
                          </label>
                          {key === 'keterangan' ? (
                            <div className="bg-white rounded-lg border border-gray-300 overflow-hidden">
                              <JoditEditor
                                value={preservedData[key] || ''}
                                config={{
                                  readonly: false,
                                  height: 250,
                                  placeholder: 'Masukkan keterangan tambahan...',
                                  toolbarButtonSize: 'small'
                                }}
                                onBlur={(newContent) => setPreservedData((prev: any) => ({ ...prev, [key]: newContent }))}
                              />
                            </div>
                          ) : (
                            <input
                              id={key}
                              name={key}
                              readOnly={key === 'header' ? false : true}
                              type={key === 'today' ? 'text' : 'text'}
                              value={preservedData[key] || ''}
                              onChange={(e) => {
                                if (key === 'header') {
                                  setPreservedData((prev: any) => ({ ...prev, [key]: e.target.value }));
                                }
                              }}
                              placeholder={key === 'nosurat' ? '[Otomatis/Menunggu Verifikasi]' : ''}
                              className={`w-full rounded-lg border px-4 py-2.5 focus:outline-none transition-all ${key === 'header'
                                  ? 'border-gray-300 bg-white text-gray-900 focus:border-[#0f766e] focus:ring-1 focus:ring-[#0f766e]'
                                  : 'border-gray-200 bg-gray-100 text-gray-600 cursor-not-allowed'
                                }`}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Submit Action */}
                <div className="pt-8 grid grid-cols-1 md:grid-cols-12 gap-4">
                  {masterSurat?.template ? (
                    <>
                      <button
                        type="button"
                        disabled={isPreviewLoading}
                        onClick={handlePreviewTemplate}
                        className="col-span-1 md:col-span-6 rounded-xl bg-white border-2 border-[#0f766e] py-4 font-bold text-[#0f766e] transition-all hover:bg-teal-50 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <FileText size={20} />
                        {isPreviewLoading ? 'Menyiapkan Preview...' : 'Preview Template Surat'}
                      </button>
                      <button
                        disabled={isSubmitting || !pendudukData}
                        type="submit"
                        className="col-span-1 md:col-span-6 rounded-xl bg-gradient-to-r from-[#0f766e] to-[#0d645d] py-4 font-bold text-white shadow-lg shadow-teal-500/20 transition-all hover:scale-[1.01] hover:shadow-xl hover:shadow-teal-500/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                      >
                        {isSubmitting ? 'Menyimpan Perubahan...' : 'Simpan Perubahan Surat'}
                      </button>
                    </>
                  ) : (
                    <button
                      disabled={isSubmitting || !pendudukData}
                      type="submit"
                      className="col-span-1 md:col-span-12 rounded-xl bg-gradient-to-r from-[#0f766e] to-[#0d645d] py-4 font-bold text-white shadow-lg shadow-teal-500/20 transition-all hover:scale-[1.01] hover:shadow-xl hover:shadow-teal-500/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                    >
                      {isSubmitting ? 'Menyimpan Perubahan...' : 'Simpan Perubahan Surat'}
                    </button>
                  )}
                  {message && (
                    <div className="col-span-1 md:col-span-12 mt-2 p-5 rounded-xl bg-green-50 border border-green-200 text-center flex flex-col items-center justify-center gap-3 animate-in zoom-in duration-300">
                      <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                        <CheckCircle className="text-green-600" size={20} />
                      </div>
                      <p className="text-sm font-semibold text-green-800">{message}</p>
                      <Link href="/layanan/surat-keterangan/status" className="inline-flex items-center gap-1 text-xs font-bold text-white bg-green-600 px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
                        Pergi ke Halaman Pelacakan &rarr;
                      </Link>
                    </div>
                  )}
                </div>
              </form>
            </div>

            {/* 5. Data Debugging Section (JSON Dump) */}
            {isDebugMode && (
              <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-900 border-l-4 border-gray-500 pl-3 text-lg">
                    Data Debugging (Developer View)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowDebug(!showDebug)}
                    className="text-gray-500 text-sm font-semibold hover:underline flex items-center gap-1"
                  >
                    {showDebug ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    {showDebug ? "Sembunyikan" : "Tampilkan"} Data
                  </button>
                </div>
                <div className={`${showDebug ? "grid" : "hidden"} gap-6 md:grid-cols-2`}>
                  <div className="bg-gray-900 p-4 rounded-xl overflow-x-auto text-xs text-green-400 font-mono shadow-inner">
                    <p className="text-gray-400 mb-2 border-b border-gray-700 pb-1">Penduduk Data (User)</p>
                    <pre>{JSON.stringify(pendudukData, null, 2) || 'Belum ada data penduduk dimuat.'}</pre>
                  </div>
                  <div className="bg-gray-900 p-4 rounded-xl overflow-x-auto text-xs text-blue-400 font-mono shadow-inner">
                    <p className="text-gray-400 mb-2 border-b border-gray-700 pb-1">Master Surat Detail</p>
                    <pre>{JSON.stringify(masterSurat, null, 2)}</pre>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </section>

      {/* Preview Modal for Template Docx */}
      {previewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-4xl h-[85vh] rounded-2xl shadow-xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
              <h2 className="text-lg font-bold text-gray-800">Preview Template Dokumen (.docx)</h2>
              <button
                onClick={() => setPreviewUrl(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={24} />
              </button>
            </div>
            <div className="flex-1 bg-gray-100 p-2 relative">
              <iframe
                src={`https://docs.google.com/gview?url=${encodeURIComponent(previewUrl)}&embedded=true`}
                className="w-full h-full rounded bg-white shadow-sm"
                title="Document Preview"
              />
            </div>
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end shrink-0">
              <a
                href={previewUrl}
                download
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 bg-[#0f766e] text-white px-5 py-2.5 rounded-lg font-bold hover:bg-[#0d645d] transition-colors"
              >
                <FileText size={18} />
                Download Original File
              </a>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
