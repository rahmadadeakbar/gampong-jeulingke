"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Receipt,
  Wallet,
  Save,
  CheckCircle,
  FileUp,
  Edit,
  Trash2,
  RefreshCw,
  Search,
  FileText,
  Download,
  ExternalLink,
  Plus,
  AlertCircle,
  PieChart,
  ShieldCheck,
  Building,
  Hammer,
  Users2,
  Sprout,
  Flame
} from "lucide-react";
import {
  getAllLaporanKeuanganAction,
  saveLaporanKeuanganAction,
  deleteLaporanKeuanganAction,
  getApbgConfigAction,
  saveApbgConfigAction,
} from "@/actions/keuangan.action";
import { getUserAction } from "@/actions/auth.action";
import { KeuanganData, defaultKeuanganData } from "@/data/mock/keuangan";

interface LaporanItem {
  id: number;
  title: string;
  seri?: string;
  description?: string;
  file?: string | null;
  created_at?: string;
}

function formatRupiah(num: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

function formatDateIndo(dateStr?: string | null): string {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export default function KaurKeuanganPage() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "upload" | "budget">("dashboard");
  const [laporanList, setLaporanList] = useState<LaporanItem[]>([]);
  const [keuangan, setKeuangan] = useState<KeuanganData>(defaultKeuanganData);
  const [formData, setFormData] = useState<KeuanganData>(defaultKeuanganData);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  // Sync tab with URL search params (e.g. ?tab=upload or ?tab=budget)
  useEffect(() => {
    const handleUrlTab = () => {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get("tab");
        if (tab === "upload" || tab === "budget" || tab === "dashboard") {
          setActiveTab(tab);
        }
      }
    };
    handleUrlTab();
    window.addEventListener("popstate", handleUrlTab);
    return () => window.removeEventListener("popstate", handleUrlTab);
  }, []);

  const handleTabChange = (tab: "dashboard" | "upload" | "budget") => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (tab === "dashboard") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", tab);
      }
      window.history.pushState({}, "", url.toString());
    }
  };

  // Search in table
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Upload Form State
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadSeri, setUploadSeri] = useState("");
  const [uploadDesc, setUploadDesc] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingBudget, setIsSavingBudget] = useState(false);

  const showToast = (type: "success" | "error" | "info", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadAllKeuangan = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setIsRefreshing(true);

    try {
      // 1. Load real uploaded reports from jlke_laporan_keuangan
      const repRes = await getAllLaporanKeuanganAction();
      if (repRes.success && Array.isArray(repRes.data)) {
        setLaporanList(repRes.data as LaporanItem[]);
      }

      // 2. Load real APBG config from database (jlke_system)
      const apbgRes = await getApbgConfigAction();
      if (apbgRes.success && apbgRes.data) {
        setKeuangan(apbgRes.data);
        setFormData(apbgRes.data);
      } else {
        // Fallback to localStorage or default
        const savedLocal = localStorage.getItem("gampong_keuangan");
        if (savedLocal) {
          try {
            const parsed = JSON.parse(savedLocal);
            setKeuangan(parsed);
            setFormData(parsed);
          } catch {
            setKeuangan(defaultKeuanganData);
            setFormData(defaultKeuanganData);
          }
        }
      }
    } catch (err: any) {
      console.warn("Failed to load financial records:", err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAllKeuangan();
  }, [loadAllKeuangan]);

  // Recalculate dynamic values
  const totalPemasukan = useMemo(() => {
    return (
      Number(keuangan.pemasukan.danaDesa || 0) +
      Number(keuangan.pemasukan.alokasiDanaGampong || 0) +
      Number(keuangan.pemasukan.bagiHasilPajak || 0) +
      Number(keuangan.pemasukan.pendapatanAsliGampong || 0)
    );
  }, [keuangan.pemasukan]);

  const totalPengeluaran = useMemo(() => {
    return (
      Number(keuangan.pengeluaran.pemerintahan || 0) +
      Number(keuangan.pengeluaran.pembangunan || 0) +
      Number(keuangan.pengeluaran.pembinaanKemasyarakatan || 0) +
      Number(keuangan.pengeluaran.pemberdayaanMasyarakat || 0) +
      Number(keuangan.pengeluaran.penanggulanganBencana || 0)
    );
  }, [keuangan.pengeluaran]);

  const saldo = totalPemasukan - totalPengeluaran;

  // Filtered reports
  const filteredReports = useMemo(() => {
    if (!searchQuery.trim()) return laporanList;
    const q = searchQuery.toLowerCase();
    return laporanList.filter(
      (r) =>
        r.title?.toLowerCase().includes(q) ||
        r.seri?.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q)
    );
  }, [laporanList, searchQuery]);

  // Budget progress items
  const budgetProgress = useMemo(() => {
    const total = totalPemasukan > 0 ? totalPemasukan : Number(keuangan.apbgTotal || 1);
    return [
      {
        category: "Penyelenggaraan Pemerintahan",
        icon: Building,
        allocated: total * 0.35,
        spent: Number(keuangan.pengeluaran.pemerintahan || 0),
        color: "bg-teal-600",
      },
      {
        category: "Pembangunan Fisik & Sarana",
        icon: Hammer,
        allocated: total * 0.30,
        spent: Number(keuangan.pengeluaran.pembangunan || 0),
        color: "bg-blue-600",
      },
      {
        category: "Pembinaan Kemasyarakatan",
        icon: Users2,
        allocated: total * 0.15,
        spent: Number(keuangan.pengeluaran.pembinaanKemasyarakatan || 0),
        color: "bg-indigo-600",
      },
      {
        category: "Pemberdayaan Masyarakat",
        icon: Sprout,
        allocated: total * 0.15,
        spent: Number(keuangan.pengeluaran.pemberdayaanMasyarakat || 0),
        color: "bg-amber-600",
      },
      {
        category: "Penanggulangan Bencana & Darurat",
        icon: Flame,
        allocated: total * 0.05,
        spent: Number(keuangan.pengeluaran.penanggulanganBencana || 0),
        color: "bg-rose-600",
      },
    ];
  }, [keuangan, totalPemasukan]);

  // Handle Save Budget
  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingBudget(true);

    try {
      // Calculate new total APBG
      const newApbgTotal =
        Number(formData.pemasukan.danaDesa || 0) +
        Number(formData.pemasukan.alokasiDanaGampong || 0) +
        Number(formData.pemasukan.bagiHasilPajak || 0) +
        Number(formData.pemasukan.pendapatanAsliGampong || 0);

      const payloadToSave: KeuanganData = {
        ...formData,
        apbgTotal: newApbgTotal,
      };

      // 1. Save to Database
      const res = await saveApbgConfigAction(payloadToSave);
      if (!res.success) {
        throw new Error(res.error || "Gagal menyimpan konfigurasi ke server");
      }

      // 2. Mirror to localStorage
      localStorage.setItem("gampong_keuangan", JSON.stringify(payloadToSave));
      setKeuangan(payloadToSave);

      showToast("success", "Anggaran APBG berhasil disimpan ke database!");
      setActiveTab("dashboard");
    } catch (err: any) {
      // Fallback local
      localStorage.setItem("gampong_keuangan", JSON.stringify(formData));
      setKeuangan(formData);
      showToast("info", "Data tersimpan di penyimpanan lokal.");
      setActiveTab("dashboard");
    } finally {
      setIsSavingBudget(false);
    }
  };

  // Handle Upload Laporan
  const handleUploadLaporan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim() || !uploadSeri.trim()) {
      showToast("error", "Judul laporan dan seri wajib diisi.");
      return;
    }

    if (!uploadFile) {
      showToast("error", "Silakan pilih berkas dokumen (PDF/Excel).");
      return;
    }

    setIsUploading(true);
    try {
      const fileFormData = new FormData();
      fileFormData.append("file", uploadFile);

      const payload = {
        title: uploadTitle.trim(),
        seri: uploadSeri.trim(),
        description: uploadDesc.trim(),
      };

      const res = await saveLaporanKeuanganAction(payload, fileFormData);
      if (res.success) {
        showToast("success", "Laporan keuangan berhasil diupload dan dipublikasikan!");
        setUploadTitle("");
        setUploadSeri("");
        setUploadDesc("");
        setUploadFile(null);
        setActiveTab("dashboard");
        await loadAllKeuangan(true);
      } else {
        showToast("error", res.error || "Gagal mengunggah laporan keuangan.");
      }
    } catch (err: any) {
      showToast("error", err?.message || "Terjadi kesalahan saat mengunggah.");
    } finally {
      setIsUploading(false);
    }
  };

  // Handle Delete Laporan
  const handleDeleteLaporan = async (id: number, title: string) => {
    if (!confirm(`Hapus dokumen laporan "${title}" dari database?`)) return;

    try {
      const res = await deleteLaporanKeuanganAction(id);
      if (res.success) {
        setLaporanList((prev) => prev.filter((item) => item.id !== id));
        showToast("success", `Dokumen "${title}" berhasil dihapus.`);
      } else {
        showToast("error", res.error || "Gagal menghapus dokumen.");
      }
    } catch (err: any) {
      showToast("error", err?.message || "Terjadi kesalahan saat menghapus.");
    }
  };

  const handlePemasukanChange = (key: keyof KeuanganData["pemasukan"], val: string) => {
    const numVal = parseInt(val.replace(/\D/g, ""), 10) || 0;
    setFormData((prev) => ({
      ...prev,
      pemasukan: {
        ...prev.pemasukan,
        [key]: numVal,
      },
    }));
  };

  const handlePengeluaranChange = (key: keyof KeuanganData["pengeluaran"], val: string) => {
    const numVal = parseInt(val.replace(/\D/g, ""), 10) || 0;
    setFormData((prev) => ({
      ...prev,
      pengeluaran: {
        ...prev.pengeluaran,
        [key]: numVal,
      },
    }));
  };

  return (
    <main className="w-full bg-gray-50 min-h-screen pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-xl text-white text-sm font-semibold transition-all transform animate-bounce ${
            toastMessage.type === "success"
              ? "bg-[#0f766e]"
              : toastMessage.type === "error"
              ? "bg-rose-600"
              : "bg-blue-600"
          }`}
        >
          {toastMessage.type === "success" && <CheckCircle size={18} />}
          {toastMessage.type === "error" && <AlertCircle size={18} />}
          {toastMessage.type === "info" && <Receipt size={18} />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-14 lg:px-12 text-white">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-4 mb-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner">
                  <DollarSign size={26} className="text-amber-300" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white/80 uppercase tracking-widest">
                    Keuangan & Kas Desa
                  </p>
                  <h1 className="text-3xl font-extrabold text-white sm:text-4xl tracking-tight">
                    Kaur Keuangan
                  </h1>
                </div>
              </div>
              <p className="text-white/90 max-w-2xl text-sm sm:text-base leading-relaxed">
                Kelola Anggaran Pendapatan & Belanja Gampong (APBG), pencatatan realisasi dana desa, pembukuan kas, dan publikasi laporan pertanggungjawaban keuangan Gampong Jeulingke.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => loadAllKeuangan(true)}
                disabled={isRefreshing}
                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl font-semibold text-sm backdrop-blur-md border border-white/20 transition-all flex items-center gap-2"
              >
                <RefreshCw size={16} className={isRefreshing ? "animate-spin" : ""} />
                <span>{isRefreshing ? "Memperbarui..." : "Perbarui"}</span>
              </button>

              <button
                onClick={() => setActiveTab("upload")}
                className="bg-amber-400 hover:bg-amber-300 text-teal-950 px-5 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all flex items-center gap-2"
              >
                <FileUp size={18} />
                <span>Upload Laporan</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-gray-200 bg-white sticky top-0 z-30 shadow-xs">
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
          <div className="flex gap-2 sm:gap-4 py-3 overflow-x-auto">
            <button
              onClick={() => handleTabChange("dashboard")}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                activeTab === "dashboard"
                  ? "bg-[#0f766e] text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <PieChart size={16} />
              <span>Ringkasan APBG & Dokumen Laporan</span>
            </button>
            <button
              onClick={() => handleTabChange("upload")}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                activeTab === "upload"
                  ? "bg-[#0f766e] text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <FileUp size={16} />
              <span>Upload Dokumen Laporan Baru</span>
            </button>
            <button
              onClick={() => handleTabChange("budget")}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                activeTab === "budget"
                  ? "bg-[#0f766e] text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Edit size={16} />
              <span>Input & Sesuaikan Anggaran APBG</span>
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <section className="px-6 py-8 sm:px-8 sm:py-10 lg:px-12">
        <div className="mx-auto max-w-7xl space-y-10">
          {/* TAB 1: DASHBOARD VIEW */}
          {activeTab === "dashboard" && (
            <>
              {/* Financial KPI Cards */}
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                      Realisasi Anggaran APBG {keuangan.tahun}
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                      Ringkasan pendapatan, pengeluaran, dan saldo kas riil desa
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {/* Total Pemasukan */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#14958c] text-white p-6 shadow-md hover:shadow-lg transition-all">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">
                          Total Pendapatan APBG
                        </p>
                        <p className="text-2xl sm:text-3xl font-extrabold mt-2">
                          {formatRupiah(totalPemasukan)}
                        </p>
                        <p className="text-xs text-white/80 mt-1">
                          Dana Desa, ADG, BHPR & PAD
                        </p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                        <TrendingUp size={24} className="text-white" />
                      </div>
                    </div>
                  </div>

                  {/* Total Pengeluaran */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#14958c] text-white p-6 shadow-md hover:shadow-lg transition-all">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">
                          Total Realisasi Belanja
                        </p>
                        <p className="text-2xl sm:text-3xl font-extrabold mt-2">
                          {formatRupiah(totalPengeluaran)}
                        </p>
                        <p className="text-xs text-white/80 mt-1">
                          Realisasi 5 bidang APBG
                        </p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                        <TrendingDown size={24} className="text-white" />
                      </div>
                    </div>
                  </div>

                  {/* Saldo Kas */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#14958c] text-white p-6 shadow-md hover:shadow-lg transition-all">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">
                          Saldo Kas Sisa
                        </p>
                        <p className="text-2xl sm:text-3xl font-extrabold mt-2">
                          {formatRupiah(saldo)}
                        </p>
                        <p className="text-xs text-white/80 mt-1">
                          {saldo >= 0 ? "Surplus kas gampong" : "Defisit kas gampong"}
                        </p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                        <Wallet size={24} className="text-white" />
                      </div>
                    </div>
                  </div>

                  {/* Dokumen Laporan Terbit */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#14958c] text-white p-6 shadow-md hover:shadow-lg transition-all">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">
                          Dokumen Terpublikasi
                        </p>
                        <p className="text-2xl sm:text-3xl font-extrabold mt-2">
                          {loading ? "..." : `${laporanList.length} Berkas`}
                        </p>
                        <p className="text-xs text-white/80 mt-1">
                          Di database jlke_laporan_keuangan
                        </p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                        <Receipt size={24} className="text-white" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress Alokasi Belanja per Bidang */}
              <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-gray-900 flex items-center gap-2">
                      <PieChart size={20} className="text-[#0f766e]" />
                      <span>Distribusi Belanja APBG per Bidang</span>
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Perbandingan pagu anggaran dan realisasi pengeluaran tahun berjalan
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab("budget")}
                    className="text-xs font-bold text-[#0f766e] hover:underline flex items-center gap-1 self-start sm:self-auto"
                  >
                    <span>Ubah Alokasi Anggaran</span>
                    <Edit size={14} />
                  </button>
                </div>

                <div className="space-y-5">
                  {budgetProgress.map((item, idx) => {
                    const percentage = item.allocated > 0 ? Math.min(100, Math.round((item.spent / item.allocated) * 100)) : 0;
                    const Icon = item.icon;
                    return (
                      <div key={idx} className="space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs sm:text-sm">
                          <span className="font-bold text-gray-800 flex items-center gap-2">
                            <Icon size={16} className="text-[#0f766e]" />
                            {item.category}
                          </span>
                          <div className="text-gray-500 font-medium">
                            <span className="font-bold text-gray-900">{formatRupiah(item.spent)}</span>
                            <span> dari {formatRupiah(item.allocated)} ({percentage}%)</span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                          <div
                            className={`h-full ${item.color} rounded-full transition-all duration-500`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tabel Dokumen Laporan Keuangan Real dari Database */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-6 sm:p-8 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-gray-900 flex items-center gap-2">
                      <FileText size={20} className="text-[#0f766e]" />
                      <span>Daftar Dokumen Laporan Keuangan Real</span>
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Dokumen pertanggungjawaban keuangan dan pembukuan resmi dari basis data
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    {/* Search Bar with Fixed Left Padding */}
                    <div className="relative min-w-[260px]">
                      <Search
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        placeholder="Cari judul laporan atau seri..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-11 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent transition-all"
                      />
                    </div>

                    <button
                      onClick={() => setActiveTab("upload")}
                      className="bg-[#0f766e] hover:bg-[#0c5e58] text-white px-4 py-2 rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Plus size={16} />
                      <span>Tambah Laporan</span>
                    </button>
                  </div>
                </div>

                <div className="p-6 sm:p-8">
                  {loading ? (
                    <div className="py-16 text-center">
                      <RefreshCw size={32} className="mx-auto text-teal-600 animate-spin mb-3" />
                      <p className="text-sm font-semibold text-gray-600">Memuat laporan keuangan...</p>
                    </div>
                  ) : filteredReports.length === 0 ? (
                    <div className="rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center bg-gray-50/50">
                      <Receipt size={44} className="mx-auto mb-3 text-gray-400" />
                      <h4 className="text-base font-bold text-gray-800">
                        Belum ada dokumen laporan keuangan.
                      </h4>
                      <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-md mx-auto">
                        Klik tombol &quot;Tambah Laporan&quot; untuk mengunggah dokumen pertanggungjawaban APBG gampong.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 uppercase text-[11px] font-bold tracking-wider">
                          <tr>
                            <th className="py-3 px-4">Judul Dokumen</th>
                            <th className="py-3 px-4">Seri / Periode</th>
                            <th className="py-3 px-4">Keterangan</th>
                            <th className="py-3 px-4">Tanggal Terbit</th>
                            <th className="py-3 px-4 text-center">Berkas</th>
                            <th className="py-3 px-4 text-center">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {filteredReports.map((item) => (
                            <tr key={item.id} className="hover:bg-gray-50/80 transition-colors">
                              <td className="py-3.5 px-4 font-bold text-gray-900">
                                {item.title}
                              </td>
                              <td className="py-3.5 px-4 text-gray-600">
                                <span className="bg-teal-50 text-[#0f766e] border border-teal-100 px-2 py-0.5 rounded text-[11px] font-mono font-bold">
                                  {item.seri || "-"}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-gray-500 max-w-xs truncate">
                                {item.description || "-"}
                              </td>
                              <td className="py-3.5 px-4 text-gray-500 text-xs">
                                {formatDateIndo(item.created_at)}
                              </td>
                              <td className="py-3.5 px-4 text-center">
                                {item.file ? (
                                  <a
                                    href={item.file}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 text-[#0f766e] hover:bg-teal-100 font-bold text-xs transition-colors"
                                  >
                                    <Download size={13} />
                                    <span>Unduh</span>
                                  </a>
                                ) : (
                                  <span className="text-gray-400 text-xs">-</span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-center">
                                <button
                                  onClick={() => handleDeleteLaporan(item.id, item.title)}
                                  className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 p-2 rounded-lg transition-colors"
                                  title="Hapus Dokumen"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: UPLOAD DOKUMEN LAPORAN */}
          {activeTab === "upload" && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-10 shadow-sm max-w-3xl mx-auto">
              <div className="mb-8">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <FileUp size={22} className="text-[#0f766e]" />
                  <span>Upload Dokumen Laporan Keuangan</span>
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  Unggah berkas pertanggungjawaban keuangan APBG untuk dipublikasikan pada sistem dan portal publik
                </p>
              </div>

              <form onSubmit={handleUploadLaporan} className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Judul Laporan Keuangan <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Laporan Realisasi Anggaran Pendapatan & Belanja Semester I TA 2026"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                      Seri / Nomor Periode <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: TA-2026-S1"
                      value={uploadSeri}
                      onChange={(e) => setUploadSeri(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                      Pilih Berkas Lampiran (PDF / Excel) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="file"
                      required
                      accept=".pdf,.xlsx,.xls,.docx,.doc"
                      onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                      className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-teal-50 file:text-[#0f766e]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Keterangan / Rincian Singkat
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Tuliskan catatan atau ringkasan dokumen keuangan..."
                    value={uploadDesc}
                    onChange={(e) => setUploadDesc(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setActiveTab("dashboard")}
                    className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-100 transition-all"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={isUploading}
                    className="bg-[#0f766e] hover:bg-[#0c5e58] disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-md transition-all flex items-center gap-2"
                  >
                    {isUploading ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Mengunggah...</span>
                      </>
                    ) : (
                      <>
                        <Save size={16} />
                        <span>Simpan & Publikasikan</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: INPUT & SESUAIKAN ANGGARAN APBG */}
          {activeTab === "budget" && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-10 shadow-sm max-w-4xl mx-auto">
              <div className="mb-8">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Edit size={22} className="text-[#0f766e]" />
                  <span>Input & Penyesuaian Anggaran APBG</span>
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  Atur alokasi pendapatan dan belanja APBG yang akan tersimpan langsung di basis data sistem gampong
                </p>
              </div>

              <form onSubmit={handleSaveBudget} className="space-y-8">
                {/* Section Pendapatan */}
                <div className="space-y-4">
                  <div className="border-b border-gray-200 pb-2">
                    <h4 className="text-base font-bold text-[#0f766e] flex items-center gap-2">
                      <TrendingUp size={18} />
                      <span>Rincian Pendapatan Gampong (Pemasukan)</span>
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Dana Desa (DDS) APBN
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xs pointer-events-none select-none">
                          Rp
                        </span>
                        <input
                          type="text"
                          value={formData.pemasukan.danaDesa.toLocaleString("id-ID")}
                          onChange={(e) => handlePemasukanChange("danaDesa", e.target.value)}
                          className="w-full !pl-14 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Alokasi Dana Gampong (ADG) Kota
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xs pointer-events-none select-none">
                          Rp
                        </span>
                        <input
                          type="text"
                          value={formData.pemasukan.alokasiDanaGampong.toLocaleString("id-ID")}
                          onChange={(e) => handlePemasukanChange("alokasiDanaGampong", e.target.value)}
                          className="w-full !pl-14 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Bagi Hasil Pajak & Retribusi (BHPR)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xs pointer-events-none select-none">
                          Rp
                        </span>
                        <input
                          type="text"
                          value={formData.pemasukan.bagiHasilPajak.toLocaleString("id-ID")}
                          onChange={(e) => handlePemasukanChange("bagiHasilPajak", e.target.value)}
                          className="w-full !pl-14 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Pendapatan Asli Gampong (PAG)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xs pointer-events-none select-none">
                          Rp
                        </span>
                        <input
                          type="text"
                          value={formData.pemasukan.pendapatanAsliGampong.toLocaleString("id-ID")}
                          onChange={(e) => handlePemasukanChange("pendapatanAsliGampong", e.target.value)}
                          className="w-full !pl-14 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section Belanja */}
                <div className="space-y-4">
                  <div className="border-b border-gray-200 pb-2">
                    <h4 className="text-base font-bold text-rose-600 flex items-center gap-2">
                      <TrendingDown size={18} />
                      <span>Rincian Belanja Gampong (Pengeluaran per Bidang)</span>
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        1. Bidang Penyelenggaraan Pemerintahan
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xs pointer-events-none select-none">
                          Rp
                        </span>
                        <input
                          type="text"
                          value={formData.pengeluaran.pemerintahan.toLocaleString("id-ID")}
                          onChange={(e) => handlePengeluaranChange("pemerintahan", e.target.value)}
                          className="w-full !pl-14 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        2. Bidang Pembangunan Gampong
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xs pointer-events-none select-none">
                          Rp
                        </span>
                        <input
                          type="text"
                          value={formData.pengeluaran.pembangunan.toLocaleString("id-ID")}
                          onChange={(e) => handlePengeluaranChange("pembangunan", e.target.value)}
                          className="w-full !pl-14 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        3. Bidang Pembinaan Kemasyarakatan
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xs pointer-events-none select-none">
                          Rp
                        </span>
                        <input
                          type="text"
                          value={formData.pengeluaran.pembinaanKemasyarakatan.toLocaleString("id-ID")}
                          onChange={(e) => handlePengeluaranChange("pembinaanKemasyarakatan", e.target.value)}
                          className="w-full !pl-14 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        4. Bidang Pemberdayaan Masyarakat
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xs pointer-events-none select-none">
                          Rp
                        </span>
                        <input
                          type="text"
                          value={formData.pengeluaran.pemberdayaanMasyarakat.toLocaleString("id-ID")}
                          onChange={(e) => handlePengeluaranChange("pemberdayaanMasyarakat", e.target.value)}
                          className="w-full !pl-14 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        5. Bidang Penanggulangan Bencana & Mendesak
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xs pointer-events-none select-none">
                          Rp
                        </span>
                        <input
                          type="text"
                          value={formData.pengeluaran.penanggulanganBencana.toLocaleString("id-ID")}
                          onChange={(e) => handlePengeluaranChange("penanggulanganBencana", e.target.value)}
                          className="w-full !pl-14 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setActiveTab("dashboard")}
                    className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-100 transition-all"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={isSavingBudget}
                    className="bg-[#0f766e] hover:bg-[#0c5e58] disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-md transition-all flex items-center gap-2"
                  >
                    {isSavingBudget ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <Save size={16} />
                        <span>Simpan Anggaran ke Database</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
