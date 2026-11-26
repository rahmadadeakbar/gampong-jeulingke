"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Filter, Shield, ChevronLeft, ChevronRight, User, Terminal, Calendar, Activity } from "lucide-react";

interface ActivityLogItem {
  id: number;
  user: string;
  aktifitas: string;
  kategori: "Autentikasi" | "CRUD Data" | "Verifikasi Surat" | "Pengaturan System";
  tanggal: string;
}

const mockActivityLogs: ActivityLogItem[] = [
  { id: 1, user: "Operator (Budi Santoso)", aktifitas: "Menambahkan template master surat baru: SKU", kategori: "CRUD Data", tanggal: "2026-06-20 09:15" },
  { id: 2, user: "Kaur Keuangan (Lili Marlina)", aktifitas: "Memperbarui realisasi anggaran APBG tahun 2026", kategori: "CRUD Data", tanggal: "2026-06-20 08:45" },
  { id: 3, user: "Keuchik (Hamdan Ubaidillah)", aktifitas: "Menyetujui & mencetak PDF Surat Domisili #982", kategori: "Verifikasi Surat", tanggal: "2026-06-19 16:30" },
  { id: 4, user: "Sekretaris Desa (Rahmat Ade)", aktifitas: "Memberikan rekomendasi pra-persetujuan SKTM #981", kategori: "Verifikasi Surat", tanggal: "2026-06-19 14:15" },
  { id: 5, user: "Operator (Budi Santoso)", aktifitas: "Login ke Panel Operator Desa", kategori: "Autentikasi", tanggal: "2026-06-19 08:00" },
  { id: 6, user: "Administrator Gampong", aktifitas: "Mengubah hak akses user operator_budi", kategori: "Pengaturan System", tanggal: "2026-06-18 17:20" },
  { id: 7, user: "Petugas Layanan (T. Faisal)", aktifitas: "Memverifikasi kelengkapan berkas fisik SKU warga", kategori: "Verifikasi Surat", tanggal: "2026-06-18 10:05" },
  { id: 8, user: "Operator (Budi Santoso)", aktifitas: "Mengedit agenda desa: Rapat Koordinasi April", kategori: "CRUD Data", tanggal: "2026-06-17 11:30" },
];

export default function LogAktifitasPage() {
  const [dataList, setDataList] = useState<ActivityLogItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    const saved = localStorage.getItem("gampong_activity_logs");
    if (saved) {
      try {
        setDataList(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load activity logs", e);
        setDataList(mockActivityLogs);
      }
    } else {
      setDataList(mockActivityLogs);
      localStorage.setItem("gampong_activity_logs", JSON.stringify(mockActivityLogs));
    }
  }, []);

  const getKategoriBadge = (kategori: ActivityLogItem["kategori"]) => {
    switch (kategori) {
      case "Autentikasi":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">Autentikasi</span>;
      case "CRUD Data":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">CRUD Data</span>;
      case "Verifikasi Surat":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800">Verifikasi Surat</span>;
      case "Pengaturan System":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">Pengaturan System</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">{kategori}</span>;
    }
  };

  // Filter logic
  const filteredList = dataList.filter((item) => {
    const matchesSearch =
      item.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.aktifitas.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesKategori = kategoriFilter === "All" || item.kategori === kategoriFilter;
    return matchesSearch && matchesKategori;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredList.length / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredList.slice(indexOfFirstItem, indexOfLastItem);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [searchQuery, kategoriFilter, totalPages, currentPage]);

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0f766e] to-[#084d48] px-6 py-8 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl">
          
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center shadow-inner">
              <Activity size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Log Aktifitas</h1>
              <p className="text-white/80 text-sm mt-1">
                Audit log sistem yang mencatat aktifitas pengguna, perubahan konfigurasi, dan alur verifikasi
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Table */}
      <section className="px-6 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-8">
          
          {/* Controls */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-6">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Cari log atau nama user..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10.5 pr-4 py-3 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-gray-500" />
              <select
                value={kategoriFilter}
                onChange={(e) => {
                  setKategoriFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e] font-semibold"
              >
                <option value="All">Semua Kategori</option>
                <option value="Autentikasi">Autentikasi</option>
                <option value="CRUD Data">CRUD Data</option>
                <option value="Verifikasi Surat">Verifikasi Surat</option>
                <option value="Pengaturan System">Pengaturan System</option>
              </select>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto border border-gray-200 rounded-xl">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">User</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Jenis Aktifitas</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Kategori</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Tanggal & Waktu</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {currentItems.length > 0 ? (
                  currentItems.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <User size={16} className="text-gray-400" />
                          <div className="text-sm font-bold text-gray-900">{item.user}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <Terminal size={14} className="text-[#0f766e]" />
                          <span>{item.aktifitas}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getKategoriBadge(item.kategori)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar size={16} className="text-gray-400" />
                          <span>{item.tanggal}</span>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-400">
                      <Shield size={48} className="mx-auto mb-3 opacity-20" />
                      <p className="text-sm">Tidak ditemukan data log aktifitas.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {filteredList.length > 0 && (
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-gray-150 pt-6">
              <div className="text-sm text-gray-500">
                Menampilkan <span className="font-semibold text-gray-800">{indexOfFirstItem + 1}</span> hingga{" "}
                <span className="font-semibold text-gray-800">
                  {Math.min(indexOfLastItem, filteredList.length)}
                </span>{" "}
                dari <span className="font-semibold text-gray-800">{filteredList.length}</span> baris
              </div>
              <div className="inline-flex gap-1.5">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={18} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3.5 py-1.5 text-sm font-semibold rounded-lg border transition-all ${
                      currentPage === page
                        ? "bg-[#0f766e] border-[#0f766e] text-white shadow-sm"
                        : "border-gray-300 text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
