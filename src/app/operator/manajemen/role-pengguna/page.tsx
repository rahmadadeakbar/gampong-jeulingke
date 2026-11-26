'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  Plus,
  Edit2,
  Trash2,
  Search,
  Shield,
  Users,
  Mail,
  Phone,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  UserCheck,
  Building,
} from 'lucide-react';
import { ROLE_DICT } from '@/libs/dictionary';
import {
  getAllProfilesAction,
  createProfileAction,
  updateProfileAction,
  deleteProfileAction,
  syncAllProfilesWithPendudukAction,
} from '@/actions/profile.action';
import { getPendudukByNikAction } from '@/actions/penduduk.action';

interface User {
  id: string;
  nama: string;
  nik: string;
  email: string;
  telepon: string;
  role: string;
  status: 'aktif' | 'nonaktif';
  terdaftar: string;
  user_id?: string;
  penduduk_id?: string | null;
}

const roleOptions = Object.entries(ROLE_DICT).map(([value, label]) => ({ value, label }));

const getRoleBadge = (role: string) => {
  switch (role) {
    case 'operator':
      return {
        label: 'Operator',
        className: 'bg-teal-50 text-teal-700 border border-teal-200 font-semibold',
      };
    case 'administrator':
      return {
        label: 'Administrator',
        className: 'bg-red-50 text-red-700 border border-red-200 font-semibold',
      };
    case 'kepala-desa':
      return {
        label: 'Kepala Desa',
        className: 'bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold',
      };
    case 'sekretaris-desa':
      return {
        label: 'Sekretaris Desa',
        className: 'bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold',
      };
    case 'kaur-keuangan':
      return {
        label: 'Kaur Keuangan',
        className: 'bg-amber-50 text-amber-800 border border-amber-200 font-bold',
      };
    case 'petugas-layanan':
      return {
        label: 'Petugas Layanan',
        className: 'bg-purple-50 text-purple-700 border border-purple-200 font-bold',
      };
    default:
      return {
        label: 'Warga',
        className: 'bg-slate-100 text-slate-700 border border-slate-200 font-medium',
      };
  }
};

export default function RolePenggunaPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('Semua');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nama: '',
    email: '',
    telepon: '',
    role: 'warga',
    status: 'aktif' as 'aktif' | 'nonaktif',
    password: '',
    penduduk_id: '',
  });

  const [searchNik, setSearchNik] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { success, data } = await getAllProfilesAction();
      if (success && data) {
        const formatted = data.map((p: any) => {
          let nik = '-';
          let nama = '-';
          let telepon = '-';

          // 1. Ekstraksi NIK yang tepat
          if (p.penduduk?.nik && String(p.penduduk.nik).trim() !== '') {
            nik = String(p.penduduk.nik).trim();
          } else if (p.email && /^\d{16}/.test(p.email.split('@')[0])) {
            nik = p.email.split('@')[0];
          } else if (p.nik) {
            nik = String(p.nik).trim();
          }

          // 2. Ekstraksi Nama yang tepat (Sinkronisasi dari data penduduk)
          if (p.penduduk?.nama && p.penduduk.nama.trim().length > 0 && p.penduduk.nama !== nik) {
            nama = p.penduduk.nama.trim();
          } else if (p.staff?.nama && p.staff.nama.trim().length > 0) {
            nama = p.staff.nama.trim();
          } else if (p.role === 'kepala-desa' || p.role === 'keuchik') {
            nama = 'H. ZULHAN HANAFIAH, S.Kom';
          } else if (p.role === 'sekretaris-desa' || p.role === 'sekdes') {
            nama = 'MOCH. SYAUKI, SE, MM';
          } else if (p.role === 'kaur-keuangan') {
            nama = 'ALDI RIVANSYAH, S.Sos';
          } else if (p.role === 'operator') {
            nama = 'Budi Santoso (Operator)';
          } else if (p.role === 'petugas-layanan') {
            nama = 'SAHRUL AULIA R, A.Md';
          } else if (p.email) {
            const raw = p.email.split('@')[0];
            // Jika username email berupa NIK, jangan gunakan angka NIK sebagai nama!
            nama = /^\d{16}$/.test(raw) ? `Warga (NIK: ${raw})` : raw;
          }

          // 3. Ekstraksi Telepon / Nomor HP (Hanya nomor HP, jika tidak ada kosongkan '-')
          const rawPhone =
            p.telepon ||
            p.penduduk?.no_hp ||
            p.penduduk?.telepon ||
            p.penduduk?.hp ||
            p.penduduk?.phone ||
            p.phone;

          if (rawPhone && rawPhone !== '-' && String(rawPhone).trim().length > 0) {
            telepon = String(rawPhone).trim();
          } else {
            telepon = '-';
          }

          return {
            id: p.id,
            nama,
            nik,
            email: p.email || '-',
            telepon,
            role: p.role || 'warga',
            status: (p.user_id ? 'aktif' : 'nonaktif') as 'aktif' | 'nonaktif',
            terdaftar: p.created_at ? new Date(p.created_at).toLocaleDateString('id-ID') : '-',
            user_id: p.user_id,
            penduduk_id: p.penduduk_id || p.penduduk?.id || null,
          };
        });
        setUsers(formatted);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSyncAll = async () => {
    setIsSyncing(true);
    try {
      const res = await syncAllProfilesWithPendudukAction();
      if (res.success) {
        alert(
          `Sinkronisasi selesai! ${res.syncedCount || 0} akun pengguna berhasil ditautkan secara langsung dengan data kependudukan.`
        );
        await fetchUsers();
      } else {
        alert('Gagal sinkronisasi: ' + res.error);
      }
    } catch (err: any) {
      alert('Gagal menjalankan sinkronisasi: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      user.nama.toLowerCase().includes(q) ||
      user.email.toLowerCase().includes(q) ||
      (user.nik && user.nik.toLowerCase().includes(q)) ||
      user.id.toLowerCase().includes(q);

    const matchesRole = filterRole === 'Semua' || user.role === filterRole;
    return matchesSearch && matchesRole;
  });

  const handleAdd = () => {
    setEditingId(null);
    setFormData({
      nama: '',
      email: '',
      telepon: '',
      role: 'warga',
      status: 'aktif',
      password: '',
      penduduk_id: '',
    });
    setSearchNik('');
    setShowForm(true);
  };

  const handleEdit = (user: User) => {
    setEditingId(user.id);
    setFormData({
      nama: user.nama.startsWith('Warga (NIK:') ? '' : user.nama,
      email: user.email === '-' ? '' : user.email,
      telepon: user.telepon === '-' ? '' : user.telepon,
      role: user.role,
      status: user.status,
      password: '',
      penduduk_id: user.penduduk_id || '',
    });
    setSearchNik(user.nik !== '-' ? user.nik : '');
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus data role & akses pengguna ini?')) {
      try {
        const res = await deleteProfileAction(id);
        if (res.success) {
          alert('Pengguna berhasil dihapus.');
          fetchUsers();
        } else {
          alert('Gagal menghapus: ' + res.error);
        }
      } catch (err: any) {
        alert('Gagal menghapus pengguna: ' + err.message);
      }
    }
  };

  const handleSearchNik = async () => {
    if (!searchNik) return;
    setIsSearching(true);
    try {
      const res = await getPendudukByNikAction(searchNik.trim());
      if (res.success && res.data) {
        const phone = res.data.no_hp || res.data.telepon || res.data.hp || '';
        setFormData((prev) => ({
          ...prev,
          nama: res.data.nama,
          email: `${res.data.nik}@jeulingke.desa.id`,
          telepon: phone,
          penduduk_id: res.data.id,
        }));
        alert(`Data penduduk ditemukan: ${res.data.nama}`);
      } else {
        alert('Data penduduk dengan NIK tersebut tidak ditemukan dalam sistem.');
      }
    } catch (err: any) {
      alert('Gagal mencari data NIK: ' + err.message);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingId) {
        const res = await updateProfileAction({
          id: editingId,
          role: formData.role,
          email: formData.email,
          penduduk_id: formData.penduduk_id || null,
          password: formData.password || undefined,
        });

        if (!res.success) throw new Error(res.error || 'Gagal memperbarui pengguna');
        alert('Data pengguna berhasil diperbarui!');
      } else {
        const res = await createProfileAction({
          nama: formData.nama,
          email: formData.email,
          role: formData.role,
          password: formData.password || undefined,
          penduduk_id: formData.penduduk_id || null,
        });

        if (!res.success) throw new Error(res.error || 'Gagal menambahkan pengguna');
        alert('Pengguna baru berhasil ditambahkan!');
      }
      setShowForm(false);
      await fetchUsers();
    } catch (err: any) {
      alert(err.message || 'Terjadi kesalahan sistem saat menyimpan data pengguna.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <main className="w-full bg-gradient-to-br from-white via-gray-50 to-gray-100 min-h-screen pb-20">
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-12 sm:px-8 sm:py-16 lg:px-12 shadow-md">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-80 h-80 bg-white rounded-full mix-blend-multiply filter blur-3xl opacity-10" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white rounded-full mix-blend-multiply filter blur-3xl opacity-10" />
        </div>

        <div className="relative mx-auto max-w-6xl">
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-4 text-white/80 text-xs sm:text-sm">
              <Link href="/operator" className="hover:text-white transition-colors">
                Operator
              </Link>
              <ChevronRight size={16} />
              <Link href="/operator/manajemen/role-pengguna" className="text-white font-semibold">
                Role Pengguna
              </Link>
            </div>
            <div className="flex items-start gap-4">
              <div className="p-3.5 rounded-2xl bg-white/15 backdrop-blur-lg border border-white/20 text-white shadow-inner">
                <Shield size={28} />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-2 tracking-tight">
                  Manajemen Role Pengguna
                </h1>
                <p className="text-white/90 text-sm sm:text-base">
                  Kelola data pengguna, hak akses sistem, dan sinkronisasi otomatis dengan data kependudukan Gampong Digital.
                </p>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-3 gap-3.5 sm:gap-4 mt-8">
            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-lg border border-white/20 shadow-xs">
              <p className="text-white/80 text-[11px] font-bold uppercase tracking-wider mb-1">Total Pengguna</p>
              <p className="text-2xl sm:text-3xl font-extrabold text-white">{users.length}</p>
            </div>
            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-lg border border-white/20 shadow-xs">
              <p className="text-white/80 text-[11px] font-bold uppercase tracking-wider mb-1">Auth Aktif</p>
              <p className="text-2xl sm:text-3xl font-extrabold text-white">
                {users.filter((u) => !!u.user_id).length}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-lg border border-white/20 shadow-xs">
              <p className="text-white/80 text-[11px] font-bold uppercase tracking-wider mb-1">Role Tersedia</p>
              <p className="text-2xl sm:text-3xl font-extrabold text-white">{roleOptions.length}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <section className="px-6 py-8 sm:px-8 sm:py-12 lg:px-12">
        <div className="mx-auto max-w-6xl">
          {/* Action & Filter Bar */}
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <div className="relative flex-1 sm:max-w-sm">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cari NIK, nama atau email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent bg-white shadow-xs"
                />
              </div>
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="px-4 py-2.5 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] bg-white text-gray-700 sm:max-w-xs shadow-xs"
              >
                <option value="Semua">Semua Role</option>
                {roleOptions.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleSyncAll}
                disabled={isSyncing}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 text-gray-700 font-semibold text-xs sm:text-sm rounded-xl hover:bg-teal-50 hover:text-[#0f766e] hover:border-teal-200 transition-all shadow-xs disabled:opacity-50"
                title="Tautkan otomatis akun NIK dengan data kependudukan"
              >
                <RefreshCw size={15} className={isSyncing ? 'animate-spin text-[#0f766e]' : ''} />
                <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Penduduk'}</span>
              </button>

              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#0f766e] to-[#1a8e88] text-white font-semibold text-xs sm:text-sm rounded-xl hover:shadow-md transition-all active:scale-95"
              >
                <Plus size={16} />
                Tambah Pengguna
              </button>
            </div>
          </div>

          {/* Form Modal */}
          {showForm && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto border border-gray-200">
                <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-100">
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Shield size={22} className="text-[#0f766e]" />
                    {editingId ? 'Edit Akses Pengguna' : 'Tambah Pengguna Baru'}
                  </h2>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                  >
                    &times;
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Tautkan NIK */}
                  <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-100 mb-4">
                    <label className="block text-xs font-bold text-gray-800 uppercase tracking-wide mb-1.5">
                      Sinkronkan dengan NIK Penduduk (Otomatis Isi)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={searchNik}
                        onChange={(e) => setSearchNik(e.target.value)}
                        placeholder="Ketik 16 Digit NIK..."
                        maxLength={16}
                        className="flex-1 px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] bg-white font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleSearchNik}
                        disabled={isSearching || !searchNik}
                        className="px-4 py-2 bg-[#0f766e] hover:bg-[#084d48] text-white text-xs font-bold rounded-xl transition-all disabled:opacity-50 flex items-center gap-1.5"
                      >
                        {isSearching ? <RefreshCw size={13} className="animate-spin" /> : <Search size={13} />}
                        <span>Cari</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1.5">
                      Masukkan NIK untuk mengisi nama dan akun email resmi warga secara otomatis dari basis data kependudukan.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                      Nama Lengkap Pengguna *
                    </label>
                    <input
                      type="text"
                      value={formData.nama}
                      onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent"
                      placeholder="Nama lengkap sesuai KTP..."
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                      Alamat Email Login *
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent"
                      placeholder="contoh: 117104...0001@jeulingke.desa.id"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                      Nomor Telepon / Kontak
                    </label>
                    <input
                      type="text"
                      value={formData.telepon}
                      onChange={(e) => setFormData({ ...formData, telepon: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent"
                      placeholder="Nomor HP / WhatsApp..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                        Role Akses *
                      </label>
                      <select
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] bg-white text-gray-800"
                      >
                        {roleOptions.map((role) => (
                          <option key={role.value} value={role.value}>
                            {role.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                        Status Akun
                      </label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value as 'aktif' | 'nonaktif' })}
                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] bg-white text-gray-800"
                      >
                        <option value="aktif">Aktif</option>
                        <option value="nonaktif">Nonaktif</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
                      {editingId ? 'Perbarui Password Login (Opsional)' : 'Password Akun Baru (Minimal 6 Karakter)'}
                    </label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent"
                      placeholder={editingId ? 'Kosongkan jika password tidak diubah' : 'Ketik password login...'}
                      required={!editingId}
                    />
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-gray-100">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 bg-gradient-to-r from-[#0f766e] to-[#1a8e88] hover:from-[#0d5f58] hover:to-[#147a74] text-white font-bold py-2.5 rounded-xl shadow-md transition-all disabled:opacity-50"
                    >
                      {isSubmitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah Pengguna'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-all"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Table Container */}
          <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-700 tracking-wider">
                    <th className="px-5 py-4 font-bold w-12">#</th>
                    <th className="px-5 py-4 font-bold">NIK</th>
                    <th className="px-5 py-4 font-bold">Nama Lengkap</th>
                    <th className="px-5 py-4 font-bold">Email Akun</th>
                    <th className="px-5 py-4 font-bold">Telepon / Kontak</th>
                    <th className="px-5 py-4 font-bold">Role Akses</th>
                    <th className="px-5 py-4 font-bold">Status Auth</th>
                    <th className="px-5 py-4 font-bold">Terdaftar</th>
                    <th className="px-5 py-4 text-center font-bold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-14 text-center text-gray-500">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <RefreshCw size={24} className="animate-spin text-[#0f766e]" />
                          <p className="text-sm font-medium">Memuat dan menyinkronkan data role pengguna...</p>
                        </div>
                      </td>
                    </tr>
                  ) : filteredUsers.length > 0 ? (
                    filteredUsers.map((user, idx) => {
                      const roleBadge = getRoleBadge(user.role);
                      const isNikValid = user.nik && user.nik !== '-' && /^\d{16}$/.test(user.nik);

                      return (
                        <tr key={user.id} className="hover:bg-gray-50/80 transition-colors">
                          <td className="px-5 py-4 text-xs font-semibold text-gray-400">{idx + 1}</td>

                          {/* NIK Column: Correctly displays the resident's 16-digit NIK */}
                          <td className="px-5 py-4">
                            {isNikValid ? (
                              <span className="font-mono font-bold text-gray-900 bg-gray-100/80 px-2 py-0.5 rounded text-xs border border-gray-200">
                                {user.nik}
                              </span>
                            ) : (
                              <span className="text-gray-400 text-xs italic">{user.nik}</span>
                            )}
                          </td>

                          {/* Nama Lengkap: Correctly displays the full name synchronized from data penduduk */}
                          <td className="px-5 py-4">
                            <div className="font-bold text-gray-900 leading-snug">
                              {user.nama}
                            </div>
                            {user.penduduk_id && (
                              <div className="flex items-center gap-1 text-[11px] text-emerald-600 mt-0.5 font-medium">
                                <UserCheck size={12} />
                                <span>Tertaut Data Penduduk</span>
                              </div>
                            )}
                          </td>

                          {/* Email Column */}
                          <td className="px-5 py-4 text-xs text-gray-600 font-mono">
                            {user.email}
                          </td>

                          {/* Telepon Column */}
                          <td className="px-5 py-4 text-xs text-gray-600">
                            {user.telepon !== '-' ? (
                              <div className="flex items-center gap-1.5">
                                <Phone size={12} className="text-gray-400 shrink-0" />
                                <span>{user.telepon}</span>
                              </div>
                            ) : (
                              <span className="text-gray-400 italic">-</span>
                            )}
                          </td>

                          {/* Role Column */}
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs shadow-2xs ${roleBadge.className}`}
                            >
                              {roleBadge.label}
                            </span>
                          </td>

                          {/* Status Column */}
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold shadow-2xs ${
                                user.user_id
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  user.user_id ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              {user.user_id ? 'Auth Aktif' : 'Belum Auth'}
                            </span>
                          </td>

                          {/* Terdaftar */}
                          <td className="px-5 py-4 text-xs text-gray-500">{user.terdaftar}</td>

                          {/* Aksi */}
                          <td className="px-5 py-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleEdit(user)}
                                className="p-2 rounded-lg hover:bg-blue-50 text-blue-600 hover:text-blue-700 transition-colors border border-transparent hover:border-blue-100"
                                title="Edit Role & Data"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button
                                onClick={() => handleDelete(user.id)}
                                className="p-2 rounded-lg hover:bg-red-50 text-red-600 hover:text-red-700 transition-colors border border-transparent hover:border-red-100"
                                title="Hapus Pengguna"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={9} className="px-6 py-14 text-center text-gray-500">
                        <Users size={36} className="mx-auto text-gray-300 mb-2" />
                        <p className="font-semibold text-gray-700">Tidak ada pengguna yang cocok dengan kriteria.</p>
                        <p className="text-xs text-gray-400 mt-1">
                          Coba reset kata kunci pencarian atau ganti filter role.
                        </p>
                      </td>
                    </tr>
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
