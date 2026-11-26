'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Download, Users, Briefcase, FileText, MapPin, TrendingUp, Search, ChevronRight, Menu, X, ArrowRight, DollarSign, Activity, Globe, Phone, Mail, TrendingDown, LayoutDashboard, Home, Image as ImageIcon, Star } from 'lucide-react';

import { desaInfo, heroContent } from '@/data/mock/beranda';
import { KeuanganData, defaultKeuanganData } from '@/data/mock/keuangan';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import SliderGambar from '@/components/home/SliderGambar';
import BannerSlider from '@/components/home/BannerSlider';
import StatistikDesa from '@/components/home/StatistikDesa';
import RealisasiKeuanganDesa from '@/components/home/RealisasiKeuanganDesa';
import AgendaBeranda from '@/components/home/AgendaBeranda';
import AsetFasilitas from '@/components/home/AsetFasilitas';
import { getHighQualityAssetsAction } from '@/actions/aset.action';
import { qualityDb } from '@/lib/qualityDb';
import { pejabatDb } from '@/lib/pejabatDb';
import { systemDb } from '@/lib/systemDb';
import { layananDb } from '@/lib/layananDb';
import { beritaDb } from '@/lib/beritaDb';
import { getSystemConfigAction } from '@/actions/system.action';
import StrukturPejabat from '@/components/home/StrukturPejabat';
import { stripHtml, formatDateIndonesian } from '@/lib/formatters';

export default function HomePage() {
  const [keuangan, setKeuangan] = useState<KeuanganData>(defaultKeuanganData);
  const [systemData, setSystemData] = useState<Record<string, any>>({});
  const [layananData, setLayananData] = useState<any[]>([]);
  const [beritaData, setBeritaData] = useState<any[]>([]);
  const [assetsData, setAssetsData] = useState<any[]>([]);
  const [pejabatData, setPejabatData] = useState<any[]>([]);

  useEffect(() => {
    // Helper: Timeout Race 4 detik (perlakukan sebagai offline jika server lambat > 4s)
    const timeoutPromise = <T,>(promise: Promise<T>, ms: number = 4000): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT_4S')), ms))
      ]);

    // 1. Load data dari indexdb local_data_system melalui dexie.js lalu gunakan data tersebut untuk baris 32
    if (systemDb) {
      systemDb.local_data_system
        .get('system_config')
        .then((cached) => {
          if (cached && cached.data) {
            setSystemData(cached.data);
          }
        })
        .catch((err) => {
          console.warn('[HomePage] Gagal memuat cache system dari Dexie:', err);
        });
    }

    // 2. Load data dari server (getSystemConfigAction) secara async -> simpan ke indexdb local_data_system -> timpa kembali data
    timeoutPromise(getSystemConfigAction(), 4000)
      .then(async (res) => {
        if (res.success && res.data) {
          if (systemDb) {
            try {
              await systemDb.local_data_system.put({
                id: 'system_config',
                data: res.data,
                updated_at: new Date().toISOString(),
              });
            } catch (err) {
              console.warn('[HomePage] Gagal menyimpan cache system ke Dexie:', err);
            }
          }
          setSystemData(res.data);
        }
      })
      .catch((err) => {
        console.warn('[HomePage] Timeout/Gagal fetch system info (tetap menggunakan cache Dexie):', err);
      });

    // 1. Load data dari indexdb local_data_layanan melalui dexie.js lalu gunakan data tersebut untuk baris 69
    if (layananDb) {
      layananDb.local_data_layanan
        .toArray()
        .then((cached) => {
          if (cached && cached.length > 0) {
            setLayananData(cached.slice(0, 3));
          }
        })
        .catch((err) => {
          console.warn('[HomePage] Gagal memuat cache layanan dari Dexie:', err);
        });
    }

    // 2. Load data dari server (getAllLayananAction) secara async -> simpan ke indexdb local_data_layanan -> timpa kembali data
    import('@/actions/layanan.action').then(({ getAllLayananAction }) => {
      timeoutPromise(getAllLayananAction(), 4000)
        .then(async (res) => {
          if (res.success && res.data) {
            if (layananDb && res.data.length > 0) {
              const db = layananDb;
              try {
                await db.transaction('rw', db.local_data_layanan, async () => {
                  await db.local_data_layanan.clear();
                  await db.local_data_layanan.bulkAdd(res.data);
                });
              } catch (err) {
                console.warn('[HomePage] Gagal menyimpan cache layanan ke Dexie:', err);
              }
            }
            setLayananData(res.data.slice(0, 3));
          }
        })
        .catch((err) => {
          console.warn('[HomePage] Timeout/Gagal fetch layanan (tetap menggunakan cache Dexie):', err);
        });
    });

    // 1. Load data dari indexdb local_data_berita melalui dexie.js lalu gunakan data tersebut untuk baris 108
    if (beritaDb) {
      beritaDb.local_data_berita
        .toArray()
        .then((cached) => {
          if (cached && cached.length > 0) {
            setBeritaData(cached.slice(0, 3));
          }
        })
        .catch((err) => {
          console.warn('[HomePage] Gagal memuat cache berita dari Dexie:', err);
        });
    }

    // 2. Load data dari server (getAllBeritaAction) secara async -> simpan ke indexdb local_data_berita -> timpa kembali data
    import('@/actions/berita.action').then(({ getAllBeritaAction }) => {
      timeoutPromise(getAllBeritaAction(), 4000)
        .then(async (res) => {
          if (res.success && res.data) {
            if (beritaDb && res.data.length > 0) {
              const db = beritaDb;
              try {
                await db.transaction('rw', db.local_data_berita, async () => {
                  await db.local_data_berita.clear();
                  await db.local_data_berita.bulkAdd(res.data);
                });
              } catch (err) {
                console.warn('[HomePage] Gagal menyimpan cache berita ke Dexie:', err);
              }
            }
            setBeritaData(res.data.slice(0, 3));
          }
        })
        .catch((err) => {
          console.warn('[HomePage] Timeout/Gagal fetch berita (tetap menggunakan cache Dexie):', err);
        });
    });

    // 1. Load data dari indexdb local_stat_quality melalui dexie.js lalu gunakan data tersebut untuk baris 51
    if (qualityDb) {
      qualityDb.local_stat_quality
        .toArray()
        .then((cached) => {
          if (cached && cached.length > 0) {
            setAssetsData(cached);
          }
        })
        .catch((err) => {
          console.warn('[HomePage] Gagal memuat cache assets quality dari Dexie:', err);
        });
    }

    // 2. Load data dari server (getHighQualityAssetsAction) secara async -> simpan ke indexdb local_stat_quality -> timpa kembali data
    timeoutPromise(getHighQualityAssetsAction(), 4000)
      .then(async (res) => {
        if (res.success && res.data) {
          if (qualityDb && res.data.length > 0) {
            const db = qualityDb;
            try {
              await db.transaction('rw', db.local_stat_quality, async () => {
                await db.local_stat_quality.clear();
                await db.local_stat_quality.bulkAdd(res.data);
              });
            } catch (err) {
              console.warn('[HomePage] Gagal menyimpan cache assets quality ke Dexie:', err);
            }
          }
          setAssetsData(res.data);
        }
      })
      .catch((err) => {
        console.warn('[HomePage] Timeout/Gagal fetch assets (tetap menggunakan cache Dexie):', err);
      });

    // 1. Load data dari indexdb local_data_pejabat melalui dexie.js lalu gunakan data tersebut untuk baris 88
    if (pejabatDb) {
      pejabatDb.local_data_pejabat
        .toArray()
        .then((cached) => {
          if (cached && cached.length > 0) {
            setPejabatData(cached);
          }
        })
        .catch((err) => {
          console.warn('[HomePage] Gagal memuat cache pejabat dari Dexie:', err);
        });
    }

    // 2. Load data dari server (getAllPejabatAction) secara async -> simpan ke indexdb local_data_pejabat -> timpa kembali data
    import('@/actions/pejabat.action').then(({ getAllPejabatAction }) => {
      timeoutPromise(getAllPejabatAction(), 4000)
        .then(async (res) => {
          if (res.success && res.data) {
            if (pejabatDb && res.data.length > 0) {
              const db = pejabatDb;
              try {
                await db.transaction('rw', db.local_data_pejabat, async () => {
                  await db.local_data_pejabat.clear();
                  await db.local_data_pejabat.bulkAdd(res.data);
                });
              } catch (err) {
                console.warn('[HomePage] Gagal menyimpan cache pejabat ke Dexie:', err);
              }
            }
            setPejabatData(res.data);
          }
        })
        .catch((err) => {
          console.warn('[HomePage] Timeout/Gagal fetch pejabat (tetap menggunakan cache Dexie):', err);
        });
    });

    const loadData = () => {
      const savedKeuangan = localStorage.getItem('gampong_keuangan');
      if (savedKeuangan) {
        try {
          setKeuangan(JSON.parse(savedKeuangan));
        } catch (e) {
          console.error('Failed to parse keuangan:', e);
        }
      }
    };

    loadData();

    // Listen to storage changes to keep it synchronized in real-time
    window.addEventListener('storage', loadData);
    return () => window.removeEventListener('storage', loadData);
  }, []);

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

  const handleDownloadLaporan = () => {
    const content = `LAPORAN PERTANGGUNGJAWABAN KEUANGAN DESA\n` +
      `GAMPONG JEULINGKE - TAHUN ANGGARAN ${keuangan.tahun}\n` +
      `==================================================\n\n` +
      `TOTAL PAGU APBG: Rp ${Number(keuangan.apbgTotal).toLocaleString("id-ID")}\n` +
      `TOTAL REALISASI PEMASUKAN: Rp ${totalPemasukan.toLocaleString("id-ID")}\n` +
      `TOTAL REALISASI BELANJA: Rp ${totalPengeluaran.toLocaleString("id-ID")}\n` +
      `SALDO DESA: Rp ${(totalPemasukan - totalPengeluaran).toLocaleString("id-ID")}\n\n` +
      `SUMBER PENDAPATAN:\n` +
      `- Dana Desa: Rp ${keuangan.pemasukan.danaDesa.toLocaleString("id-ID")}\n` +
      `- Alokasi Dana Gampong: Rp ${keuangan.pemasukan.alokasiDanaGampong.toLocaleString("id-ID")}\n` +
      `- Bagi Hasil Pajak: Rp ${keuangan.pemasukan.bagiHasilPajak.toLocaleString("id-ID")}\n` +
      `- Pendapatan Asli Gampong: Rp ${keuangan.pemasukan.pendapatanAsliGampong.toLocaleString("id-ID")}\n\n` +
      `REALISASI BELANJA BIDANG:\n` +
      `- Penyelenggaraan Pemerintahan: Rp ${keuangan.pengeluaran.pemerintahan.toLocaleString("id-ID")}\n` +
      `- Pelaksanaan Pembangunan Fisik: Rp ${keuangan.pengeluaran.pembangunan.toLocaleString("id-ID")}\n` +
      `- Pembinaan Kemasyarakatan: Rp ${keuangan.pengeluaran.pembinaanKemasyarakatan.toLocaleString("id-ID")}\n` +
      `- Pemberdayaan Masyarakat: Rp ${keuangan.pengeluaran.pemberdayaanMasyarakat.toLocaleString("id-ID")}\n` +
      `- Penanggulangan Bencana/Darurat: Rp ${keuangan.pengeluaran.penanggulanganBencana.toLocaleString("id-ID")}\n\n` +
      `Dokumen ini diterbitkan secara sah oleh Portal Gampong Digital Jeulingke.`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = keuangan.berkasLaporanName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <main className="w-full bg-white text-foreground">
      <PublicHeader />

      {/* Banner Slider - Slide gambar khusus di atas ucapan selamat datang */}
      <BannerSlider initialPejabat={pejabatData} />

      {/* Hero Section */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-12 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1), transparent), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.05), transparent)' }} />
        <div className="relative mx-auto max-w-7xl">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            {/* Left: Text Content */}
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-2">
                  <Home size={16} className="text-white" />
                  <span className="text-sm font-semibold text-white">Selamat Datang</span>
                </div>
                <h2 className="text-5xl font-bold leading-tight text-white sm:text-6xl lg:text-7xl">
                  {desaInfo.fullName}
                </h2>
                <p className="text-xl text-white/90">{heroContent.subtitle}</p>
              </div>
              <p className="max-w-xl text-lg leading-relaxed text-white/85">
                {heroContent.description}
              </p>
              <div className="flex flex-wrap gap-4 pt-4">
                <Link href="/login?redirect=/layanan/surat-keterangan" className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 font-bold text-[#0f766e] transition-all hover:bg-gray-100 hover:shadow-xl transform hover:-translate-y-1">
                  <FileText size={20} />
                  Ajukan Surat Keterangan
                </Link>
                <Link href="/layanan" className="inline-flex items-center gap-2 rounded-lg bg-[#f59d31] px-6 py-3 font-semibold text-white transition-all hover:bg-[#f5a844] hover:shadow-lg">
                  Jelajahi Layanan
                  <ChevronRight size={18} />
                </Link>
              </div>
            </div>

            {/* Right: Hero Slider */}
            <div className="w-full relative z-10 hidden lg:block">
              <div className="absolute -inset-4 bg-white/10 rounded-3xl blur-2xl -z-10"></div>
              <SliderGambar />
            </div>
            {/* Mobile/Tablet Slider view */}
            <div className="w-full relative z-10 block lg:hidden">
              <SliderGambar />
            </div>
          </div>
        </div>
      </section>

      {/* Statistik Preview */}
      <StatistikDesa />
      <AsetFasilitas />

      {/* Aset Desa Unggulan */}
      {assetsData.length > 0 && (
        <section className="w-full bg-white px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
          <div className="mx-auto max-w-6xl">
            <div className="mb-12">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#0f766e]/10 px-4 py-2 mb-4">
                <Star size={16} className="text-[#0f766e]" />
                <span className="text-sm font-semibold text-[#0f766e] uppercase">Fasilitas & Infrastruktur</span>
              </div>
              <h2 className="text-4xl font-bold text-gray-900 sm:text-5xl">Aset Desa Unggulan</h2>
              <p className="text-gray-600 mt-2 max-w-xl">Infrastruktur dan fasilitas dengan kualitas terbaik yang dikelola oleh Gampong.</p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {assetsData.map((asset) => (
                <div key={asset.id} className="group overflow-hidden rounded-xl border border-gray-200 bg-white hover:shadow-lg transition-all flex flex-col">
                  <div className="relative h-48 bg-gray-100 flex items-center justify-center overflow-hidden">
                    {asset.image ? (
                      <img src={asset.image} alt={asset.title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    ) : (
                      <ImageIcon size={48} className="text-gray-400" />
                    )}
                    <div className="absolute top-2 right-2 bg-gradient-to-r from-[#0f766e] to-[#084d48] text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-md flex items-center gap-1">
                      Kualitas {asset.quality}%
                    </div>
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="inline-block self-start rounded-full bg-[#0f766e]/10 text-[#0f766e] px-3 py-1 text-xs font-bold mb-3">
                      {asset.jlke_assets_categories?.kategori || 'Fasilitas'}
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{asset.title}</h3>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Struktur Pejabat Section */}
      <StrukturPejabat data={pejabatData} />

      {/* Tentang Preview */}
      <section className="w-full bg-gray-50 px-6 py-16 sm:px-8 sm:py-24 lg:px-12 border-t border-gray-200">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#0f766e]/10 px-4 py-2 mb-4">
              <Home size={16} className="text-[#0f766e]" />
              <span className="text-sm font-semibold text-[#0f766e] uppercase">Profil Desa</span>
            </div>
            <h2 className="text-4xl font-bold text-gray-900 sm:text-5xl">Mengenal {systemData['title']?.value || desaInfo.name}</h2>
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="rounded-xl bg-white p-8 shadow-sm border border-gray-200">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Lokasi</h3>
                  <p className="text-gray-700 leading-relaxed text-sm" dangerouslySetInnerHTML={{ __html: systemData['alamat']?.value || desaInfo.alamat }}></p>
                </div>
                <MapPin size={24} className="text-[#0f766e]" />
              </div>
            </div>
            <div className="rounded-xl bg-white p-8 shadow-sm border border-gray-200">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Kontak</h3>
                  <p className="text-gray-700 text-sm mb-2">Telepon: {systemData['telepon']?.value || desaInfo.telepon}</p>
                  <p className="text-gray-700 text-sm">Email: {systemData['email']?.value || desaInfo.email}</p>
                </div>
                <Phone size={24} className="text-[#0f766e]" />
              </div>
            </div>
          </div>
          <div className="mt-8 text-center">
            <Link href="/profil-desa" className="inline-flex items-center gap-2 text-[#0f766e] font-semibold hover:text-[#084d48]">
              Lihat Profil Lengkap
              <ChevronRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Layanan Preview */}
      <section className="w-full px-6 py-16 sm:px-8 sm:py-24 lg:px-12 border-t border-gray-200">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#0f766e]/10 px-4 py-2 mb-4">
              <Briefcase size={16} className="text-[#0f766e]" />
              <span className="text-sm font-semibold text-[#0f766e] uppercase">Layanan Publik</span>
            </div>
            <h2 className="text-4xl font-bold text-gray-900 sm:text-5xl">Layanan Desa</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {layananData.length > 0 ? (
              layananData.map((service) => (
                <div key={service.id} className="group rounded-xl border border-gray-200 bg-white p-8 transition-all hover:shadow-lg hover:border-[#0f766e]">
                  {service.gambar ? (
                    <img src={service.gambar} alt={service.title} className="h-12 w-12 object-contain mb-4 text-[#0f766e]" />
                  ) : (
                    <Briefcase size={32} className="mb-4 text-[#0f766e]" />
                  )}
                  <h3 className="mb-3 text-xl font-bold text-gray-900">{service.title}</h3>
                  <p className="text-sm leading-relaxed text-gray-600 mb-6">{service.description}</p>
                  <Link href={service.link || `/layanan/${service.slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#0f766e] group-hover:text-[#084d48]">
                    Kunjungi Layanan <ChevronRight size={16} />
                  </Link>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center text-gray-500 py-12">Belum ada layanan tersedia</div>
            )}
          </div>
        </div>
      </section>

      <RealisasiKeuanganDesa />

      {/* Agenda & Kegiatan Terkini (Hanya yang berstatus published di Beranda) */}
      <AgendaBeranda />

      {/* Berita Terbaru */}
      <section className="w-full bg-gray-50 px-6 py-16 sm:px-8 sm:py-24 lg:px-12 border-t border-gray-200">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-[#0f766e]/10 px-4 py-2 mb-4">
                <FileText size={16} className="text-[#0f766e]" />
                <span className="text-sm font-semibold text-[#0f766e] uppercase">Berita & Informasi</span>
              </div>
              <h2 className="text-4xl font-bold text-gray-900 sm:text-5xl">Berita Terbaru</h2>
            </div>
            <Link href="/berita" className="inline-flex items-center gap-2 rounded-lg border-2 border-gray-200 px-6 py-2.5 font-semibold text-gray-700 transition-colors hover:border-[#0f766e] hover:text-[#0f766e]">
              Lihat Semua Berita
            </Link>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {beritaData.length > 0 ? beritaData.map((item) => (
              <article key={item.id} className="group overflow-hidden rounded-xl border border-gray-200 bg-white transition-all hover:shadow-lg hover:-translate-y-1">
                <div className="relative aspect-video overflow-hidden bg-gray-100">
                  {(item.gambar || item.image) ? (
                    <img src={item.gambar || item.image} alt={item.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-gray-400">
                      <ImageIcon size={48} />
                    </div>
                  )}
                  <div className="absolute left-4 top-4 rounded-full bg-white/90 backdrop-blur-sm px-3 py-1 text-xs font-bold text-[#0f766e]">
                    {item.jlke_berita_categories?.kategori || 'Umum'}
                  </div>
                </div>
                <div className="p-6">
                  <div className="mb-3 text-xs font-medium text-gray-500">
                    {formatDateIndonesian(item.created_at)} • {item.author || 'Admin'}
                  </div>
                  <h3 className="mb-3 text-xl font-bold leading-tight text-gray-900 group-hover:text-[#0f766e] line-clamp-2">
                    <Link href={`/berita/${item.slug || item.id}`}>
                      {item.title}
                    </Link>
                  </h3>
                  <p className="text-sm text-gray-600 line-clamp-3">
                    {item.excerpt || (stripHtml(item.description || item.content) || '').substring(0, 150) + '...'}
                  </p>
                  <Link href={`/berita/${item.slug || item.id}`} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#0f766e] hover:text-[#084d48]">
                    Baca Selengkapnya
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </article>
            )) : (
              <div className="col-span-full text-center text-gray-500 py-12">Belum ada berita.</div>
            )}
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
