"use client";

import { useState, useEffect } from "react";
import { DollarSign, TrendingUp, TrendingDown, Receipt, LogOut, BarChart3, Wallet, CreditCard, Save, CheckCircle, FileUp, Edit } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeuanganData, defaultKeuanganData } from "@/data/mock/keuangan";

export default function KaurKeuanganPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"dashboard" | "edit">("dashboard");
  const [keuangan, setKeuangan] = useState<KeuanganData>(defaultKeuanganData);
  const [formData, setFormData] = useState<KeuanganData>(defaultKeuanganData);
  const [showToast, setShowToast] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("gampong_keuangan");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setKeuangan(parsed);
        setFormData(parsed);
      } catch (e) {
        console.error("Failed to parse keuangan data:", e);
        setKeuangan(defaultKeuanganData);
        setFormData(defaultKeuanganData);
      }
    } else {
      setKeuangan(defaultKeuanganData);
      setFormData(defaultKeuanganData);
    }
  }, []);

  // Recalculate values dynamically
  const totalPemasukan = 
    Number(keuangan.pemasukan.danaDesa) + 
    Number(keuangan.pemasukan.alokasiDanaGampong) + 
    Number(keuangan.pemasukan.bagiHasilPajak) + 
    Number(keuangan.pemasukan.pendapatanAsliGampong);

  const totalPengeluaran = 
    Number(keuangan.pengeluaran.pemerintahan) + 
    Number(keuangan.pengeluaran.pembangunan) + 
    Number(keuangan.pengeluaran.pembinaanKemasyarakatan) + 
    Number(keuangan.pengeluaran.pemberdayaanMasyarakat) + 
    Number(keuangan.pengeluaran.penanggulanganBencana);

  const saldo = totalPemasukan - totalPengeluaran;

  const financialStats = [
    { label: "Total Pemasukan", value: `Rp. ${totalPemasukan.toLocaleString("id-ID")}`, icon: TrendingUp, color: "from-[#0f766e] to-[#1a8e88]" },
    { label: "Total Pengeluaran", value: `Rp. ${totalPengeluaran.toLocaleString("id-ID")}`, icon: TrendingDown, color: "from-[#0f766e] to-[#1a8e88]" },
    { label: "Saldo Tersisa", value: `Rp. ${saldo.toLocaleString("id-ID")}`, icon: Wallet, color: "from-[#0f766e] to-[#1a8e88]" },
    { label: "Anggaran APBG", value: `Rp. ${Number(keuangan.apbgTotal).toLocaleString("id-ID")}`, icon: DollarSign, color: "from-[#0f766e] to-[#1a8e88]" },
  ];

  const budgetProgress = [
    { category: "Pemerintahan", allocated: Number(keuangan.apbgTotal) * 0.35, spent: Number(keuangan.pengeluaran.pemerintahan) },
    { category: "Pembangunan Fisik", allocated: Number(keuangan.apbgTotal) * 0.30, spent: Number(keuangan.pengeluaran.pembangunan) },
    { category: "Pembinaan Kemasyarakatan", allocated: Number(keuangan.apbgTotal) * 0.15, spent: Number(keuangan.pengeluaran.pembinaanKemasyarakatan) },
    { category: "Pemberdayaan Masyarakat", allocated: Number(keuangan.apbgTotal) * 0.15, spent: Number(keuangan.pengeluaran.pemberdayaanMasyarakat) },
    { category: "Penanggulangan Bencana", allocated: Number(keuangan.apbgTotal) * 0.05, spent: Number(keuangan.pengeluaran.penanggulanganBencana) },
  ];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setKeuangan(formData);
    localStorage.setItem("gampong_keuangan", JSON.stringify(formData));
    
    // Trigger storage event for reactivity
    window.dispatchEvent(new Event("storage"));

    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
      setActiveTab("dashboard");
    }, 1500);
  };

  const handlePemasukanChange = (key: keyof KeuanganData["pemasukan"], val: string) => {
    const numVal = parseInt(val.replace(/\D/g, "")) || 0;
    setFormData({
      ...formData,
      pemasukan: {
        ...formData.pemasukan,
        [key]: numVal
      }
    });
  };

  const handlePengeluaranChange = (key: keyof KeuanganData["pengeluaran"], val: string) => {
    const numVal = parseInt(val.replace(/\D/g, "")) || 0;
    setFormData({
      ...formData,
      pengeluaran: {
        ...formData.pengeluaran,
        [key]: numVal
      }
    });
  };

  return (
    <main className="w-full bg-gray-50 min-h-screen pb-20">
      {/* Page Title */}
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
              <DollarSign size={24} className="text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white/80 uppercase tracking-[0.15em]">Keuangan Desa</p>
              <h1 className="text-3xl font-bold text-white sm:text-4xl">Kaur Keuangan</h1>
            </div>
          </div>
          <p className="text-white/90 max-w-2xl">Kelola anggaran, pendapatan, dan pengeluaran secara transparan.</p>
        </div>
      </div>




      <nav className="border-b border-gray-200 bg-white px-6 py-4 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                activeTab === "dashboard"
                  ? "bg-[#0f766e] text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Dashboard Ringkasan
            </button>
            <button
              onClick={() => setActiveTab("edit")}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all flex items-center gap-2 ${
                activeTab === "edit"
                  ? "bg-[#0f766e] text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Edit size={16} />
              Input Data Keuangan
            </button>
          </div>
          
          <Link href="/" className="text-xs font-bold text-[#0f766e] hover:underline">
            Lihat Halaman Utama Warga
          </Link>
        </div>
      </nav>

      {/* Success Toast */}
      {showToast && (
        <div className="fixed top-5 right-5 bg-emerald-600 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 z-50 animate-bounce">
          <CheckCircle size={24} />
          <span className="font-semibold">Data Keuangan Berhasil Disimpan!</span>
        </div>
      )}

      {/* Main Content */}
      <section className="px-6 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          
          {activeTab === "dashboard" ? (
            <>
              {/* Financial Overview */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Ringkasan Keuangan Real-Time</h2>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {financialStats.map((stat, idx) => {
                    const Icon = stat.icon;
                    return (
                      <div key={idx} className={`rounded-xl bg-gradient-to-br ${stat.color} text-white p-6 shadow-lg`}>
                        <div className="flex items-start justify-between mb-4">
                          <Icon size={28} className="opacity-80" />
                        </div>
                        <p className="text-white/80 text-sm font-medium">{stat.label}</p>
                        <p className="text-xl font-bold mt-2 truncate">{stat.value}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Progress & Visual Details */}
              <div className="grid gap-8 lg:grid-cols-3">
                {/* Budget Allocations */}
                <div className="lg:col-span-2">
                  <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
                    <h3 className="text-2xl font-bold text-gray-900 mb-6">Realisasi Anggaran Per Bidang</h3>
                    <div className="space-y-6">
                      {budgetProgress.map((item, idx) => {
                        const percent = Math.min(100, Math.round((item.spent / item.allocated) * 100)) || 0;
                        return (
                          <div key={idx} className="p-4 rounded-xl border border-gray-100 hover:bg-gray-50/50 transition-all">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <p className="font-bold text-gray-900 text-sm">{item.category}</p>
                                <p className="text-xs text-gray-500 mt-0.5">Alokasi Plafon: Rp. {Math.round(item.allocated).toLocaleString("id-ID")}</p>
                              </div>
                              <span className={`text-sm font-bold ${percent > 90 ? "text-amber-600" : "text-[#0f766e]"}`}>{percent}%</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-2">
                              <div 
                                className={`h-2 rounded-full bg-gradient-to-r ${percent > 90 ? "from-amber-500 to-amber-600" : "from-[#0f766e] to-[#14b8a6]"}`} 
                                style={{ width: `${percent}%` }} 
                              />
                            </div>
                            <div className="flex justify-between items-center mt-2">
                              <p className="text-xs text-gray-600 font-medium">Realisasi Belanja: Rp. {item.spent.toLocaleString("id-ID")}</p>
                              {item.spent > item.allocated && (
                                <span className="text-[10px] font-bold text-red-600 uppercase tracking-wider">Over-budget!</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Sources & Documents */}
                <div className="space-y-8">
                  {/* Revenue Sources Breakdown */}
                  <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Detail Pemasukan</h3>
                    <div className="space-y-4">
                      <div className="flex justify-between text-xs py-1 border-b border-gray-100">
                        <span className="text-gray-600 font-medium">Dana Desa</span>
                        <span className="font-bold text-gray-900">Rp {keuangan.pemasukan.danaDesa.toLocaleString("id-ID")}</span>
                      </div>
                      <div className="flex justify-between text-xs py-1 border-b border-gray-100">
                        <span className="text-gray-600 font-medium">Alokasi Dana Gampong</span>
                        <span className="font-bold text-gray-900">Rp {keuangan.pemasukan.alokasiDanaGampong.toLocaleString("id-ID")}</span>
                      </div>
                      <div className="flex justify-between text-xs py-1 border-b border-gray-100">
                        <span className="text-gray-600 font-medium">Bagi Hasil Pajak</span>
                        <span className="font-bold text-gray-900">Rp {keuangan.pemasukan.bagiHasilPajak.toLocaleString("id-ID")}</span>
                      </div>
                      <div className="flex justify-between text-xs py-1">
                        <span className="text-gray-600 font-medium">Pendapatan Asli Gampong</span>
                        <span className="font-bold text-gray-900">Rp {keuangan.pemasukan.pendapatanAsliGampong.toLocaleString("id-ID")}</span>
                      </div>
                    </div>
                  </div>

                  {/* Active Report Document */}
                  <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 mb-3">Laporan PDF Aktif</h3>
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg flex items-center gap-3">
                      <div className="p-2 bg-[#0f766e]/10 text-[#0f766e] rounded">
                        <Receipt size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-gray-800 truncate">{keuangan.berkasLaporanName}</p>
                        <p className="text-[10px] text-gray-500">Siap unduh di homepage</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* EDITOR FORM */
            <form onSubmit={handleSave} className="bg-white rounded-2xl border border-gray-200 p-8 shadow-md">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Edit className="text-[#0f766e]" size={24} />
                Edit Data Keuangan Gampong
              </h2>

              <div className="grid gap-8 md:grid-cols-2">
                {/* Left Column - APBG & Pemasukan */}
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-bold text-[#0f766e] border-b border-gray-200 pb-2 mb-4">1. Anggaran Utama (APBG)</h3>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-600 block">Total Pagu APBG (Rp)</label>
                      <input 
                        type="text" 
                        value={formData.apbgTotal.toLocaleString("id-ID")}
                        onChange={e => setFormData({ ...formData, apbgTotal: parseInt(e.target.value.replace(/\D/g, "")) || 0 })}
                        className="w-full text-sm rounded border border-gray-300 p-3 focus:ring-2 focus:ring-[#0f766e] outline-none" 
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-[#0f766e] border-b border-gray-200 pb-2 mb-4">2. Sumber Pemasukan</h3>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-600 block">Dana Desa (Rp)</label>
                        <input 
                          type="text" 
                          value={formData.pemasukan.danaDesa.toLocaleString("id-ID")}
                          onChange={e => handlePemasukanChange("danaDesa", e.target.value)}
                          className="w-full text-sm rounded border border-gray-300 p-3 focus:ring-2 focus:ring-[#0f766e] outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-600 block">Alokasi Dana Gampong (Rp)</label>
                        <input 
                          type="text" 
                          value={formData.pemasukan.alokasiDanaGampong.toLocaleString("id-ID")}
                          onChange={e => handlePemasukanChange("alokasiDanaGampong", e.target.value)}
                          className="w-full text-sm rounded border border-gray-300 p-3 focus:ring-2 focus:ring-[#0f766e] outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-600 block">Bagi Hasil Pajak (Rp)</label>
                        <input 
                          type="text" 
                          value={formData.pemasukan.bagiHasilPajak.toLocaleString("id-ID")}
                          onChange={e => handlePemasukanChange("bagiHasilPajak", e.target.value)}
                          className="w-full text-sm rounded border border-gray-300 p-3 focus:ring-2 focus:ring-[#0f766e] outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-600 block">Pendapatan Asli Gampong (Rp)</label>
                        <input 
                          type="text" 
                          value={formData.pemasukan.pendapatanAsliGampong.toLocaleString("id-ID")}
                          onChange={e => handlePemasukanChange("pendapatanAsliGampong", e.target.value)}
                          className="w-full text-sm rounded border border-gray-300 p-3 focus:ring-2 focus:ring-[#0f766e] outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column - Pengeluaran & Berkas */}
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-bold text-amber-600 border-b border-gray-200 pb-2 mb-4">3. Belanja / Pengeluaran</h3>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-600 block">Penyelenggaraan Pemerintahan (Rp)</label>
                        <input 
                          type="text" 
                          value={formData.pengeluaran.pemerintahan.toLocaleString("id-ID")}
                          onChange={e => handlePengeluaranChange("pemerintahan", e.target.value)}
                          className="w-full text-sm rounded border border-gray-300 p-3 focus:ring-2 focus:ring-amber-500 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-600 block">Pembangunan Fisik & Infrastruktur (Rp)</label>
                        <input 
                          type="text" 
                          value={formData.pengeluaran.pembangunan.toLocaleString("id-ID")}
                          onChange={e => handlePengeluaranChange("pembangunan", e.target.value)}
                          className="w-full text-sm rounded border border-gray-300 p-3 focus:ring-2 focus:ring-amber-500 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-600 block">Pembinaan Kemasyarakatan (Rp)</label>
                        <input 
                          type="text" 
                          value={formData.pengeluaran.pembinaanKemasyarakatan.toLocaleString("id-ID")}
                          onChange={e => handlePengeluaranChange("pembinaanKemasyarakatan", e.target.value)}
                          className="w-full text-sm rounded border border-gray-300 p-3 focus:ring-2 focus:ring-amber-500 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-600 block">Pemberdayaan Masyarakat (Rp)</label>
                        <input 
                          type="text" 
                          value={formData.pengeluaran.pemberdayaanMasyarakat.toLocaleString("id-ID")}
                          onChange={e => handlePengeluaranChange("pemberdayaanMasyarakat", e.target.value)}
                          className="w-full text-sm rounded border border-gray-300 p-3 focus:ring-2 focus:ring-amber-500 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-600 block">Penanggulangan Bencana / Darurat (Rp)</label>
                        <input 
                          type="text" 
                          value={formData.pengeluaran.penanggulanganBencana.toLocaleString("id-ID")}
                          onChange={e => handlePengeluaranChange("penanggulanganBencana", e.target.value)}
                          className="w-full text-sm rounded border border-gray-300 p-3 focus:ring-2 focus:ring-amber-500 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-gray-800 border-b border-gray-200 pb-2 mb-4">4. Berkas Laporan Publik</h3>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-600 block">Nama File Laporan Laba/Rugi (PDF)</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          value={formData.berkasLaporanName}
                          onChange={e => setFormData({ ...formData, berkasLaporanName: e.target.value })}
                          className="w-full text-sm rounded border border-gray-300 p-3 pl-10 focus:ring-2 focus:ring-[#0f766e] outline-none" 
                          required
                        />
                        <FileUp size={18} className="absolute left-3 top-3.5 text-gray-400" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-8 mt-8 border-t border-gray-200">
                <button
                  type="submit"
                  className="px-6 py-3 bg-[#0f766e] hover:bg-[#084d48] text-white font-bold rounded-lg text-sm transition-all shadow-md flex items-center gap-2"
                >
                  <Save size={18} />
                  Simpan Transparansi Keuangan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormData(keuangan);
                    setActiveTab("dashboard");
                  }}
                  className="px-6 py-3 bg-gray-200 text-gray-700 font-bold rounded-lg text-sm hover:bg-gray-300 transition-all"
                >
                  Batal
                </button>
              </div>
            </form>
          )}

        </div>
      </section>
    </main>
  );
}
