'use client';

import { useState, useEffect } from 'react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import {
  Users, Home, FileText, HeartPulse, GraduationCap, Heart, Building, Activity, CheckCircle, MapPin, TrendingUp, Briefcase, Droplet, Network, FileCheck, FileBadge
} from 'lucide-react';

import {
  StatistikDatum,
  defaultMonografi,
  kelompokUsiaDefault,
  persebaranDusunDefault,
  agamaDefault,
  statusPernikahanDefault,
  tingkatPendidikanDefault,
  penyakitKronisDefault,
  asetFasilitasDefault,
} from '@/data/mock/statistik';

import {
  AGAMA_DICT,
  STATUS_KAWIN_DICT,
  PDDK_AKHIR_DICT as PENDIDIKAN_DICT,
  KELOMPOK_USIA_DICT
} from '@/libs/dictionary';
import { getStatistikFrontpageAction } from '@/actions/statistik.action';
import { statDb } from '@/lib/statDb';

const COLORS = ['#0f766e', '#14b8a6', '#047857', '#10b981', '#34d399', '#059669', '#065f46'];

export default function StatistikDesa() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    // 1. Load data dari indexdb local_stat_desa melalui dexie.js lalu setData() ke komponen
    if (statDb) {
      statDb.local_stat_desa
        .get('frontpage')
        .then((cached) => {
          if (isMounted && cached && cached.data) {
            setData(cached.data);
            setLoading(false);
          }
        })
        .catch((err) => {
          console.warn('[StatistikDesa] Gagal memuat cache statistik dari Dexie:', err);
        });
    }

    // 2. Strategi Timeout Race: jika dalam 4 detik (4000ms) server belum merespon,
    // perlakukan sebagai offline -> hentikan loading dan tampilkan data Dexie / fallback lokal
    const timeoutId = setTimeout(() => {
      if (isMounted) {
        console.warn('[StatistikDesa] Timeout 4s terlampaui: server lambat, dialihkan ke perlakuan mode offline');
        setLoading(false);
      }
    }, 4000);

    // 3. Load data dari server (getStatistikFrontpageAction) secara async -> simpan ke indexdb local_stat_desa -> setData() ke komponen
    getStatistikFrontpageAction()
      .then(async (res) => {
        if (!isMounted) return;
        if (res.success && res.data) {
          if (statDb) {
            try {
              await statDb.local_stat_desa.put({
                id: 'frontpage',
                data: res.data,
                updated_at: new Date().toISOString(),
              });
            } catch (err) {
              console.warn('[StatistikDesa] Gagal menyimpan cache statistik ke Dexie:', err);
            }
          }
          setData(res.data);
        }
      })
      .catch((err) => {
        console.error('API Statistik Error:', err);
      })
      .finally(() => {
        clearTimeout(timeoutId);
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, []);

  const hasLive = !!data && data.totalWarga !== undefined;

  // KPIs
  const totalJiwa = hasLive ? data.totalWarga : defaultMonografi.totalJiwa;
  const totalPenduduk = hasLive ? data.totalPenduduk : defaultMonografi.totalJiwa;
  const totalKK = hasLive ? data.totalKK : defaultMonografi.kk;
  const lakiLaki = hasLive ? data.totalLaki : defaultMonografi.lakiLaki;
  const perempuan = hasLive ? data.totalPerempuan : defaultMonografi.perempuan;
  const suratDiproses = hasLive ? data.totalSuratDiproses : 0;
  const wargaPindah = hasLive ? data.totalWargaPindah : 0;
  const totalDisabilitas = hasLive ? (data.totalDisabilitas ?? 0) : 0;
  const totalMiskin = hasLive ? (data.totalMiskin ?? 0) : 0;

  // Chart Data Preparation
  const genderData = [
    { name: 'Laki-laki', value: lakiLaki },
    { name: 'Perempuan', value: perempuan }
  ].filter(d => d.value > 0);

  const dusunData = hasLive && data.byDusun
    ? Object.keys(data.byDusun).map(k => ({ name: k, value: data.byDusun[k] }))
    : persebaranDusunDefault;

  // Group Agama
  const liveAgamaData = hasLive && data.byAgama
    ? Object.keys(data.byAgama).map(k => {
      const agm = AGAMA_DICT[Number(k)];
      return { name: agm || 'Lainnya', value: data.byAgama[k] };
    })
    : agamaDefault;

  // Group Status Kawin
  const liveStatusKawin = hasLive && data.byStatusKawin
    ? Object.keys(data.byStatusKawin).map(k => {
      const st = STATUS_KAWIN_DICT[Number(k)];
      return { name: st || (isNaN(Number(k)) ? k : 'Lainnya'), value: data.byStatusKawin[k] };
    })
    : statusPernikahanDefault;

  // Group Pendidikan
  const livePendidikan = hasLive && data.byPendidikan
    ? Object.keys(data.byPendidikan).map(k => {
      const pd = PENDIDIKAN_DICT[Number(k)];
      return { name: pd || (isNaN(Number(k)) ? k : 'Lainnya'), value: data.byPendidikan[k] };
    })
    : tingkatPendidikanDefault;

  // Group Usia
  let liveUsia = kelompokUsiaDefault;
  if (hasLive && data.byUmur) {
    const ageGroups: Record<string, number> = {
      'Balita (0-5)': 0,
      'Anak (6-12)': 0,
      'Remaja (13-17)': 0,
      'Dewasa (18-59)': 0,
      'Lansia (60+)': 0,
    };

    Object.keys(data.byUmur).forEach(ageStr => {
      const age = Number(ageStr);
      if (isNaN(age) || age < 0 || age > 120) return;
      const count = data.byUmur[ageStr];
      if (age <= 5) ageGroups['Balita (0-5)'] += count;
      else if (age <= 12) ageGroups['Anak (6-12)'] += count;
      else if (age <= 17) ageGroups['Remaja (13-17)'] += count;
      else if (age <= 59) ageGroups['Dewasa (18-59)'] += count;
      else ageGroups['Lansia (60+)'] += count;
    });

    liveUsia = Object.keys(ageGroups).map(k => ({ name: k, value: ageGroups[k] })).filter(d => d.value > 0);
  }

  // KPIs Tambahan Akta
  const totalAktaLahir = hasLive && data.totalAktaLahir !== undefined ? data.totalAktaLahir : 0;
  const totalAktaKawin = hasLive && data.totalAktaKawin !== undefined ? data.totalAktaKawin : 0;

  // Group Pekerjaan
  const livePekerjaan = hasLive && data.byPekerjaan
    ? Object.keys(data.byPekerjaan).map(k => ({ name: k, value: data.byPekerjaan[k] }))
    : [{ name: 'Belum Ada Data', value: 0 }];

  // Group Golongan Darah
  const liveGdr = hasLive && data.byGdr
    ? Object.keys(data.byGdr).map(k => ({ name: k, value: data.byGdr[k] }))
    : [{ name: 'Belum Ada Data', value: 0 }];

  // Group Hubungan Keluarga
  const liveShdk = hasLive && data.byShdk
    ? Object.keys(data.byShdk).map(k => ({ name: k, value: data.byShdk[k] }))
    : [{ name: 'Belum Ada Data', value: 0 }];

  // Group Disabilitas (per dusun jika ada data, atau perbandingan Disabilitas vs Non-Disabilitas)
  const disabilitasDusunEntries = hasLive && data.disabilitasByDusun
    ? Object.keys(data.disabilitasByDusun).map(k => ({ name: k, value: data.disabilitasByDusun[k] }))
    : [];
  const disabilitasChartData = disabilitasDusunEntries.length > 0
    ? disabilitasDusunEntries
    : [
        { name: 'Penyandang Disabilitas', value: totalDisabilitas },
        { name: 'Non-Disabilitas', value: Math.max(0, totalJiwa - totalDisabilitas) }
      ];

  // Group Keluarga Miskin (per dusun jika ada data, atau perbandingan Miskin vs Non-Miskin)
  const miskinDusunEntries = hasLive && data.miskinByDusun
    ? Object.keys(data.miskinByDusun).map(k => ({ name: k, value: data.miskinByDusun[k] }))
    : [];
  const miskinChartData = miskinDusunEntries.length > 0
    ? miskinDusunEntries
    : [
        { name: 'Keluarga Miskin', value: totalMiskin },
        { name: 'Non-Miskin', value: Math.max(0, totalJiwa - totalMiskin) }
      ];

  if (loading) {
    return (
      <section className="w-full bg-gray-50 px-6 py-16 sm:px-8 sm:py-24 lg:px-12 border-t border-gray-200">
        <div className="mx-auto max-w-6xl text-center">
          <p className="text-gray-500 animate-pulse">Memuat Statistik Desa...</p>
        </div>
      </section>
    );
  }

  const chartCard = (title: string, subtitle: string, icon: React.ReactNode, children: React.ReactNode) => (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm flex flex-col">
      <div className="mb-6">
        <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          {icon}
          {title}
        </h3>
        <p className="text-sm text-gray-500">{subtitle}</p>
      </div>
      {children}
    </div>
  );

  const areaKPI = (label: string, value: string, icon: React.ReactNode) => (
    <div className="rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#084d48] p-6 text-center text-white shadow-sm">
      <div className="flex justify-center mb-3">{icon}</div>
      <p className="text-3xl sm:text-4xl font-bold">{value}</p>
      <p className="mt-1 text-sm text-white/85 font-medium">{label}</p>
    </div>
  );

  const barTickProps = { fontSize: 11 };

  return (
    <section className="w-full bg-gray-50 px-6 py-16 sm:px-8 sm:py-24 lg:px-12 border-t border-gray-200">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 text-center md:text-left">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0f766e]/10 px-4 py-2 mb-4">
            <Users size={16} className="text-[#0f766e]" />
            <span className="text-sm font-semibold text-[#0f766e] uppercase">Statistik Desa</span>
          </div>
          <h2 className="text-4xl font-bold text-gray-900 sm:text-5xl">Data & Monografi Gampong</h2>
          <p className="text-gray-600 mt-2 max-w-xl">Informasi kependudukan, kesehatan, pendidikan, dan pelayanan surat secara aktual.</p>
        </div>

        {/* Ringkasan Cepat */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 mb-12">
          {[
            { icon: <Users size={18} />, label: 'Total Penduduk', value: totalJiwa },
            { icon: <Home size={18} />, label: 'Kepala Keluarga', value: totalKK },
            { icon: <Users size={18} />, label: 'Laki-laki', value: lakiLaki },
            { icon: <Users size={18} />, label: 'Perempuan', value: perempuan },
            { icon: <FileText size={18} />, label: 'Surat Diproses', value: suratDiproses },
            { icon: <MapPin size={18} />, label: 'Warga Pindah', value: wargaPindah },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-gray-200 bg-white p-4 text-center shadow-sm">
              <div className="flex justify-center mb-2 text-[#0f766e]">{item.icon}</div>
              <p className="text-xl font-bold text-gray-900">{item.value.toLocaleString('id-ID')}</p>
              <p className="text-xs text-gray-500 mt-0.5 font-medium">{item.label}</p>
            </div>
          ))}
        </div>

        {/* Monografi KPI */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-12">
          {areaKPI('Total Jiwa Terdaftar', totalPenduduk.toLocaleString('id-ID'), <Users size={28} className="text-white/80" />)}
          {areaKPI('Kepala Keluarga (KK)', totalKK.toLocaleString('id-ID'), <Home size={28} className="text-white/80" />)}
          {areaKPI('Warga Disabilitas', totalDisabilitas.toLocaleString('id-ID'), <HeartPulse size={28} className="text-white/80" />)}
          {areaKPI('Keluarga Miskin', totalMiskin.toLocaleString('id-ID'), <Activity size={28} className="text-white/80" />)}
          {areaKPI('Memiliki Akta Lahir', totalAktaLahir.toLocaleString('id-ID'), <FileCheck size={28} className="text-white/80" />)}
          {areaKPI('Memiliki Akta Kawin', totalAktaKawin.toLocaleString('id-ID'), <FileBadge size={28} className="text-white/80" />)}
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Demografi Warga */}
          {chartCard('Demografi Warga', 'Perbandingan jenis kelamin penduduk', <Users size={20} className="text-[#0f766e]" />, (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={genderData}
                    cx="50%" cy="50%" innerRadius={60} outerRadius={100}
                    fill="#8884d8" paddingAngle={2} dataKey="value"
                    label={({ name, percent }) => `${name} (${((percent || 0) * 100).toFixed(0)}%)`}
                  >
                    {genderData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} Jiwa`, 'Jumlah']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ))}

          {/* Persebaran Per Dusun */}
          {chartCard('Persebaran Per Dusun', 'Distribusi penduduk berdasarkan dusun', <MapPin size={20} className="text-[#0f766e]" />, (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dusunData}
                    cx="50%" cy="50%" innerRadius={60} outerRadius={100}
                    fill="#8884d8" paddingAngle={2} dataKey="value"
                    label={({ name, percent }) => `${name} (${((percent || 0) * 100).toFixed(0)}%)`}
                  >
                    {dusunData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} Jiwa`, 'Jumlah']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ))}

          {/* Kelompok Usia */}
          {chartCard('Kelompok Usia', 'Pengelompokan penduduk berdasarkan rentang usia', <Users size={20} className="text-[#0f766e]" />, (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={liveUsia} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={barTickProps} angle={-35} textAnchor="end" height={70} interval={0} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ fill: '#f3f4f6' }} formatter={(value) => [`${value} Jiwa`, 'Jumlah']} />
                  <Bar dataKey="value" fill="#0f766e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ))}

          {/* Agama Penduduk */}
          {chartCard('Agama Penduduk', 'Komposisi agama penduduk gampong', <Heart size={20} className="text-[#0f766e]" />, (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={liveAgamaData}
                    cx="50%" cy="50%" innerRadius={55} outerRadius={100}
                    fill="#8884d8" paddingAngle={2} dataKey="value"
                    label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                  >
                    {liveAgamaData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} Jiwa`, 'Jumlah']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ))}

          {/* Status Pernikahan */}
          {chartCard('Status Pernikahan', 'Status perkawinan penduduk', <HeartPulse size={20} className="text-[#0f766e]" />, (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={liveStatusKawin} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={barTickProps} angle={-25} textAnchor="end" height={55} interval={0} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ fill: '#f3f4f6' }} formatter={(value) => [`${value} Jiwa`, 'Jumlah']} />
                  <Bar dataKey="value" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ))}

          {/* Tingkat Pendidikan */}
          {chartCard('Tingkat Pendidikan', 'Pendidikan terakhir yang ditempuh penduduk', <GraduationCap size={20} className="text-[#0f766e]" />, (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={livePendidikan} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={barTickProps} angle={-35} textAnchor="end" height={70} interval={0} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ fill: '#f3f4f6' }} formatter={(value) => [`${value} Jiwa`, 'Jumlah']} />
                  <Bar dataKey="value" fill="#047857" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ))}

          {/* Pekerjaan Penduduk */}
          {chartCard('Pekerjaan Utama', 'Mata pencaharian penduduk gampong', <Briefcase size={20} className="text-[#0f766e]" />, (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={livePekerjaan.sort((a, b) => b.value - a.value).slice(0, 10)} margin={{ top: 10, right: 10, left: -20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={barTickProps} angle={-45} textAnchor="end" height={90} interval={0} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ fill: '#f3f4f6' }} formatter={(value) => [`${value} Jiwa`, 'Jumlah']} />
                  <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ))}

          {/* Golongan Darah */}
          {chartCard('Golongan Darah', 'Sebaran golongan darah penduduk', <Droplet size={20} className="text-[#0f766e]" />, (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={liveGdr} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={barTickProps} angle={0} textAnchor="middle" height={40} interval={0} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ fill: '#f3f4f6' }} formatter={(value) => [`${value} Jiwa`, 'Jumlah']} />
                  <Bar dataKey="value" fill="#065f46" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ))}

          {/* Status Hubungan Keluarga */}
          {chartCard('Hubungan Keluarga', 'Status hubungan dalam kartu keluarga', <Network size={20} className="text-[#0f766e]" />, (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={liveShdk} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={barTickProps} angle={-25} textAnchor="end" height={55} interval={0} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ fill: '#f3f4f6' }} formatter={(value) => [`${value} Jiwa`, 'Jumlah']} />
                  <Bar dataKey="value" fill="#34d399" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ))}

          {/* Grafik Disabilitas */}
          {chartCard(
            'Data Penyandang Disabilitas',
            disabilitasDusunEntries.length > 0
              ? `Sebaran penyandang disabilitas per dusun (Total: ${totalDisabilitas.toLocaleString('id-ID')} Jiwa)`
              : `Perbandingan penyandang disabilitas (Total: ${totalDisabilitas.toLocaleString('id-ID')} Jiwa)`,
            <HeartPulse size={20} className="text-[#0f766e]" />,
            (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={disabilitasChartData} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis dataKey="name" tick={barTickProps} angle={-20} textAnchor="end" height={55} interval={0} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip cursor={{ fill: '#f3f4f6' }} formatter={(value) => [`${value} Jiwa`, 'Jumlah']} />
                    <Bar dataKey="value" fill="#0d9488" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )
          )}

          {/* Grafik Keluarga Miskin */}
          {chartCard(
            'Data Keluarga Miskin',
            miskinDusunEntries.length > 0
              ? `Sebaran keluarga miskin per dusun (Total: ${totalMiskin.toLocaleString('id-ID')} Jiwa)`
              : `Perbandingan keluarga miskin (Total: ${totalMiskin.toLocaleString('id-ID')} Jiwa)`,
            <Activity size={20} className="text-amber-600" />,
            (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={miskinChartData} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis dataKey="name" tick={barTickProps} angle={-20} textAnchor="end" height={55} interval={0} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip cursor={{ fill: '#f3f4f6' }} formatter={(value) => [`${value} Jiwa`, 'Jumlah']} />
                    <Bar dataKey="value" fill="#d97706" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )
          )}

        </div>
      </div>
    </section>
  );
}
