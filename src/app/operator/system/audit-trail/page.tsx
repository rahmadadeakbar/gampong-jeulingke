"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Filter, ShieldAlert, ChevronLeft, ChevronRight, FileText, Calendar, CheckCircle, Clock } from "lucide-react";

interface AuditTrailItem {
  id: number;
  warga: string;
  jenisSurat: string;
  statusSurat: "Diajukan" | "Terverifikasi" | "Disetujui Sekdes" | "Selesai" | "Ditolak";
  tanggal: string;
}

const mockAuditTrails: AuditTrailItem[] = [
  { id: 1, warga: "Rahmad Ade Akbar", jenisSurat: "Surat Keterangan Usaha (SKU)", statusSurat: "Selesai", tanggal: "2026-06-20 08:30" },
  { id: 2, warga: "Siti Nurhaliza", jenisSurat: "Surat Keterangan Tidak Mampu (SKTM)", statusSurat: "Disetujui Sekdes", tanggal: "2026-06-19 17:45" },
  { id: 3, warga: "Teuku Rayyan", jenisSurat: "Surat Keterangan Domisili", statusSurat: "Terverifikasi", tanggal: "2026-06-19 14:20" },
  { id: 4, warga: "Cut Nyak Meutia", jenisSurat: "Surat Keterangan Belum Menikah", statusSurat: "Diajukan", tanggal: "2026-06-19 10:15" },
  { id: 5, warga: "Budi Dermawan", jenisSurat: "Surat Keterangan Kematian", statusSurat: "Selesai", tanggal: "2026-06-18 16:40" },
  { id: 6, warga: "Dewi Anggraini", jenisSurat: "Surat Keterangan Usaha (SKU)", statusSurat: "Ditolak", tanggal: "2026-06-18 11:10" },
  { id: 7, warga: "Ahmad Subarjo", jenisSurat: "Surat Keterangan Domisili", statusSurat: "Selesai", tanggal: "2026-06-17 09:00" },
];

export default function AuditTrailPage() {
  const [dataList, setDataList] = useState<AuditTrailItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    const saved = localStorage.getItem("gampong_audit_trail");
    if (saved) {
      try {
        setDataList(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load audit trail data", e);
        setDataList(mockAuditTrails);
      }
    } else {
      setDataList(mockAuditTrails);
      localStorage.setItem("gampong_audit_trail", JSON.stringify(mockAuditTrails));
    }
  }, []);

  const getStatusBadge = (status: AuditTrailItem["statusSurat"]) => {
    switch (status) {
      case "Selesai":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">Selesai / Cetak</span>;
      case "Disetujui Sekdes":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">Disetujui Sekdes</span>;
      case "Terverifikasi":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800">Terverifikasi</span>;
      case "Diajukan":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">Diajukan</span>;
      case "Ditolak":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">Ditolak</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">{status}</span>;
    }
  };

  // Filter data
  const filteredList = dataList.filter((item) => {
    const matchesSearch =
      item.warga.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.jenisSurat.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "All" || item.statusSurat === statusFilter;
    return matchesSearch && matchesStatus;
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
  }, [searchQuery, statusFilter, totalPages, currentPage]);

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0f766e] to-[#084d48] px-6 py-8 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl">
          
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center shadow-inner">
              <ShieldAlert size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Audit Trail</h1>
              <p className="text-white/80 text-sm mt-1">
                Lacak riwayat perubahan status dokumen pengajuan surat warga secara transparan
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
                placeholder="Cari nama warga atau jenis surat..."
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
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e] font-semibold"
              >
                <option value="All">Semua Status</option>
                <option value="Diajukan">Diajukan</option>
                <option value="Terverifikasi">Terverifikasi</option>
                <option value="Disetujui Sekdes">Disetujui Sekdes</option>
                <option value="Selesai">Selesai</option>
                <option value="Ditolak">Ditolak</option>
              </select>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto border border-gray-200 rounded-xl">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Nama Warga</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Jenis Surat</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Status Surat</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Tanggal Perubahan</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {currentItems.length > 0 ? (
                  currentItems.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-gray-900">{item.warga}</div>
                        <div className="text-xs text-gray-400 font-mono">UID: usr_{item.id * 123}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <FileText size={16} className="text-[#0f766e]" />
                          <span className="font-medium">{item.jenisSurat}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(item.statusSurat)}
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
                      <ShieldAlert size={48} className="mx-auto mb-3 opacity-20" />
                      <p className="text-sm">Tidak ditemukan data audit trail status surat.</p>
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
