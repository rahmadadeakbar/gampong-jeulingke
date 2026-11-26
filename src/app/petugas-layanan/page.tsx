"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  HeadsetIcon,
  FileText,
  Clock,
  CheckCircle2,
  Users,
  Inbox,
  Check,
  X,
  Eye,
  Search,
  RefreshCw,
  Printer,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  FileCheck,
  MapPin,
  Calendar,
  AlertCircle
} from "lucide-react";
import { getAllDataSuratAction, updateStatusAction } from "@/actions/surat.action";
import { getSessionAction } from "@/actions/auth.action";
import { db, type LocalDataSurat } from "@/lib/dexie";
import { DATA_SURAT_LEVEL_DICT } from "@/libs/dictionary";

interface SuratItem {
  id: number;
  nik: string;
  nosurat?: string | null;
  master_id?: number | null;
  dusun?: string | null;
  level: number;
  created_at?: string;
  field?: Record<string, any>;
  master?: {
    title: string;
    template?: string;
  };
  dusun_detail?: {
    nama: string;
  };
}

const STATUS_CONFIG: Record<number, { label: string; bg: string; text: string; border: string }> = {
  0: { label: "Draft", bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200" },
  1: { label: "Verifikasi Kadus", bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  2: { label: "Sedang Diproses", bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  3: { label: "Dibatalkan", bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200" },
  4: { label: "Disetujui Keuchik", bg: "bg-teal-50", text: "text-teal-700", border: "border-teal-200" },
  5: { label: "Siap Dicetak", bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
  6: { label: "Diambil / Selesai", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
};

function formatSuratDate(dateStr?: string | null): string {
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

export default function PetugasLayananPage() {
  const [suratList, setSuratList] = useState<SuratItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  // Filters & Search
  const [activeTab, setActiveTab] = useState<"all" | "new" | "process" | "approved" | "completed">("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal Detail
  const [selectedSurat, setSelectedSurat] = useState<SuratItem | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  const showToast = (type: "success" | "error" | "info", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setIsRefreshing(true);

    try {
      // 1. Ambil session user
      try {
        const sessRes = await getSessionAction();
        if (sessRes.success && sessRes.session?.user?.id) {
          setCurrentUserId(sessRes.session.user.id);
        }
      } catch (e) {
        console.warn("Session check error:", e);
      }

      // 2. Load data surat dari server
      let loadedSurat: SuratItem[] = [];
      try {
        const suratRes = await getAllDataSuratAction();
        if (suratRes.success && Array.isArray(suratRes.data)) {
          loadedSurat = suratRes.data as SuratItem[];
          setSuratList(loadedSurat);

          // Simpan ke cache Dexie
          try {
            const localDataToSave: LocalDataSurat[] = loadedSurat.map((item) => ({
              id: item.id,
              nik: item.nik,
              nosurat: item.nosurat || null,
              master_id: item.master_id || null,
              dusun: item.dusun || null,
              level: item.level,
              created_at: item.created_at || new Date().toISOString(),
              field: item.field || {},
              master: item.master ? { title: item.master.title, template: item.master.template || "" } : undefined,
              dusun_detail: item.dusun_detail ? { nama: item.dusun_detail.nama } : undefined,
            }));
            await db.local_data_surat.clear();
            await db.local_data_surat.bulkPut(localDataToSave);
          } catch (dexieErr) {
            console.warn("Gagal simpan cache Dexie:", dexieErr);
          }
        }
      } catch (netErr) {
        console.warn("Koneksi server gagal, memuat dari Dexie:", netErr);
        // Fallback Dexie jika offline
        try {
          const cached = await db.local_data_surat.toArray();
          if (cached && cached.length > 0) {
            loadedSurat = cached as SuratItem[];
            setSuratList(loadedSurat);
          }
        } catch (dbErr) {
          console.error("Gagal baca Dexie:", dbErr);
        }
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Update Status Surat
  const handleUpdateStatus = async (id: number, action: string, targetLevel: number, successText: string) => {
    setActionLoadingId(id);
    try {
      const res = await updateStatusAction({
        id,
        action,
        level: targetLevel,
        userId: currentUserId,
      });

      if (res.success) {
        showToast("success", successText);
        setSuratList((prev) =>
          prev.map((item) => (item.id === id ? { ...item, level: targetLevel } : item))
        );

        // Update di Dexie
        try {
          await db.local_data_surat.update(id, { level: targetLevel });
        } catch (dexErr) {
          console.warn("Gagal update Dexie:", dexErr);
        }

        if (selectedSurat?.id === id) {
          setSelectedSurat((prev) => (prev ? { ...prev, level: targetLevel } : null));
        }
      } else {
        showToast("error", res.error || "Gagal memperbarui status surat.");
      }
    } catch (err: any) {
      showToast("error", err?.message || "Terjadi kesalahan sistem.");
    } finally {
      setActionLoadingId(null);
    }
  };

  // Metrics Calculation
  const metrics = useMemo(() => {
    const baru = suratList.filter((s) => s.level === 0 || s.level === 1).length;
    const proses = suratList.filter((s) => s.level === 2).length;
    const disetujui = suratList.filter((s) => s.level === 4).length;
    const selesai = suratList.filter((s) => s.level === 5 || s.level === 6).length;
    return {
      baru,
      proses,
      disetujui,
      selesai,
      total: suratList.length,
    };
  }, [suratList]);

  // Filter & Search Logic
  const filteredSurat = useMemo(() => {
    return suratList.filter((item) => {
      // Tab filter
      if (activeTab === "new" && item.level !== 0 && item.level !== 1) return false;
      if (activeTab === "process" && item.level !== 2) return false;
      if (activeTab === "approved" && item.level !== 4) return false;
      if (activeTab === "completed" && item.level !== 5 && item.level !== 6) return false;

      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const nama = (item.field?.nama || item.field?.name || "").toLowerCase();
        const nik = (item.nik || "").toLowerCase();
        const jenis = (item.master?.title || "").toLowerCase();
        const nomor = (item.nosurat || "").toLowerCase();
        const dusun = (item.dusun_detail?.nama || "").toLowerCase();

        return (
          nama.includes(query) ||
          nik.includes(query) ||
          jenis.includes(query) ||
          nomor.includes(query) ||
          dusun.includes(query)
        );
      }

      return true;
    });
  }, [suratList, activeTab, searchQuery]);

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
          {toastMessage.type === "success" && <CheckCircle2 size={18} />}
          {toastMessage.type === "error" && <AlertCircle size={18} />}
          {toastMessage.type === "info" && <ShieldCheck size={18} />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Hero Header */}
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-14 lg:px-12 text-white">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-4 mb-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner">
                  <HeadsetIcon size={26} className="text-white" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white/80 uppercase tracking-widest">
                    Pelayanan Terpadu Satu Pintu (PTSP)
                  </p>
                  <h1 className="text-3xl font-extrabold text-white sm:text-4xl tracking-tight">
                    Petugas Layanan
                  </h1>
                </div>
              </div>
              <p className="text-white/90 max-w-2xl text-sm sm:text-base leading-relaxed">
                Verifikasi berkas persyaratan permohonan surat keterangan warga, lakukan proses registrasi, dan finalisasi dokumen resmi Gampong Jeulingke.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => loadData(true)}
                disabled={isRefreshing}
                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl font-semibold text-sm backdrop-blur-md border border-white/20 transition-all flex items-center gap-2"
              >
                <RefreshCw size={16} className={isRefreshing ? "animate-spin" : ""} />
                <span>{isRefreshing ? "Menyinkronkan..." : "Sinkronkan Data"}</span>
              </button>

              <Link
                href="/layanan/surat"
                className="bg-white text-[#0f766e] hover:bg-teal-50 px-5 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all flex items-center gap-2"
              >
                <FileText size={18} />
                <span>Buat Permohonan Baru</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <section className="px-6 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          {/* Key Metrics Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-8">
            <div className="rounded-2xl bg-white border border-gray-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Menunggu Verifikasi</span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Inbox size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-gray-900">{metrics.baru}</p>
              <p className="text-xs text-amber-600 font-semibold mt-1">Perlu dicek petugas</p>
            </div>

            <div className="rounded-2xl bg-white border border-gray-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Sedang Diproses</span>
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Clock size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-gray-900">{metrics.proses}</p>
              <p className="text-xs text-blue-600 font-semibold mt-1">Menunggu persetujuan kades</p>
            </div>

            <div className="rounded-2xl bg-white border border-gray-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Disetujui Keuchik</span>
                <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
                  <FileCheck size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-[#0f766e]">{metrics.disetujui}</p>
              <p className="text-xs text-teal-600 font-semibold mt-1">Siap dicetak & diserahkan</p>
            </div>

            <div className="rounded-2xl bg-white border border-gray-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Selesai / Diambil</span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-gray-900">{metrics.selesai}</p>
              <p className="text-xs text-emerald-600 font-semibold mt-1">Dokumen telah diambil warga</p>
            </div>

            <div className="rounded-2xl bg-white border border-gray-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Layanan</span>
                <div className="w-8 h-8 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center">
                  <Users size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-gray-900">{metrics.total}</p>
              <p className="text-xs text-gray-500 font-semibold mt-1">Seluruh arsip permohonan</p>
            </div>
          </div>

          {/* Main Table Card */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-12">
            {/* Header Controls & Filter Tabs */}
            <div className="p-6 border-b border-gray-200 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Antrean Pelayanan Surat</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Data realtime dari database persuratan desa (jlke_data_surat)
                  </p>
                </div>

                {/* Search Bar with Fixed Icon Padding */}
                <div className="relative w-full md:w-80">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari NIK, nama pemohon, jenis surat..."
                    className="w-full pl-10.5 pr-4 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:bg-white transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {[
                  { key: "all", label: "Semua Permohonan", count: metrics.total },
                  { key: "new", label: "Menunggu Verifikasi", count: metrics.baru },
                  { key: "process", label: "Sedang Diproses", count: metrics.proses },
                  { key: "approved", label: "Disetujui Keuchik", count: metrics.disetujui },
                  { key: "completed", label: "Selesai", count: metrics.selesai },
                ].map((tab) => {
                  const isActive = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key as any)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                        isActive
                          ? "bg-[#0f766e] text-white shadow-xs"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                          isActive ? "bg-white/20 text-white" : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* List / Table */}
            <div className="p-6">
              {loading ? (
                <div className="p-16 text-center">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-solid border-[#0f766e] border-r-transparent mb-3" />
                  <p className="text-gray-500 text-sm">Memuat permohonan persuratan...</p>
                </div>
              ) : filteredSurat.length === 0 ? (
                <div className="p-16 text-center border-2 border-dashed border-gray-200 rounded-2xl">
                  <FileText size={48} className="mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-700 font-bold text-sm">Tidak ada data permohonan yang sesuai filter</p>
                  <p className="text-gray-400 text-xs mt-1">Silakan sesuaikan kata kunci pencarian atau tab filter di atas.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredSurat.map((surat) => {
                    const statusInfo = STATUS_CONFIG[surat.level] || {
                      label: DATA_SURAT_LEVEL_DICT[surat.level] || "Proses",
                      bg: "bg-gray-50",
                      text: "text-gray-700",
                      border: "border-gray-200",
                    };
                    const namaPemohon = surat.field?.nama || surat.field?.name || "Warga Jeulingke";
                    const isProcessing = actionLoadingId === surat.id;

                    return (
                      <div
                        key={surat.id}
                        className="p-5 rounded-2xl border border-gray-200 hover:border-[#0f766e]/40 hover:shadow-md transition-all bg-white"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          {/* Info Pemohon */}
                          <div className="space-y-2 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-[11px] font-bold px-2.5 py-1 rounded-md border ${statusInfo.bg} ${statusInfo.text} ${statusInfo.border}`}
                              >
                                {statusInfo.label}
                              </span>
                              <span className="text-xs text-gray-400 font-medium">
                                No. Registrasi: #{surat.id}
                              </span>
                              {surat.nosurat && (
                                <span className="text-xs font-semibold bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                                  {surat.nosurat}
                                </span>
                              )}
                              <span className="text-xs text-gray-400">
                                Diajukan: {formatSuratDate(surat.created_at)}
                              </span>
                            </div>

                            <div>
                              <h3 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
                                {namaPemohon}
                                <span className="text-xs font-normal text-gray-500">
                                  (NIK: {surat.nik})
                                </span>
                              </h3>
                              <p className="text-sm font-semibold text-[#0f766e] mt-0.5">
                                {surat.master?.title || "Surat Keterangan"}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-gray-600">
                              {surat.dusun_detail?.nama && (
                                <span className="flex items-center gap-1">
                                  <MapPin size={13} className="text-gray-400" />
                                  Dusun {surat.dusun_detail.nama}
                                </span>
                              )}
                              {surat.field?.keperluan && (
                                <span className="truncate max-w-md">
                                  <strong>Keperluan:</strong> {surat.field.keperluan}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-gray-100">
                            <button
                              onClick={() => setSelectedSurat(surat)}
                              className="px-3.5 py-2 rounded-xl text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-all flex items-center gap-1.5"
                            >
                              <Eye size={14} />
                              <span>Lihat Berkas</span>
                            </button>

                            {/* Tombol aksi sesuai status */}
                            {(surat.level === 0 || surat.level === 1) && (
                              <button
                                onClick={() =>
                                  handleUpdateStatus(
                                    surat.id,
                                    "proses",
                                    2,
                                    `Permohonan ${namaPemohon} berhasil diverifikasi dan masuk tahap proses.`
                                  )
                                }
                                disabled={isProcessing}
                                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#0f766e] hover:bg-[#0d655e] transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                              >
                                {isProcessing ? (
                                  <RefreshCw size={14} className="animate-spin" />
                                ) : (
                                  <Check size={14} />
                                )}
                                <span>Verifikasi & Proses</span>
                              </button>
                            )}

                            {surat.level === 2 && (
                              <span className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-2 rounded-xl flex items-center gap-1.5">
                                <Clock size={13} />
                                <span>Menunggu Approval Kades</span>
                              </span>
                            )}

                            {surat.level === 4 && (
                              <button
                                onClick={() =>
                                  handleUpdateStatus(
                                    surat.id,
                                    "upload",
                                    5,
                                    `Surat ${namaPemohon} ditandai sudah dicetak dan siap diambil warga.`
                                  )
                                }
                                disabled={isProcessing}
                                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                              >
                                {isProcessing ? (
                                  <RefreshCw size={14} className="animate-spin" />
                                ) : (
                                  <Printer size={14} />
                                )}
                                <span>Tandai Siap Dicetak</span>
                              </button>
                            )}

                            {surat.level === 5 && (
                              <button
                                onClick={() =>
                                  handleUpdateStatus(
                                    surat.id,
                                    "selesai",
                                    6,
                                    `Surat resmi telah diserahkan kepada ${namaPemohon}. Status selesai!`
                                  )
                                }
                                disabled={isProcessing}
                                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                              >
                                {isProcessing ? (
                                  <RefreshCw size={14} className="animate-spin" />
                                ) : (
                                  <CheckCircle2 size={14} />
                                )}
                                <span>Konfirmasi Diambil (Selesai)</span>
                              </button>
                            )}

                            {surat.level === 6 && (
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl flex items-center gap-1.5">
                                <CheckCircle2 size={13} />
                                <span>Selesai & Diarsipkan</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Standar Layanan Info */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-xs">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Petunjuk Alur Pelayanan Persuratan</h3>
            <div className="grid gap-4 sm:grid-cols-4 text-xs">
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                <p className="font-bold text-gray-900 mb-1">1. Verifikasi Berkas</p>
                <p className="text-gray-500">Periksa kecocokan data NIK, KTP, dan kelengkapan dokumen pendukung yang diunggah warga.</p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                <p className="font-bold text-gray-900 mb-1">2. Teruskan ke Pimpinan</p>
                <p className="text-gray-500">Setelah diverifikasi, berkas masuk antrean persetujuan dan TTE Kepala Desa.</p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                <p className="font-bold text-gray-900 mb-1">3. Cetak Dokumen</p>
                <p className="text-gray-500">Setelah disetujui pimpinan, petugas mencetak surat resmi dengan cap dan tanda tangan basah/digital.</p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                <p className="font-bold text-gray-900 mb-1">4. Penyerahan & Selesai</p>
                <p className="text-gray-500">Warga mengambil surat di loket pelayanan. Petugas mengonfirmasi status menjadi Diambil / Selesai.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modal Detail Berkas */}
      {selectedSurat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-gray-200 pb-4 mb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Detail Permohonan Surat</h3>
                <p className="text-xs text-gray-500">ID #{selectedSurat.id} • {selectedSurat.master?.title}</p>
              </div>
              <button
                onClick={() => setSelectedSurat(null)}
                className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3 bg-gray-50 p-4 rounded-xl">
                <div>
                  <span className="text-gray-400 block text-[11px]">Nama Pemohon</span>
                  <span className="font-bold text-gray-900">{selectedSurat.field?.nama || selectedSurat.field?.name || "-"}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[11px]">NIK</span>
                  <span className="font-bold text-gray-900">{selectedSurat.nik}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[11px]">Dusun</span>
                  <span className="font-bold text-gray-900">{selectedSurat.dusun_detail?.nama || selectedSurat.dusun || "-"}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[11px]">Nomor Surat</span>
                  <span className="font-bold text-gray-900">{selectedSurat.nosurat || "Belum Diterbitkan"}</span>
                </div>
              </div>

              {/* Rincian Isian Form */}
              <div>
                <h4 className="font-bold text-gray-900 mb-2 text-xs uppercase tracking-wider">Data Isian Surat</h4>
                <div className="border border-gray-200 rounded-xl divide-y divide-gray-100">
                  {Object.entries(selectedSurat.field || {}).map(([key, val]) => {
                    if (typeof val === "object" || key.startsWith("file_") || key.includes("base64")) return null;
                    return (
                      <div key={key} className="flex justify-between p-2.5 text-xs">
                        <span className="text-gray-500 capitalize">{key.replace(/_/g, " ")}</span>
                        <span className="font-semibold text-gray-800 text-right">{String(val || "-")}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Lampiran / Berkas File */}
              <div>
                <h4 className="font-bold text-gray-900 mb-2 text-xs uppercase tracking-wider">Berkas Lampiran</h4>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(selectedSurat.field || {})
                    .filter(([key, val]) => (key.startsWith("file_") || key.includes("ktp") || key.includes("kk")) && typeof val === "string")
                    .map(([key, fileUrl]) => (
                      <a
                        key={key}
                        href={fileUrl as string}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-2 rounded-lg bg-teal-50 border border-teal-200 text-[#0f766e] text-xs font-bold hover:bg-teal-100 transition-colors flex items-center gap-1.5"
                      >
                        <ExternalLink size={14} />
                        <span>Lihat {key.replace("file_", "").toUpperCase()}</span>
                      </a>
                    ))}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-200 flex justify-end gap-2">
              <button
                onClick={() => setSelectedSurat(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
