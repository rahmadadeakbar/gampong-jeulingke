'use client';

import { useState, useEffect } from "react";
import Link from 'next/link';
import { ChevronRight, Plus, Edit2, Trash2, Eye, Search, Shield, Users, Mail, Phone } from 'lucide-react';
import { ROLE_DICT } from "@/libs/dictionary";
import { getAllProfilesAction } from '@/actions/profile.action';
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


const roleOptions = Object.entries(ROLE_DICT)
  .map(([value, label]) => ({ value, label }));

export default function RolePenggunaPage() {
    const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { success, data } = await getAllProfilesAction();
      if (success && data) {
        const formatted = data.map((p: any) => {
          let nama = '-';
          let telepon = '-'; // Data dummy atau kosong sementara karena tidak ada di tabel

          if (p.penduduk) {
            nama = p.penduduk.nama || '-';
          } else if (p.staff) {
            nama = p.staff.nama || '-';
          } else if (p.email) {
            nama = p.email.split('@')[0];
          }

          return {
            id: p.id,
            nama,
            nik: p.penduduk?.nik || '-',
            email: p.email || '-',
            telepon,
            role: p.role || 'warga',
            status: 'aktif' as const,
            terdaftar: new Date(p.created_at).toLocaleDateString('id-ID'),
            user_id: p.user_id,
            penduduk_id: p.penduduk_id
          };
        });
        setUsers(formatted);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nama: '',
    email: '',
    telepon: '',
    role: 'operator',
    status: 'aktif' as 'aktif' | 'nonaktif',
    password: '',
    penduduk_id: '',
  });
  const [searchNik, setSearchNik] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [filterRole, setFilterRole] = useState('Semua');

  const filteredUsers = users.filter((user) => {
    const matchesSearch = user.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (user.nik && user.nik.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesRole = filterRole === 'Semua' || user.role === filterRole;
    return matchesSearch && matchesRole;
  });

  const handleAdd = () => {
    setEditingId(null);
    setFormData({
      nama: '',
      email: '',
      telepon: '',
      role: 'operator',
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
      nama: user.nama,
      email: user.email,
      telepon: user.telepon,
      role: user.role,
      status: user.status,
      password: '', // Leave empty on edit unless changing
      penduduk_id: user.penduduk_id || '', 
    });
    setSearchNik('');
    setShowForm(true);
  };

    const handleDelete = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus pengguna ini?')) {
      try {
        const res = await fetch(`/api/profiles?id=${id}`, { method: "DELETE" });
        if(res.ok) fetchUsers();
      } catch (err) {
        alert("Gagal menghapus pengguna");
      }
    }
  };

  const handleSearchNik = async () => {
    if (!searchNik) return;
    setIsSearching(true);
    try {
      const res = await getPendudukByNikAction(searchNik);
      if (res.success && res.data) {
        setFormData(prev => ({
          ...prev,
          nama: res.data.nama,
          email: res.data.email || prev.email,
          penduduk_id: res.data.id
        }));
        alert(`Ditemukan data: ${res.data.nama}`);
      } else {
        alert("Data penduduk tidak ditemukan.");
      }
    } catch (err) {
      alert("Gagal mencari data NIK.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        // Update profile
        const res = await fetch("/api/profiles", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            id: editingId, 
            role: formData.role,
            email: formData.email,
            penduduk_id: formData.penduduk_id || null,
            password: formData.password || undefined
          })
        });

        if (!res.ok) {
          const json = await res.json();
          throw new Error(json.error || "Gagal menyimpan data");
        }
      } else {
        // Add new profile
        const res = await fetch("/api/profiles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nama: formData.nama, email: formData.email, role: formData.role, penduduk_id: formData.penduduk_id })
        });
        
        const json = await res.json();
        
        // Auto connect auth if password provided
        if (json.success && json.profile && formData.password) {
          try {
            await fetch("/api/profiles/add-to-auth", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ 
                profileId: json.profile.id, 
                email: formData.email, 
                password: formData.password, 
                name: formData.nama, 
                role: formData.role 
              })
            });
          } catch (authErr) {
            console.error("Gagal auto connect auth", authErr);
            alert("Profil berhasil dibuat namun gagal menghubungkan Auth.");
          }
        }
      }
      fetchUsers();
      setShowForm(false);
    } catch (err: any) {
      alert(err.message || "Terjadi kesalahan sistem saat menyimpan.");
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <main className="w-full bg-gradient-to-br from-white via-gray-50 to-gray-100 min-h-screen">
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-80 h-80 bg-white rounded-full mix-blend-multiply filter blur-3xl opacity-10" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white rounded-full mix-blend-multiply filter blur-3xl opacity-10" />
        </div>

        <div className="relative mx-auto max-w-6xl">
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-4 text-white/80">
              <Link href="/operator" className="hover:text-white transition-colors">Operator</Link>
              <ChevronRight size={18} />
              <Link href="/operator/manajemen/role-pengguna" className="text-white font-semibold">Role Pengguna</Link>
            </div>
            <div className="flex items-start gap-4">
              <div className="p-4 rounded-xl bg-white/15 backdrop-blur-lg border border-white/20">
                <Shield size={28} className="text-white" />
              </div>
              <div>
                <h1 className="text-4xl sm:text-5xl font-bold text-white mb-2">Manajemen Role Pengguna</h1>
                <p className="text-white/90 text-lg">Kelola data pengguna dan role akses sistem Gampong Digital</p>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-8">
            <div className="p-4 rounded-lg bg-white/10 backdrop-blur-lg border border-white/20">
              <p className="text-white/80 text-xs font-semibold uppercase mb-2">Total Pengguna</p>
              <p className="text-3xl font-bold text-white">{users.length}</p>
            </div>
            <div className="p-4 rounded-lg bg-white/10 backdrop-blur-lg border border-white/20">
              <p className="text-white/80 text-xs font-semibold uppercase mb-2">Auth Aktif</p>
              <p className="text-3xl font-bold text-white">{users.filter((u) => !!u.user_id).length}</p>
            </div>
            <div className="p-4 rounded-lg bg-white/10 backdrop-blur-lg border border-white/20">
              <p className="text-white/80 text-xs font-semibold uppercase mb-2">Role Tersedia</p>
              <p className="text-3xl font-bold text-white">{roleOptions.length}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <section className="px-6 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-6xl">
          {/* Filters and Actions */}
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              <div className="relative flex-1 sm:max-w-sm">
                <Search size={18} className="absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="Cari NIK, nama atau email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent transition-all"
                />
              </div>
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] bg-white text-gray-700 sm:max-w-xs"
              >
                <option value="Semua">Semua Role</option>
                {roleOptions.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={handleAdd}
              className="inline-flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-[#0f766e] to-[#1a8e88] text-white font-semibold rounded-lg hover:shadow-lg transition-all"
            >
              <Plus size={20} />
              Tambah Pengguna
            </button>
          </div>

          {/* Form Modal */}
          {showForm && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-8 max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">
                  {editingId ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Tautkan NIK Penduduk (Opsional)</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={searchNik}
                        onChange={(e) => setSearchNik(e.target.value)}
                        placeholder="Masukkan NIK 16 Digit"
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent"
                      />
                      <button
                        type="button"
                        onClick={handleSearchNik}
                        disabled={isSearching}
                        className="px-4 py-2 bg-gray-900 text-white font-semibold rounded-lg hover:bg-gray-800 disabled:opacity-50"
                      >
                        {isSearching ? 'Mencari...' : 'Cari'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Nama</label>
                    <input
                      type="text"
                      value={formData.nama}
                      onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Email</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Telepon</label>
                    <input
                      type="tel"
                      value={formData.telepon}
                      onChange={(e) => setFormData({ ...formData, telepon: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Role</label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent"
                    >
                      {roleOptions.map((role) => (
                        <option key={role.value} value={role.value}>
                          {role.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      {editingId ? 'Update Password Login (Opsional)' : 'Password Login (Otomatis Buat Akun)'}
                    </label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent"
                      placeholder={editingId ? 'Kosongkan jika tidak ingin diubah' : 'Minimal 6 karakter'}
                      required={!editingId}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as 'aktif' | 'nonaktif' })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent"
                    >
                      <option value="aktif">Aktif</option>
                      <option value="nonaktif">Nonaktif</option>
                    </select>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="submit"
                      className="flex-1 bg-gradient-to-r from-[#0f766e] to-[#1a8e88] text-white font-semibold py-2 rounded-lg hover:shadow-lg transition-all"
                    >
                      {editingId ? 'Update' : 'Tambah'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="flex-1 bg-gray-200 text-gray-900 font-semibold py-2 rounded-lg hover:bg-gray-300 transition-all"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-md">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-gray-900">ID</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-gray-900">NIK</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-gray-900">Nama</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-gray-900">Email</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-gray-900">Telepon</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-gray-900">Role</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-gray-900">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-gray-900">Terdaftar</th>
                    <th className="px-6 py-4 text-center text-xs font-bold uppercase tracking-wider text-gray-900">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {loading ? (
                    <tr><td colSpan={9} className="px-6 py-12 text-center text-gray-500">Memuat data...</td></tr>
                  ) : filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{user.id}</td>
                        <td className="px-6 py-4 text-sm text-gray-700">{user.nik}</td>
                        <td className="px-6 py-4 text-sm text-gray-700 font-medium">{user.nama}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{user.email}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{user.telepon}</td>
                        <td className="px-6 py-4 text-sm">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#0f766e]/10 text-[#0f766e]">
                            {user.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                              user.user_id
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {user.user_id ? 'Auth Aktif' : 'Belum Auth'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{user.terdaftar}</td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleEdit(user)}
                              className="p-2 rounded-lg hover:bg-blue-100 text-blue-600 transition-colors"
                              title="Edit"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button
                              onClick={() => handleDelete(user.id)}
                              className="p-2 rounded-lg hover:bg-red-100 text-red-600 transition-colors"
                              title="Hapus"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                        Tidak ada pengguna yang cocok dengan pencarian Anda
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
