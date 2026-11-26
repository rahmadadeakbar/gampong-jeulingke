'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { MapPin, Phone, Mail, Globe, Users, Home, FileText, ChevronRight, User } from 'lucide-react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { desaInfo } from '@/data/mock/beranda';
import { getSystemConfigAction } from '@/actions/system.action';
import { systemDb } from '@/lib/systemDb';

const profileStats = [
  { icon: Users, label: "Jumlah Penduduk", value: "3.245", subtitle: "jiwa" },
  { icon: Home, label: "Kepala Keluarga", value: "812", subtitle: "KK" },
  { icon: Home, label: "Dusun", value: "4", subtitle: "dusun" },
  { icon: FileText, label: "RT/RW", value: "16/4", subtitle: "unit" },
];

const officials = [
  { role: "Keuchik", name: "H. Muhammad Saleh, S.IP", phone: "(0651) 6303024" },
  { role: "Sekretaris Gampong", name: "Teungku Zainuddin, S.Pd", phone: "(0651) 6303025" },
  { role: "Kaur Pembangunan", name: "Siti Nurhaliza, SE", phone: "(0651) 6303026" },
  { role: "Kaur Keuangan", name: "Drs. Ahmad Riza", phone: "(0651) 6303027" },
  { role: "Kaur Kependudukan", name: "Nurdin Hasan, S.H", phone: "(0651) 6303028" },
];

export default function TentangPage() {
  const [systemData, setSystemData] = useState<Record<string, any>>({});

  useEffect(() => {
    // 1. Muat dari IndexedDB local_data_system via Dexie.js (0ms)
    if (systemDb) {
      systemDb.local_data_system
        .get('system_config')
        .then((cached) => {
          if (cached && cached.data) setSystemData(cached.data);
        })
        .catch(() => {});
    }

    // 2. Jika online, perbarui dari server
    if (typeof navigator === 'undefined' || navigator.onLine) {
      getSystemConfigAction()
        .then(res => {
          if (res.success && res.data) {
            setSystemData(res.data);
            if (systemDb) {
              systemDb.local_data_system.put({
                id: 'system_config',
                data: res.data,
                updated_at: new Date().toISOString()
              }).catch(() => {});
            }
          }
        })
        .catch(() => {});
    }
  }, []);

  return (
    <main className="w-full bg-white text-foreground">
      <PublicHeader />

      {/* Breadcrumb */}
      <section className="w-full border-b border-gray-200 bg-gray-50 px-6 py-4 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-2 text-sm">
            <Link href="/" className="text-gray-600 hover:text-[#0f766e]">Beranda</Link>
            <ChevronRight size={16} className="text-gray-400" />
            <span className="text-[#0f766e] font-semibold">Tentang Desa</span>
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="relative mx-auto max-w-6xl">
          <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
            Tentang {systemData['title']?.value || desaInfo.name}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/90">
            Mengenal profil, visi, misi, dan aparatur desa
          </p>
        </div>
      </section>

      {/* Info Umum */}
      <section className="w-full px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Informasi Umum Desa</h2>
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="space-y-6">
              <div className="rounded-xl border border-gray-200 bg-white p-8">
                <div className="flex items-start gap-4">
                  <MapPin size={24} className="text-[#0f766e] flex-shrink-0" />
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Lokasi</h3>
                    <p className="text-gray-700 leading-relaxed">
                      {systemData['alamat']?.value || desaInfo.alamat}
                    </p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-8">
                <div className="flex items-start gap-4">
                  <Phone size={24} className="text-[#0f766e] flex-shrink-0" />
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Telepon</h3>
                    <p className="text-gray-700">{systemData['telp']?.value || desaInfo.telepon}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-6">
              <div className="rounded-xl border border-gray-200 bg-white p-8">
                <div className="flex items-start gap-4">
                  <Mail size={24} className="text-[#0f766e] flex-shrink-0" />
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Email</h3>
                    <p className="text-gray-700 break-all">{systemData['email']?.value || desaInfo.email}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-8">
                <div className="flex items-start gap-4">
                  <Globe size={24} className="text-[#0f766e] flex-shrink-0" />
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Website</h3>
                    <p className="text-gray-700 break-all">{systemData['website']?.value || desaInfo.website}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Statistik Desa */}
      <section className="w-full bg-gray-50 px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Statistik Desa</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {profileStats.map((stat) => {
              const IconComponent = stat.icon;
              return (
                <div key={stat.label} className="rounded-xl border border-gray-200 bg-white p-8 text-center">
                  <div className="flex justify-center mb-4">
                    <IconComponent size={32} className="text-[#0f766e]" />
                  </div>
                  <p className="text-3xl font-bold text-[#0f766e]">{stat.value}</p>
                  <p className="mt-2 text-gray-700 font-medium">{stat.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Visi Misi */}
      <section className="w-full px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-12 lg:grid-cols-2">
            <div className="rounded-xl border-2 border-[#0f766e] bg-white p-8">
              <h3 className="text-2xl font-bold text-[#0f766e] mb-4">Visi</h3>
              <p className="text-gray-700 leading-relaxed text-lg">
                {systemData['visi']?.value || "Visi gampong..."}
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#f59d31] bg-white p-8">
              <h3 className="text-2xl font-bold text-[#f59d31] mb-4">Misi</h3>
              <div className="space-y-3 text-gray-700 prose prose-li:marker:text-[#f59d31] prose-li:font-medium" dangerouslySetInnerHTML={{ __html: systemData['misi']?.value || "Misi gampong..." }}>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Perangkat Desa */}
      <section className="w-full bg-gray-50 px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Perangkat Desa</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
            {officials.map((official) => (
              <div key={official.role} className="rounded-xl border border-gray-200 bg-white p-6 text-center hover:shadow-lg transition-all">
                <div className="flex justify-center mb-4">
                  <User size={32} className="text-[#0f766e]" />
                </div>
                <p className="text-sm font-bold text-[#0f766e] mb-2 uppercase">{official.role}</p>
                <p className="font-semibold text-gray-900 mb-2 text-sm">{official.name}</p>
                <p className="text-xs text-gray-600">{official.phone}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <PublicFooter />
    </main>
  );
}
