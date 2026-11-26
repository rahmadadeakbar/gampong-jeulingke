'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getPendudukByIdAction, savePendudukAction, deletePendudukAction } from '@/actions/penduduk.action';
import { getAllDusunAction } from '@/actions/dusun.action';
import { getPendudukProfileAction, setPendudukAuthAction, resetPendudukPasswordAction } from '@/actions/profile.action';
import { ArrowLeft, User, MapPin, FileText, CheckCircle, Loader2, Activity, Edit2, Trash2, Save, X, KeyRound, ShieldAlert, Heart, Briefcase, FileBadge } from 'lucide-react';
import { 
  GENDER_DICT, STATUS_KAWIN_DICT, AKTA_DICT, KLAIN_FSK_DICT, 
  PNYDNG_CCT_DICT, AGAMA_DICT, PDDK_AKHIR_DICT, IS_WARGA_DICT, getDictLabel,
  formatTanggalLahir, toInputDateValue, hitungUmur
} from '@/libs/dictionary';

export default function DetailPendudukPage() {
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [dusuns, setDusuns] = useState<any[]>([]);
  const [profileData, setProfileData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Auth state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authPassword, setAuthPassword] = useState('');
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState<any>({});

  useEffect(() => {
    fetchDusuns();
    if (params.id) {
      fetchData(params.id as string);
      fetchProfile(params.id as string);
    }
  }, [params.id]);

  const fetchDusuns = async () => {
    const { data: dData, success } = await getAllDusunAction();
    if (success && dData) setDusuns(dData);
  };

  const fetchProfile = async (id: string) => {
    try {
      const { success, data } = await getPendudukProfileAction(id);
      if (success) {
        setProfileData(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchData = async (id: string) => {
    setIsLoading(true);
    try {
      const { success, data, error } = await getPendudukByIdAction(id);
      if (!success) throw new Error(error);
      setData(data);
      // Initialize form
      setFormData({
        nik: data.nik || '',
        nama: data.nama || '',
        kk: data.kk || '',
        alamat: data.alamat || '',
        dusun: data.dusun || '',
        gender: data.gender?.toString() || '1',
        is_warga: data.is_warga?.toString() || '1',
        tmpt_lhr: data.tmpt_lhr || '',
        tgl_lhr: toInputDateValue(data.tgl_lhr),
        status: data.status?.toString() || '0',
        akta_kwn: data.akta_kwn?.toString() || '0',
        no_akta_kwn: data.no_akta_kwn || '',
        gdr: data.gdr || '',
        klain_fsk: data.klain_fsk?.toString() || '0',
        pnydng_cct: data.pnydng_cct?.toString() || '0',
        is_miskin: data.is_miskin?.toString() || '0',
        shdk: data.shdk || '',
        akta_lhr: data.akta_lhr?.toString() || '0',
        agama: data.agama?.toString() || '1',
        pddk_akhir: data.pddk_akhir?.toString() || '0',
        pekerjaan: data.pekerjaan || '',
        nama_ibu: data.nama_ibu || '',
        nama_ayah: data.nama_ayah || '',
        nama_kep_kel: data.nama_kep_kel || ''
      });
    } catch (err: any) {
      setError(err.message || 'Gagal mengambil data penduduk');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Yakin ingin menghapus data penduduk ini? Data yang terhapus tidak dapat dikembalikan.')) return;
    try {
      const { success, error } = await deletePendudukAction(params.id as string);
      if (!success) throw new Error(error);
      router.push('/operator/data-penduduk');
    } catch (error: any) {
      alert(`Gagal menghapus: ${error.message}`);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload: any = {
        id: params.id,
        ...formData,
        dusun: formData.dusun || null,
        gender: parseInt(formData.gender),
        is_warga: parseInt(formData.is_warga),
        status: parseInt(formData.status),
        akta_kwn: parseInt(formData.akta_kwn),
        klain_fsk: parseInt(formData.klain_fsk),
        pnydng_cct: parseInt(formData.pnydng_cct),
        is_miskin: parseInt(formData.is_miskin || '0'),
        akta_lhr: parseInt(formData.akta_lhr),
        agama: parseInt(formData.agama),
        pddk_akhir: parseInt(formData.pddk_akhir)
      };

      const { success, error } = await savePendudukAction(payload);
      if (!success) throw new Error(error);

      setIsEditing(false);
      fetchData(params.id as string);
    } catch (error: any) {
      alert(`Gagal menyimpan: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authPassword || authPassword.length < 6) return alert("Password minimal 6 karakter.");
    setIsAuthSubmitting(true);
    try {
      if (profileData) {
        // Reset password
        const { success, error } = await resetPendudukPasswordAction(profileData.user_id, authPassword);
        if (!success) throw new Error(error);
        alert("Password berhasil direset!");
      } else {
        // Set Auth
        const email = `${data.nik}@jeulingke.desa.id`;
        const { success, error } = await setPendudukAuthAction(params.id as string, email, authPassword, data.nama);
        if (!success) throw new Error(error);
        alert("Akun login berhasil dibuat!");
        fetchProfile(params.id as string);
      }
      setIsAuthModalOpen(false);
      setAuthPassword('');
    } catch (error: any) {
      alert(`Gagal menyimpan kredensial: ${error.message}`);
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-[#0f766e] mb-4" size={40} />
        <p className="text-gray-500 font-medium">Memuat profil penduduk...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="bg-red-50 text-red-600 p-6 rounded-xl flex flex-col items-center text-center max-w-md shadow-sm border border-red-100 mb-6">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <Activity size={24} className="text-red-600" />
          </div>
          <h2 className="text-lg font-bold mb-2">Oops, Terjadi Kesalahan</h2>
          <p>{error || 'Data penduduk tidak ditemukan'}</p>
        </div>
        <button onClick={() => router.back()} className="px-6 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 font-medium flex items-center gap-2 shadow-sm transition-colors">
          <ArrowLeft size={18} /> Kembali ke Data Penduduk
        </button>
      </div>
    );
  }

  const umur = hitungUmur(data.tgl_lhr);

  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1), transparent), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.05), transparent)' }} />
        <div className="relative z-10 mx-auto max-w-5xl">
          <div className="mb-8 flex justify-between items-center">
            <button onClick={() => router.push('/operator/data-penduduk')} className="inline-flex items-center gap-2 text-white/80 hover:text-white transition-colors text-sm font-medium group cursor-pointer">
              <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> 
              Kembali ke Database
            </button>
            <div className="flex flex-wrap gap-2 sm:gap-3">
              {!isEditing && (
                <>
                  <button onClick={() => setIsAuthModalOpen(true)} className="inline-flex items-center gap-2 bg-blue-500/20 hover:bg-blue-500/40 text-blue-100 px-4 py-2 rounded-lg text-sm font-bold border border-blue-500/30 transition-colors cursor-pointer">
                    <KeyRound size={16} /> {profileData ? 'Reset Password' : 'Buat Akun Login'}
                  </button>
                  <button onClick={() => setIsEditing(true)} className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-sm font-bold border border-white/20 transition-colors cursor-pointer">
                    <Edit2 size={16} /> Edit
                  </button>
                  <button onClick={handleDelete} className="inline-flex items-center gap-2 bg-red-500/20 hover:bg-red-500/40 text-red-100 px-4 py-2 rounded-lg text-sm font-bold border border-red-500/30 transition-colors cursor-pointer">
                    <Trash2 size={16} /> Hapus
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="w-24 h-24 rounded-2xl bg-white/20 flex items-center justify-center flex-shrink-0 border-2 border-white/30 backdrop-blur-sm shadow-lg">
              <User size={48} className="text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white/80 uppercase tracking-[0.2em] mb-1.5">Profil Penduduk</p>
              <h1 className="text-3xl font-bold text-white sm:text-4xl mb-3">{data.nama}</h1>
              <div className="flex flex-wrap items-center gap-3 text-white/90">
                <span className="font-mono bg-black/20 px-3 py-1 rounded-md text-sm font-medium shadow-inner border border-white/10">{data.nik}</span>
                {data.is_warga === 1 ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-green-500/20 text-green-50 px-3 py-1 rounded-full border border-green-400/30 backdrop-blur-md">
                    <CheckCircle size={14} /> Warga Terdaftar
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-amber-500/20 text-amber-50 px-3 py-1 rounded-full border border-amber-400/30 backdrop-blur-md">
                    Titipan / Bukan Warga
                  </span>
                )}
                {umur !== null && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/15 text-white px-3 py-1 rounded-full border border-white/25 backdrop-blur-md">
                    Umur: {umur} Tahun
                  </span>
                )}
                {profileData && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-blue-500/20 text-blue-50 px-3 py-1 rounded-full border border-blue-400/30 backdrop-blur-md">
                    <ShieldAlert size={14} /> Akun Aktif ({profileData.email})
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl border border-gray-100 overflow-hidden mb-12">
          {isEditing ? (
            <form onSubmit={handleSave} className="p-6 sm:p-8">
              <div className="flex items-center justify-between mb-6 pb-6 border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Edit2 size={24} className="text-[#0f766e]" /> Lengkapi Data Penduduk
                </h2>
                <button type="button" onClick={() => setIsEditing(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                  <X size={24} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                {/* Kolom NIK dkk */}
                <div className="space-y-4">
                  <h3 className="font-bold text-gray-800 border-b pb-2 mb-4">Identitas Utama</h3>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">NIK <span className="text-red-500">*</span></label>
                    <input required maxLength={16} type="text" value={formData.nik} onChange={(e) => setFormData({...formData, nik: e.target.value.replace(/\D/g, '')})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Nama Lengkap <span className="text-red-500">*</span></label>
                    <input required type="text" value={formData.nama} onChange={(e) => setFormData({...formData, nama: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Jenis Kelamin</label>
                    <select value={formData.gender} onChange={(e) => setFormData({...formData, gender: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white">
                      <option value="1">Laki-laki</option>
                      <option value="2">Perempuan</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Tempat Lahir</label>
                    <input type="text" value={formData.tmpt_lhr} onChange={(e) => setFormData({...formData, tmpt_lhr: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">
                      Tanggal Lahir{' '}
                      {hitungUmur(formData.tgl_lhr) !== null && (
                        <span className="text-xs font-semibold text-[#0f766e]">
                          (Umur: {hitungUmur(formData.tgl_lhr)} Tahun)
                        </span>
                      )}
                    </label>
                    <input type="date" value={formData.tgl_lhr} onChange={(e) => setFormData({...formData, tgl_lhr: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Agama</label>
                    <select value={formData.agama} onChange={(e) => setFormData({...formData, agama: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white">
                      {Object.entries(AGAMA_DICT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Golongan Darah</label>
                    <input type="text" maxLength={3} value={formData.gdr} onChange={(e) => setFormData({...formData, gdr: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white uppercase" />
                  </div>
                </div>

                {/* Kolom Domisili & Keluarga */}
                <div className="space-y-4">
                  <h3 className="font-bold text-gray-800 border-b pb-2 mb-4">Keluarga & Domisili</h3>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">No. KK</label>
                    <input maxLength={16} type="text" value={formData.kk} onChange={(e) => setFormData({...formData, kk: e.target.value.replace(/\D/g, '')})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Nama Kepala Keluarga</label>
                    <input type="text" value={formData.nama_kep_kel} onChange={(e) => setFormData({...formData, nama_kep_kel: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Status Hubungan Dlm Keluarga</label>
                    <input type="text" value={formData.shdk} onChange={(e) => setFormData({...formData, shdk: e.target.value})} placeholder="Contoh: Anak, Istri" className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Nama Ayah</label>
                    <input type="text" value={formData.nama_ayah} onChange={(e) => setFormData({...formData, nama_ayah: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Nama Ibu</label>
                    <input type="text" value={formData.nama_ibu} onChange={(e) => setFormData({...formData, nama_ibu: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Dusun / Wilayah</label>
                    <select value={formData.dusun} onChange={(e) => setFormData({...formData, dusun: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white">
                      <option value="">-- Pilih Dusun (Opsional) --</option>
                      {dusuns.map(d => <option key={d.id} value={d.id}>{d.nama}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Alamat Lengkap</label>
                    <textarea value={formData.alamat} onChange={(e) => setFormData({...formData, alamat: e.target.value})} rows={2} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white resize-none" />
                  </div>
                </div>

                {/* Kolom Status Tambahan */}
                <div className="space-y-4">
                  <h3 className="font-bold text-gray-800 border-b pb-2 mb-4">Status Tambahan</h3>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Status Warga</label>
                    <select value={formData.is_warga} onChange={(e) => setFormData({...formData, is_warga: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white">
                      {Object.entries(IS_WARGA_DICT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Status Perkawinan</label>
                    <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white">
                      {Object.entries(STATUS_KAWIN_DICT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Memiliki Akta Kawin</label>
                    <select value={formData.akta_kwn} onChange={(e) => setFormData({...formData, akta_kwn: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white">
                      <option value="0">Tidak Ada</option>
                      <option value="1">Ada</option>
                    </select>
                  </div>
                  {formData.akta_kwn === '1' && (
                    <div>
                      <label className="text-sm font-bold text-gray-700 block mb-1">No. Akta Kawin</label>
                      <input type="text" value={formData.no_akta_kwn} onChange={(e) => setFormData({...formData, no_akta_kwn: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white" />
                    </div>
                  )}
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Pendidikan Terakhir</label>
                    <select value={formData.pddk_akhir} onChange={(e) => setFormData({...formData, pddk_akhir: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white">
                      {Object.entries(PDDK_AKHIR_DICT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Pekerjaan</label>
                    <input type="text" value={formData.pekerjaan} onChange={(e) => setFormData({...formData, pekerjaan: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white" />
                  </div>
                  <div className="flex gap-4">
                    <div className="w-1/2">
                      <label className="text-sm font-bold text-gray-700 block mb-1">Kelainan Fisik</label>
                      <select value={formData.klain_fsk} onChange={(e) => setFormData({...formData, klain_fsk: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white">
                        <option value="0">Tidak Ada</option>
                        <option value="1">Ada</option>
                      </select>
                    </div>
                    <div className="w-1/2">
                      <label className="text-sm font-bold text-gray-700 block mb-1">Disabilitas / Cacat Tubuh</label>
                      <select value={formData.pnydng_cct} onChange={(e) => setFormData({...formData, pnydng_cct: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white">
                        <option value="0">Tidak Ada</option>
                        <option value="1">Ada</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 block mb-1">Status Ekonomi (Keluarga Miskin)</label>
                    <select value={formData.is_miskin} onChange={(e) => setFormData({...formData, is_miskin: e.target.value})} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 focus:bg-white">
                      <option value="0">Tidak</option>
                      <option value="1">Ya (Keluarga Miskin)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-gray-100 flex justify-end gap-3">
                <button type="button" onClick={() => setIsEditing(false)} className="px-6 py-2.5 rounded-lg text-gray-600 font-bold hover:bg-gray-100 transition-colors">
                  Batal
                </button>
                <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 rounded-lg bg-[#0f766e] text-white font-bold hover:bg-[#0d645d] transition-colors shadow-md disabled:opacity-50 flex items-center gap-2">
                  {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          ) : (
            <div className="p-4 sm:p-8 space-y-8">
              {/* Info Kependudukan */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Kolom 1: Administrasi Pribadi */}
                <div className="bg-gray-50/50 p-6 rounded-2xl border border-gray-100/60 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2.5 bg-teal-100 rounded-xl text-teal-700 shadow-sm">
                      <FileText size={20} />
                    </div>
                    <h2 className="text-lg font-bold text-gray-900">Data Administrasi Pribadi</h2>
                  </div>
                  <div className="space-y-3.5">
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Nomor Induk Kependudukan</span>
                      <span className="font-mono font-bold text-gray-900 text-right">{data.nik}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Nama Lengkap</span>
                      <span className="font-semibold text-gray-900 text-right">{data.nama || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Jenis Kelamin</span>
                      <span className="font-semibold text-gray-900 text-right">{getDictLabel(GENDER_DICT, data.gender)}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Tempat Lahir</span>
                      <span className="font-semibold text-gray-900 text-right">{data.tmpt_lhr || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Tanggal Lahir</span>
                      <span className="font-semibold text-gray-900 text-right">{formatTanggalLahir(data.tgl_lhr)}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Umur</span>
                      <span className="font-bold text-[#0f766e] text-right">
                        {umur !== null ? `${umur} Tahun` : '-'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Agama</span>
                      <span className="font-semibold text-gray-900 text-right">{getDictLabel(AGAMA_DICT, data.agama)}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Golongan Darah</span>
                      <span className="font-semibold text-red-600 uppercase text-right">{data.gdr || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2 pb-1">
                      <span className="text-sm text-gray-500 font-medium">Akta Kelahiran</span>
                      <span className="font-semibold text-gray-900 text-right">{getDictLabel(AKTA_DICT, data.akta_lhr)}</span>
                    </div>
                  </div>
                </div>

                {/* Kolom 2: Keluarga & Domisili */}
                <div className="bg-gray-50/50 p-6 rounded-2xl border border-gray-100/60 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2.5 bg-indigo-100 rounded-xl text-indigo-700 shadow-sm">
                      <MapPin size={20} />
                    </div>
                    <h2 className="text-lg font-bold text-gray-900">Keluarga & Domisili</h2>
                  </div>
                  <div className="space-y-3.5">
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Nomor KK</span>
                      <span className="font-mono font-bold text-gray-900 text-right">{data.kk || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Kepala Keluarga</span>
                      <span className="font-semibold text-gray-900 text-right">{data.nama_kep_kel || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Hubungan Dlm Keluarga</span>
                      <span className="font-semibold text-gray-900 text-right">{data.shdk || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Nama Ayah</span>
                      <span className="font-semibold text-gray-900 text-right">{data.nama_ayah || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Nama Ibu</span>
                      <span className="font-semibold text-gray-900 text-right">{data.nama_ibu || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Dusun Wilayah</span>
                      <span className="font-semibold text-gray-900 text-right">{data.dusun_rel?.nama || '-'}</span>
                    </div>
                    <div className="flex flex-col pb-1">
                      <span className="text-sm text-gray-500 font-medium mb-1">Alamat Lengkap</span>
                      <span className="text-sm text-gray-800 leading-relaxed">{data.alamat || '-'}</span>
                    </div>
                  </div>
                </div>

                {/* Kolom 3: Status & Lainnya */}
                <div className="bg-gray-50/50 p-6 rounded-2xl border border-gray-100/60 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2.5 bg-amber-100 rounded-xl text-amber-700 shadow-sm">
                      <FileBadge size={20} />
                    </div>
                    <h2 className="text-lg font-bold text-gray-900">Status & Lainnya</h2>
                  </div>
                  <div className="space-y-3.5">
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Status Warga</span>
                      <span className="font-semibold text-gray-900 text-right">{getDictLabel(IS_WARGA_DICT, data.is_warga)}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Status Perkawinan</span>
                      <span className="font-semibold text-gray-900 text-right">{getDictLabel(STATUS_KAWIN_DICT, data.status)}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Akta Perkawinan</span>
                      <span className="font-semibold text-gray-900 text-right">
                        {data.akta_kwn === 1
                          ? data.no_akta_kwn
                            ? `Ada (No: ${data.no_akta_kwn})`
                            : 'Ada (No tidak dicatat)'
                          : 'Tidak Ada'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Pendidikan Terakhir</span>
                      <span className="font-semibold text-gray-900 text-right">{getDictLabel(PDDK_AKHIR_DICT, data.pddk_akhir)}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Pekerjaan</span>
                      <span className="font-semibold text-gray-900 text-right">{data.pekerjaan || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Kelainan Fisik</span>
                      <span className="font-semibold text-gray-900 text-right">{getDictLabel(KLAIN_FSK_DICT, data.klain_fsk)}</span>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-gray-100 pb-2">
                      <span className="text-sm text-gray-500 font-medium">Disabilitas / Cacat Tubuh</span>
                      <span className="font-semibold text-gray-900 text-right">{getDictLabel(PNYDNG_CCT_DICT, data.pnydng_cct)}</span>
                    </div>
                    <div className="flex justify-between gap-2 pb-1">
                      <span className="text-sm text-gray-500 font-medium">Status Keluarga Miskin</span>
                      <span className={`font-semibold text-right ${data.is_miskin === 1 ? 'text-amber-600' : 'text-gray-900'}`}>
                        {data.is_miskin === 1 ? 'Ya (Keluarga Miskin)' : 'Tidak'}
                      </span>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          )}
        </div>
      </div>

      {/* Auth Modal */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2">
                <KeyRound size={20} className="text-blue-600" />
                {profileData ? 'Reset Password' : 'Set Akses Login'}
              </h3>
              <button onClick={() => setIsAuthModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleAuthSubmit} className="p-6">
              <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                {profileData 
                  ? "Atur ulang password untuk akun login penduduk ini. Penduduk akan menggunakan NIK dan password baru ini untuk login."
                  : "Buat akun akses aplikasi mandiri untuk penduduk ini. Gunakan kombinasi password yang kuat dan mudah diingat."}
              </p>
              
              {!profileData && (
                <div className="mb-4">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">Email Default (Otomatis)</label>
                  <input type="text" disabled value={`${data.nik}@jeulingke.desa.id`} className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-100 text-gray-500 cursor-not-allowed text-sm" />
                </div>
              )}

              <div className="mb-6">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">Password Baru <span className="text-red-500">*</span></label>
                <input 
                  required 
                  minLength={6}
                  type="text" 
                  value={authPassword}
                  onChange={e => setAuthPassword(e.target.value)}
                  placeholder="Minimal 6 Karakter" 
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono" 
                />
              </div>

              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setIsAuthModalOpen(false)} className="px-4 py-2 rounded-lg text-gray-600 font-bold hover:bg-gray-100 transition-colors text-sm">
                  Batal
                </button>
                <button type="submit" disabled={isAuthSubmitting} className="px-4 py-2 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700 transition-colors shadow-md disabled:opacity-50 flex items-center gap-2 text-sm">
                  {isAuthSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  Simpan Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
