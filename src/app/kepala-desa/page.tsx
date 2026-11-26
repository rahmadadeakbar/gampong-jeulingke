"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Crown,
  Users,
  FileText,
  Calendar,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  CheckCircle,
  Eye,
  FileCheck,
  UserCheck,
  Search,
  RefreshCw,
  Clock,
  MapPin,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  X,
  FileBadge,
  Globe,
  Lock
} from "lucide-react";
import { getAllDataSuratAction, updateStatusAction } from "@/actions/surat.action";
import { getStatistikFrontpageAction } from "@/actions/statistik.action";
import { getAllAgendaAction } from "@/actions/agenda.action";
import { getAllLaporanKeuanganAction } from "@/actions/keuangan.action";
import { getSessionAction } from "@/actions/auth.action";
import { db } from "@/lib/dexie";
import { isAgendaPublished } from "@/lib/formatters";

interface SuratItem {
  id: number;
  nik: string;
  nosurat?: string | null;
  master_id?: number | null;
  dusun?: string | null;
  level: number;
  created_at?: string;
  field?: Record<string, unknown>;
  master?: {
    title: string;
    template?: string;
  };
  dusun_detail?: {
    nama: string;
  };
}

interface AgendaItem {
  uid: string;
  title: string;
  content?: string;
  date: string;
  time?: string;
  location?: string;
  status?: string;
}

const STATUS_CONFIG: Record<number, { label: string; bg: string; text: string; border: string }> = {
  0: { label: "Draft", bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200" },
  1: { label: "Verifikasi Kadus", bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  2: { label: "Butuh Persetujuan", bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  3: { label: "Dibatalkan", bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200" },
  4: { label: "Disetujui Kades", bg: "bg-teal-50", text: "text-teal-700", border: "border-teal-200" },
  5: { label: "Dicetak", bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
  6: { label: "Diambil Warga", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
};

function formatDashboardDate(dateStr?: string | null): string {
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

export default function KepalaDesaPage() {
  const [suratList, setSuratList] = useState<SuratItem[]>([]);
  const [agendaList, setAgendaList] = useState<AgendaItem[]>([]);
  const [statistik, setStatistik] = useState<{
    totalKK: number;
    totalPenduduk: number;
    totalWarga: number;
    totalSuratDiproses: number;
  }>({
    totalKK: 0,
    totalPenduduk: 0,
    totalWarga: 0,
    totalSuratDiproses: 0,
  });
  const [totalLaporanKeuangan, setTotalLaporanKeuangan] = useState<number>(0);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  // Filter & Search states
  const [filterTab, setFilterTab] = useState<"pending" | "all" | "approved">("pending");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal Detail State
  const [selectedSurat, setSelectedSurat] = useState<SuratItem | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  const showToast = (type: "success" | "error" | "info", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadAllData = useCallback(async (isSilent = false) => {
    if (isSilent) {
      setIsRefreshing(true);
    }

    try {
      // 1. Session
      try {
        const sessRes = await getSessionAction();
        if (sessRes.success && sessRes.session?.user?.id) {
          setCurrentUserId(sessRes.session.user.id);
        }
      } catch (e) {
        console.warn("Session check fallback:", e);
      }

      // 2. Data Surat (Online first, Dexie fallback)
      let loadedSurat: SuratItem[] = [];
      try {
        const suratRes = await getAllDataSuratAction();
        if (suratRes.success && Array.isArray(suratRes.data)) {
          loadedSurat = suratRes.data as SuratItem[];
          setSuratList(loadedSurat);

          // Cache to Dexie for offline support
          try {
            await db.local_data_surat.bulkPut(
              loadedSurat.map((s) => ({
                id: Number(s.id),
                nik: s.nik,
                master_id: s.master_id,
                level: s.level,
                field: s.field,
                nosurat: s.nosurat,
                created_at: s.created_at,
                master: s.master ? { title: s.master.title || "", template: s.master.template || "" } : undefined,
                dusun: s.dusun,
              }))
            );
          } catch (dexieErr) {
            console.warn("Dexie cache update notice:", dexieErr);
          }
        } else {
          throw new Error(suratRes.error || "Gagal memuat surat dari server");
        }
      } catch (err) {
        console.warn("Server fetch failed, falling back to Dexie cache:", err);
        try {
          const cached = await db.local_data_surat.toArray();
          if (cached && cached.length > 0) {
            loadedSurat = cached as unknown as SuratItem[];
            setSuratList(loadedSurat);
          }
        } catch (dbErr) {
          console.error("Dexie offline read failed:", dbErr);
        }
      }

      // 3. Statistik Frontpage (KK, Warga, Penduduk)
      try {
        const statsRes = await getStatistikFrontpageAction();
        if (statsRes.success && statsRes.data) {
          setStatistik({
            totalKK: Number(statsRes.data.totalKK) || 0,
            totalPenduduk: Number(statsRes.data.totalPenduduk) || 0,
            totalWarga: Number(statsRes.data.totalWarga) || 0,
            totalSuratDiproses: Number(statsRes.data.totalSuratDiproses) || 0,
          });
        }
      } catch (statsErr) {
        console.warn("Failed to fetch statistics:", statsErr);
      }

      // 4. Agenda Desa
      try {
        const agendaRes = await getAllAgendaAction();
        if (agendaRes.success && Array.isArray(agendaRes.data)) {
          setAgendaList(agendaRes.data as AgendaItem[]);
        }
      } catch (agendaErr) {
        console.warn("Failed to fetch agenda:", agendaErr);
      }

      // 5. Laporan Keuangan Count
      try {
        const keuRes = await getAllLaporanKeuanganAction();
        if (keuRes.success && Array.isArray(keuRes.data)) {
          setTotalLaporanKeuangan(keuRes.data.length);
        }
      } catch (keuErr) {
        console.warn("Failed to fetch keuangan:", keuErr);
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAllData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAllData]);

  // Handle Approve Surat
  const handleApproveSurat = async (item: SuratItem) => {
    if (!confirm(`Setujui permohonan surat "${item.master?.title || 'Surat Keterangan'}" untuk warga ${item.field?.nama || item.nik}?`)) {
      return;
    }

    setActionLoadingId(item.id);
    const targetLevel = 4; // Disetujui Kades

    try {
      const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

      if (isOffline) {
        // Save to Dexie locally
        await db.local_data_surat.update(item.id, {
          level: targetLevel,
          update_datetime: new Date().toISOString(),
        });

        setSuratList((prev) =>
          prev.map((s) => (s.id === item.id ? { ...s, level: targetLevel } : s))
        );

        showToast("info", "Surat berhasil disetujui dalam mode offline (tersimpan di IndexedDB).");
        return;
      }

      const res = await updateStatusAction({
        id: item.id,
        action: "setujui",
        level: targetLevel,
        userId: currentUserId,
        komentar: "Disetujui oleh Kepala Desa via Dashboard",
      });

      if (res.success) {
        setSuratList((prev) =>
          prev.map((s) => (s.id === item.id ? { ...s, level: targetLevel } : s))
        );

        // Update Dexie
        try {
          await db.local_data_surat.update(item.id, {
            level: targetLevel,
            update_datetime: new Date().toISOString(),
          });
        } catch {
          // ignore
        }

        showToast("success", `Permohonan surat #${item.id} berhasil disetujui!`);
        if (selectedSurat?.id === item.id) {
          setSelectedSurat(null);
        }
      } else {
        showToast("error", res.error || "Gagal menyetujui surat.");
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Terjadi kesalahan saat memproses persetujuan.";
      showToast("error", errMsg);
    } finally {
      setActionLoadingId(null);
    }
  };

  // Metrics
  const pendingLetters = useMemo(() => {
    // Level 1: Verifikasi Kadus (bisa ditinjau) & Level 2: Proses / Butuh Pengesahan Keuchik
    return suratList.filter((s) => s.level === 2 || s.level === 1);
  }, [suratList]);

  const approvedLetters = useMemo(() => {
    return suratList.filter((s) => s.level >= 4);
  }, [suratList]);

  const filteredSurat = useMemo(() => {
    let list = suratList;
    if (filterTab === "pending") {
      list = pendingLetters;
    } else if (filterTab === "approved") {
      list = approvedLetters;
    }

    if (!searchQuery.trim()) return list;

    const query = searchQuery.toLowerCase();
    return list.filter((s) => {
      const nama = String(s.field?.nama || s.field?.nama_lengkap || "").toLowerCase();
      const nik = String(s.nik || "").toLowerCase();
      const jenis = String(s.master?.title || "").toLowerCase();
      const noSurat = String(s.nosurat || "").toLowerCase();
      const dusun = String(s.dusun_detail?.nama || s.field?.dusun || "").toLowerCase();
      return (
        nama.includes(query) ||
        nik.includes(query) ||
        jenis.includes(query) ||
        noSurat.includes(query) ||
        dusun.includes(query)
      );
    });
  }, [suratList, filterTab, pendingLetters, approvedLetters, searchQuery]);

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
          {toastMessage.type === "info" && <CheckCircle2 size={18} />}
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
                  <Crown size={26} className="text-amber-300" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white/80 uppercase tracking-widest">
                    Kepemimpinan & Eksekutif Desa
                  </p>
                  <h1 className="text-3xl font-extrabold text-white sm:text-4xl tracking-tight">
                    Kepala Desa (Keuchik)
                  </h1>
                </div>
              </div>
              <p className="text-white/90 max-w-2xl text-sm sm:text-base leading-relaxed">
                Monitor seluruh permohonan persuratan warga, pengesahan dokumen dinas, agenda desa, dan transparansi tata kelola Gampong Jeulingke.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => loadAllData(true)}
                disabled={isRefreshing}
                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl font-semibold text-sm backdrop-blur-md border border-white/20 transition-all flex items-center gap-2"
                title="Perbarui Data Real-time"
              >
                <RefreshCw size={16} className={isRefreshing ? "animate-spin" : ""} />
                <span>{isRefreshing ? "Memperbarui..." : "Perbarui"}</span>
              </button>

              <Link
                href="/tandatangan"
                className="bg-amber-400 hover:bg-amber-300 text-teal-950 px-5 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all flex items-center gap-2"
              >
                <FileBadge size={18} />
                <span>Pengesahan TTE</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <section className="px-6 py-8 sm:px-8 sm:py-10 lg:px-12">
        <div className="mx-auto max-w-7xl space-y-10">
          {/* Laporan Utama (Real Database KPIs) */}
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                  Ringkasan Eksekutif Desa
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  Data indikator riil yang terhubung langsung dengan basis data Gampong
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {/* Card 1: Surat Butuh Persetujuan */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#14958c] text-white p-6 shadow-md hover:shadow-lg transition-all">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">
                      Surat Masuk
                    </p>
                    <p className="text-2xl sm:text-3xl font-extrabold mt-2">
                      {loading ? "..." : `${pendingLetters.length} Permohonan`}
                    </p>
                    <p className="text-xs text-white/80 mt-1">
                      {pendingLetters.length > 0 ? "Memerlukan paraf & tanda tangan" : "Semua permohonan telah diproses"}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <FileText size={24} className="text-white" />
                  </div>
                </div>
                {pendingLetters.length > 0 && (
                  <div className="mt-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-400 text-teal-950">
                    <Clock size={12} />
                    <span>Perlu Tindakan Keuchik</span>
                  </div>
                )}
              </div>

              {/* Card 2: Warga & KK Terdata */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#14958c] text-white p-6 shadow-md hover:shadow-lg transition-all">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">
                      Warga Terdata
                    </p>
                    <p className="text-2xl sm:text-3xl font-extrabold mt-2">
                      {loading ? "..." : `${statistik.totalKK.toLocaleString("id-ID")} KK`}
                    </p>
                    <p className="text-xs text-white/80 mt-1">
                      Total {statistik.totalPenduduk.toLocaleString("id-ID")} Jiwa Penduduk
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <Users size={24} className="text-white" />
                  </div>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/20 text-white">
                  <CheckCircle2 size={12} />
                  <span>{statistik.totalWarga.toLocaleString("id-ID")} Warga Tetap</span>
                </div>
              </div>

              {/* Card 3: Agenda & Kegiatan Desa */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#14958c] text-white p-6 shadow-md hover:shadow-lg transition-all">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">
                      Agenda Terjadwal
                    </p>
                    <p className="text-2xl sm:text-3xl font-extrabold mt-2">
                      {loading ? "..." : `${agendaList.length} Kegiatan`}
                    </p>
                    <p className="text-xs text-white/80 mt-1">
                      Musyawarah & kegiatan masyarakat
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <Calendar size={24} className="text-white" />
                  </div>
                </div>
                <div className="mt-4">
                  <Link
                    href="/agenda"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-100 hover:text-white underline underline-offset-2"
                  >
                    <span>Lihat Jadwal Terbuka</span>
                    <ChevronRight size={12} />
                  </Link>
                </div>
              </div>

              {/* Card 4: Transparansi Keuangan */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#14958c] text-white p-6 shadow-md hover:shadow-lg transition-all">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">
                      Transparansi Keuangan
                    </p>
                    <p className="text-2xl sm:text-3xl font-extrabold mt-2">
                      {loading ? "..." : `${totalLaporanKeuangan} Dokumen`}
                    </p>
                    <p className="text-xs text-white/80 mt-1">
                      Laporan APBG & pembukuan desa
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <TrendingUp size={24} className="text-white" />
                  </div>
                </div>
                <div className="mt-4">
                  <Link
                    href="/operator/manajemen/laporan-keuangan"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-100 hover:text-white underline underline-offset-2"
                  >
                    <span>Buka Laporan Keuangan</span>
                    <ChevronRight size={12} />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Section: Daftar Verifikasi & Persetujuan Surat Masuk */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-6 sm:p-8 border-b border-gray-100">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <UserCheck size={22} className="text-[#0f766e]" />
                    <span>Daftar Verifikasi & Persetujuan Surat</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1">
                    Daftar permohonan surat keterangan warga yang perlu disetujui Kepala Desa
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/monitoring/surat-keterangan"
                    className="text-xs font-bold text-[#0f766e] hover:text-[#084d48] px-3.5 py-2 rounded-lg bg-teal-50 border border-teal-100 hover:bg-teal-100 transition-all flex items-center gap-1.5"
                  >
                    <span>Buka Status Lengkap</span>
                    <ExternalLink size={13} />
                  </Link>
                </div>
              </div>

              {/* Filters & Search */}
              <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Tabs */}
                <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl max-w-md">
                  <button
                    onClick={() => setFilterTab("pending")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      filterTab === "pending"
                        ? "bg-white text-[#0f766e] shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Butuh Persetujuan ({pendingLetters.length})
                  </button>
                  <button
                    onClick={() => setFilterTab("approved")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      filterTab === "approved"
                        ? "bg-white text-[#0f766e] shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Sudah Disetujui ({approvedLetters.length})
                  </button>
                  <button
                    onClick={() => setFilterTab("all")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      filterTab === "all"
                        ? "bg-white text-[#0f766e] shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Semua ({suratList.length})
                  </button>
                </div>

                {/* Search Bar with Fixed Padding */}
                <div className="relative flex-1 max-w-md">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    placeholder="Cari nama warga, NIK, jenis surat, nomor surat..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-11 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:border-transparent transition-all"
                  />
                </div>
              </div>
            </div>

            {/* List Body */}
            <div className="p-6 sm:p-8">
              {loading ? (
                <div className="py-16 text-center">
                  <RefreshCw size={32} className="mx-auto text-teal-600 animate-spin mb-3" />
                  <p className="text-sm font-semibold text-gray-600">Memuat data permohonan surat...</p>
                </div>
              ) : filteredSurat.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center bg-gray-50/50">
                  <FileCheck size={44} className="mx-auto mb-3 text-gray-400" />
                  <h4 className="text-base font-bold text-gray-800">
                    {filterTab === "pending"
                      ? "Tidak ada surat yang butuh persetujuan saat ini."
                      : "Tidak ditemukan data permohonan surat."}
                  </h4>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-md mx-auto">
                    {filterTab === "pending"
                      ? "Semua permohonan surat dari warga telah disetujui atau diproses oleh perangkat desa."
                      : "Sesuaikan kata kunci pencarian Anda untuk menemukan data permohonan."}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredSurat.map((req) => {
                    const statusConf = STATUS_CONFIG[req.level] || {
                      label: `Status #${req.level}`,
                      bg: "bg-gray-100",
                      text: "text-gray-700",
                      border: "border-gray-200",
                    };
                    const pemohonNama =
                      req.field?.nama || req.field?.nama_lengkap || `Warga (NIK: ${req.nik})`;
                    const suratJudul = req.master?.title || "Surat Keterangan Desa";
                    const dusunNama = req.dusun_detail?.nama || req.field?.dusun || "Jeulingke";
                    const isPending = req.level === 2 || req.level === 1;

                    return (
                      <div
                        key={req.id}
                        className="group rounded-xl border border-gray-200 hover:border-teal-300 bg-white p-5 sm:p-6 shadow-sm hover:shadow-md transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                      >
                        <div className="space-y-2.5 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[11px] font-bold px-2.5 py-1 rounded-md border ${statusConf.bg} ${statusConf.text} ${statusConf.border}`}
                            >
                              {statusConf.label}
                            </span>
                            {req.nosurat && (
                              <span className="text-[11px] font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                                No: {req.nosurat}
                              </span>
                            )}
                            <span className="text-[11px] text-gray-400">
                              ID: #{req.id}
                            </span>
                          </div>

                          <div>
                            <h4 className="text-base sm:text-lg font-bold text-gray-900 group-hover:text-[#0f766e] transition-colors">
                              {suratJudul}
                            </h4>
                            <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-gray-600 mt-1">
                              <span className="font-semibold text-gray-900">
                                {String(pemohonNama || "-")}
                              </span>
                              <span>•</span>
                              <span>NIK: {req.nik}</span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <MapPin size={12} className="text-gray-400" />
                                {String(dusunNama || "-")}
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <Calendar size={12} className="text-gray-400" />
                                {formatDashboardDate(req.created_at)}
                              </span>
                            </div>
                          </div>

                          {Boolean(req.field?.keperluan) && (
                            <p className="text-xs text-gray-500 line-clamp-1 italic">
                              &quot;{String(req.field?.keperluan)}&quot;
                            </p>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-gray-100">
                          <button
                            onClick={() => setSelectedSurat(req)}
                            className="px-3.5 py-2 rounded-xl text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors flex items-center gap-1.5"
                          >
                            <Eye size={14} />
                            <span>Detail</span>
                          </button>

                          {isPending ? (
                            <button
                              onClick={() => handleApproveSurat(req)}
                              disabled={actionLoadingId === req.id}
                              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#0f766e] hover:bg-[#0c5e58] disabled:opacity-50 transition-all shadow-sm flex items-center gap-1.5"
                            >
                              {actionLoadingId === req.id ? (
                                <>
                                  <RefreshCw size={14} className="animate-spin" />
                                  <span>Menyetujui...</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle size={14} />
                                  <span>Setujui Surat</span>
                                </>
                              )}
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-lg flex items-center gap-1">
                              <ShieldCheck size={14} />
                              <span>Telah Disetujui</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Agenda & Jadwal Musyawarah Real */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-gray-900 flex items-center gap-2">
                    <Calendar size={20} className="text-[#0f766e]" />
                    <span>Jadwal Agenda & Musyawarah Desa</span>
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Kegiatan resmi dan musyawarah gampong mendatang
                  </p>
                </div>
                <Link
                  href="/agenda"
                  className="text-xs font-bold text-[#0f766e] hover:underline flex items-center gap-1"
                >
                  <span>Semua Agenda</span>
                  <ChevronRight size={14} />
                </Link>
              </div>

              {agendaList.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                  <Calendar size={36} className="mx-auto text-gray-300 mb-2" />
                  <p className="text-xs sm:text-sm text-gray-500">
                    Belum ada agenda kegiatan yang dijadwalkan.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {agendaList.slice(0, 4).map((ag, i) => (
                    <div
                      key={ag.uid || i}
                      className="p-4 rounded-xl border border-gray-100 hover:border-teal-200 bg-gray-50/50 hover:bg-white transition-all flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1">
                        {isAgendaPublished(ag) ? (
                          <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-100 inline-flex items-center gap-1">
                            <Globe size={10} />
                            <span>Publik (Beranda)</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 inline-flex items-center gap-1">
                            <Lock size={10} />
                            <span>Internal Perangkat</span>
                          </span>
                        )}
                        <h4 className="text-sm font-bold text-gray-900 mt-1">{ag.title}</h4>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Calendar size={12} />
                            {ag.date}
                          </span>
                          {ag.time && (
                            <span className="flex items-center gap-1">
                              <Clock size={12} />
                              {ag.time}
                            </span>
                          )}
                          {ag.location && (
                            <span className="flex items-center gap-1">
                              <MapPin size={12} />
                              {ag.location}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Status Sistem Desa */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-4">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <ShieldCheck size={20} className="text-[#0f766e]" />
                <span>Integritas Sistem Desa</span>
              </h3>
              <p className="text-xs text-gray-500">
                Kondisi operasional layanan digital Gampong Jeulingke
              </p>

              <div className="space-y-3 pt-2">
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-100 flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-emerald-900">Database & Layanan Aktif</p>
                    <p className="text-[11px] text-emerald-700 mt-0.5">
                      Sinkronisasi data warga & persuratan beroperasi normal.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-100 flex items-start gap-3">
                  <FileBadge size={18} className="text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-teal-900">Modul TTE Siap Pakai</p>
                    <p className="text-[11px] text-teal-700 mt-0.5">
                      Tanda tangan digital kepala desa siap digunakan untuk pengesahan.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-100 flex items-start gap-3">
                  <TrendingUp size={18} className="text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-blue-900">Dukungan Mode Offline</p>
                    <p className="text-[11px] text-blue-700 mt-0.5">
                      Data tersimpan di Dexie IndexedDB jika terjadi gangguan internet.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modal Detail Surat */}
      {selectedSurat && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <span className="text-[11px] font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md">
                  Detail Permohonan #{selectedSurat.id}
                </span>
                <h3 className="text-lg font-bold text-gray-900 mt-1">
                  {selectedSurat.master?.title || "Surat Keterangan"}
                </h3>
              </div>
              <button
                onClick={() => setSelectedSurat(null)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-700 flex items-center justify-center transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div>
                  <p className="text-gray-500 text-xs">Nama Pemohon</p>
                  <p className="font-bold text-gray-900 mt-0.5">
                    {String(selectedSurat.field?.nama || selectedSurat.field?.nama_lengkap || "-")}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs">NIK Pemohon</p>
                  <p className="font-bold text-gray-900 mt-0.5">{selectedSurat.nik}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs">Nomor Surat</p>
                  <p className="font-bold text-gray-900 mt-0.5">
                    {selectedSurat.nosurat || "Belum Diberi Nomor"}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs">Wilayah Dusun</p>
                  <p className="font-bold text-gray-900 mt-0.5">
                    {String(selectedSurat.dusun_detail?.nama || selectedSurat.field?.dusun || "Jeulingke")}
                  </p>
                </div>
              </div>

              {selectedSurat.field && (
                <div>
                  <h4 className="font-bold text-gray-900 mb-2 text-xs uppercase tracking-wider text-gray-500">
                    Rincian Isian Formulir
                  </h4>
                  <div className="space-y-2 bg-gray-50 p-4 rounded-xl border border-gray-100">
                    {Object.entries(selectedSurat.field).map(([key, val]) => {
                      if (key.startsWith("file_") || typeof val === "object") return null;
                      return (
                        <div key={key} className="flex justify-between border-b border-gray-200/50 pb-1.5 last:border-b-0">
                          <span className="text-gray-500 capitalize">{key.replace(/_/g, " ")}:</span>
                          <span className="font-semibold text-gray-800 text-right">{String(val || "-")}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Berkas Lampiran */}
              <div>
                <h4 className="font-bold text-gray-900 mb-2 text-xs uppercase tracking-wider text-gray-500">
                  Berkas & Lampiran
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedSurat.field?.file_ktp ? (
                    <a
                      href={String(selectedSurat.field.file_ktp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 font-bold text-xs flex items-center gap-1.5 hover:bg-teal-100 transition-colors"
                    >
                      <Eye size={13} />
                      <span>Lampiran KTP</span>
                    </a>
                  ) : null}

                  {selectedSurat.field?.file_kk ? (
                    <a
                      href={String(selectedSurat.field.file_kk)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 font-bold text-xs flex items-center gap-1.5 hover:bg-teal-100 transition-colors"
                    >
                      <Eye size={13} />
                      <span>Lampiran KK</span>
                    </a>
                  ) : null}

                  {!selectedSurat.field?.file_ktp && !selectedSurat.field?.file_kk && (
                    <p className="text-xs text-gray-400 italic">Tidak ada berkas digital terlampir.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 flex items-center justify-between gap-3 bg-gray-50 rounded-b-2xl">
              <button
                onClick={() => setSelectedSurat(null)}
                className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold text-xs hover:bg-gray-100"
              >
                Tutup
              </button>

              {(selectedSurat.level === 1 || selectedSurat.level === 2) && (
                <button
                  onClick={() => handleApproveSurat(selectedSurat)}
                  disabled={actionLoadingId === selectedSurat.id}
                  className="px-6 py-2.5 rounded-xl bg-[#0f766e] hover:bg-[#0c5e58] text-white font-bold text-xs shadow-md flex items-center gap-2 transition-all"
                >
                  <CheckCircle size={16} />
                  <span>Setujui Permohonan Ini</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
