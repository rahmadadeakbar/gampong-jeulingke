"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Save, TrendingUp, Users, Home, DollarSign, Briefcase, FileText, MapPin, CheckCircle, AlertCircle } from "lucide-react";

interface DesaStatistik {
  totalPenduduk: number;
  kk: number;
  lakiLaki: number;
  perempuan: number;
  penerimaBlt: number;
  umkm: number;
  usahaAktif: number;
  suratDiproses: number;
  wargaPindah: number;
}

const defaultStats: DesaStatistik = {
  totalPenduduk: 3245,
  kk: 812,
  lakiLaki: 1600,
  perempuan: 1645,
  penerimaBlt: 120,
  umkm: 45,
  usahaAktif: 35,
  suratDiproses: 67,
  wargaPindah: 12,
};

export default function StatistikDesaPage() {
  const [stats, setStats] = useState<DesaStatistik>(defaultStats);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("gampong_statistik");
    if (saved) {
      try {
        setStats(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load statistics from local storage", e);
      }
    } else {
      localStorage.setItem("gampong_statistik", JSON.stringify(defaultStats));
    }
  }, []);

  const handleChange = (field: keyof DesaStatistik, value: string) => {
    const numericValue = value === "" ? 0 : parseInt(value, 10);
    setStats((prev) => ({
      ...prev,
      [field]: isNaN(numericValue) ? 0 : numericValue,
    }));
    setSaveSuccess(false);
    setValidationError("");
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    // Validate Laki-laki + Perempuan should equal Total Penduduk
    if (stats.lakiLaki + stats.perempuan !== stats.totalPenduduk) {
      setValidationError("Peringatan: Jumlah Laki-laki + Perempuan tidak sama dengan Total Penduduk. Silakan periksa kembali data Anda.");
    }

    localStorage.setItem("gampong_statistik", JSON.stringify(stats));
    window.dispatchEvent(new Event("storage"));
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 4000);
  };

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0f766e] to-[#084d48] px-6 py-8 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl">
          
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center shadow-inner">
              <TrendingUp size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Statistik Desa</h1>
              <p className="text-white/80 text-sm mt-1">
                Kelola dan perbarui data statistik demografi desa secara dinamis untuk beranda publik
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <section className="px-6 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-4xl">
          <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            
            {/* Form Header */}
            <div className="px-6 py-5 border-b border-gray-150 bg-gray-50 flex items-center justify-between">
              <h2 className="font-bold text-gray-800">Form Entry Data Statistik</h2>
              <span className="text-xs text-gray-500 font-medium">Terakhir disinkronkan ke localStorage</span>
            </div>

            {/* Form Content */}
            <div className="p-6 sm:p-8 space-y-6">
              {saveSuccess && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-sm text-emerald-800 font-semibold transition-all">
                  <CheckCircle className="text-emerald-600 flex-shrink-0" size={18} />
                  <span>Statistik desa berhasil disimpan dan diperbarui di beranda!</span>
                </div>
              )}

              {validationError && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-sm text-amber-800 font-semibold transition-all">
                  <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
                  <span>{validationError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                
                {/* Jumlah Penduduk */}
                <div className="p-4 rounded-xl border border-gray-200 bg-white hover:border-[#0f766e]/30 transition-all">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
                    <Users size={16} className="text-[#0f766e]" />
                    Jumlah Penduduk
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stats.totalPenduduk || ""}
                    onChange={(e) => handleChange("totalPenduduk", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] text-sm font-semibold"
                    placeholder="Masukkan jumlah penduduk"
                    required
                  />
                </div>

                {/* Jumlah KK */}
                <div className="p-4 rounded-xl border border-gray-200 bg-white hover:border-[#0f766e]/30 transition-all">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
                    <Home size={16} className="text-[#0f766e]" />
                    Jumlah KK
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stats.kk || ""}
                    onChange={(e) => handleChange("kk", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] text-sm font-semibold"
                    placeholder="Masukkan jumlah KK"
                    required
                  />
                </div>

                {/* Jumlah Laki-laki */}
                <div className="p-4 rounded-xl border border-gray-200 bg-white hover:border-[#0f766e]/30 transition-all">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
                    <Users size={16} className="text-blue-600" />
                    Jumlah Laki-laki
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stats.lakiLaki || ""}
                    onChange={(e) => handleChange("lakiLaki", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] text-sm font-semibold"
                    placeholder="Masukkan jumlah laki-laki"
                    required
                  />
                </div>

                {/* Jumlah Perempuan */}
                <div className="p-4 rounded-xl border border-gray-200 bg-white hover:border-[#0f766e]/30 transition-all">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
                    <Users size={16} className="text-pink-600" />
                    Jumlah Perempuan
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stats.perempuan || ""}
                    onChange={(e) => handleChange("perempuan", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] text-sm font-semibold"
                    placeholder="Masukkan jumlah perempuan"
                    required
                  />
                </div>

                {/* Jumlah Penerima BLT */}
                <div className="p-4 rounded-xl border border-gray-200 bg-white hover:border-[#0f766e]/30 transition-all">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
                    <DollarSign size={16} className="text-emerald-600" />
                    Penerima BLT
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stats.penerimaBlt || ""}
                    onChange={(e) => handleChange("penerimaBlt", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] text-sm font-semibold"
                    placeholder="Masukkan jumlah penerima BLT"
                    required
                  />
                </div>

                {/* Jumlah UMKM */}
                <div className="p-4 rounded-xl border border-gray-200 bg-white hover:border-[#0f766e]/30 transition-all">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
                    <Briefcase size={16} className="text-amber-600" />
                    Jumlah UMKM
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stats.umkm || ""}
                    onChange={(e) => handleChange("umkm", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] text-sm font-semibold"
                    placeholder="Masukkan jumlah UMKM"
                    required
                  />
                </div>

                {/* Jumlah Usaha Aktif */}
                <div className="p-4 rounded-xl border border-gray-200 bg-white hover:border-[#0f766e]/30 transition-all">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
                    <TrendingUp size={16} className="text-indigo-600" />
                    Usaha Aktif
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stats.usahaAktif || ""}
                    onChange={(e) => handleChange("usahaAktif", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] text-sm font-semibold"
                    placeholder="Masukkan jumlah usaha aktif"
                    required
                  />
                </div>

                {/* Jumlah Surat Diproses */}
                <div className="p-4 rounded-xl border border-gray-200 bg-white hover:border-[#0f766e]/30 transition-all">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
                    <FileText size={16} className="text-teal-600" />
                    Surat Diproses
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stats.suratDiproses || ""}
                    onChange={(e) => handleChange("suratDiproses", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] text-sm font-semibold"
                    placeholder="Masukkan jumlah surat diproses"
                    required
                  />
                </div>

                {/* Jumlah Warga Pindah */}
                <div className="p-4 rounded-xl border border-gray-200 bg-white hover:border-[#0f766e]/30 transition-all sm:col-span-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
                    <MapPin size={16} className="text-red-600" />
                    Jumlah Warga Non-Warga / Pindah
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stats.wargaPindah || ""}
                    onChange={(e) => handleChange("wargaPindah", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e] text-sm font-semibold"
                    placeholder="Masukkan jumlah warga pindah / non-warga"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Form Footer */}
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 bg-[#0f766e] hover:bg-[#084d48] text-white px-5 py-2.5 rounded-lg font-semibold transition-all shadow-md active:scale-95"
              >
                <Save size={18} />
                Simpan & Perbarui Beranda
              </button>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}
