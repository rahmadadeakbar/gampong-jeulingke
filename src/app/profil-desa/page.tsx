'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronRight, MapPin, BookOpen, Stethoscope, Briefcase, Building, Users, User, Mail, Phone, Globe } from 'lucide-react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { getProfilDesaDataAction } from '@/actions/profildesa.action';
import StrukturPejabat from '@/components/home/StrukturPejabat';

export default function ProfilDesaPage() {
  const [loading, setLoading] = useState(true);
  const [detailData, setDetailData] = useState<Record<string, string>>({});
  const [detailImageData, setDetailImageData] = useState<Record<string, string>>({});
  const [systemData, setSystemData] = useState<Record<string, string>>({});
  const [dusunData, setDusunData] = useState<any[]>([]);
  const [pejabatData, setPejabatData] = useState<any[]>([]);
  const [layananData, setLayananData] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { success, detailData: dData, systemMap, dusunData: dsData, pejabatData: pData, layananData: lData } = await getProfilDesaDataAction();

        if (success) {
          const detailObj: Record<string, string> = {};
          const detailImgObj: Record<string, string> = {};
          dData?.forEach((row: any) => {
            detailObj[row.slug] = row.value || '';
            if (row.image) {
              detailImgObj[row.slug] = row.image;
            }
          });
          setDetailData(detailObj);
          setDetailImageData(detailImgObj);

          if (systemMap) {
            const mappedSystem: Record<string, string> = {};
            Object.keys(systemMap).forEach(key => {
              mappedSystem[key] = systemMap[key]?.value || '';
            });
            mappedSystem['title'] = systemMap['nama-desa']?.value || systemMap['title']?.value || 'Gampong';
            setSystemData(mappedSystem);
          }
          if (dsData) setDusunData(dsData);
          if (pData) setPejabatData([...pData].sort((a: any, b: any) => (a.urut || 0) - (b.urut || 0)));
          if (lData) setLayananData(lData);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <main className="w-full min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-xl text-[#0f766e] animate-pulse">Memuat Profil Desa...</div>
      </main>
    );
  }

  return (
    <main className="w-full bg-white text-foreground">
      <PublicHeader />

      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="relative mx-auto max-w-6xl">
          <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">Profil {systemData.title || 'Gampong'}</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/90">Informasi komprehensif mengenai sejarah, wilayah, statistik, aparatur, dan layanan desa.</p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 py-16 sm:px-8 lg:px-12 space-y-16 sm:space-y-24">
        <section className="space-y-12">
          <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Sejarah Desa</h2>
            {detailImageData['sejarah'] && (
              <div className="mb-8 rounded-xl overflow-hidden shadow-sm">
                <img src={detailImageData['sejarah']} alt="Sejarah Desa" className="w-full max-h-[500px] object-cover" />
              </div>
            )}
            <div className="text-gray-700 leading-relaxed text-lg prose max-w-none" dangerouslySetInnerHTML={{ __html: detailData['sejarah'] || '' }} />
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            <div className="rounded-xl border-2 border-[#0f766e] bg-white p-8 shadow-sm">
              <h3 className="text-2xl font-bold text-[#0f766e] mb-4">Visi</h3>
              <div className="text-gray-700 leading-relaxed text-lg prose max-w-none" dangerouslySetInnerHTML={{ __html: systemData['visi'] || '' }} />
            </div>
            <div className="rounded-xl border-2 border-[#f59d31] bg-white p-8 shadow-sm">
              <h3 className="text-2xl font-bold text-[#f59d31] mb-4">Misi</h3>
              <div className="text-gray-700 leading-relaxed text-lg prose max-w-none" dangerouslySetInnerHTML={{ __html: systemData['misi'] || '' }} />
            </div>
          </div>
        </section>

        <section className="space-y-12">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white">
              <h2 className="text-3xl font-bold text-gray-900 mb-8 flex items-center gap-3">
                <MapPin className="text-[#0f766e]" /> Batas Wilayah
              </h2>
              <div className="space-y-4">
                <p className="flex justify-between border-b pb-4"><span className="font-semibold text-gray-600">Utara:</span> {detailData['batas-utara']}</p>
                <p className="flex justify-between border-b pb-4"><span className="font-semibold text-gray-600">Selatan:</span> {detailData['batas-selatan']}</p>
                <p className="flex justify-between border-b pb-4"><span className="font-semibold text-gray-600">Barat:</span> {detailData['batas-barat']}</p>
                <p className="flex justify-between border-b pb-4"><span className="font-semibold text-gray-600">Timur:</span> {detailData['batas-timur']}</p>
              </div>
            </div>
            <div className="bg-white">
              <h2 className="text-3xl font-bold text-gray-900 mb-8 flex items-center gap-3">
                <Building className="text-[#0f766e]" /> Pembagian Dusun
              </h2>
              <ul className="space-y-4">
                {dusunData.length === 0 ? <li className="text-gray-500">Belum ada data dusun</li> : dusunData.map((d: any) => <li key={d.id} className="flex items-center gap-3 text-lg text-gray-700"><ChevronRight className="text-[#0f766e]" /> {d.nama}</li>)}
              </ul>
            </div>
          </div>
        </section>



        <section>
          <h2 className="text-3xl font-bold text-gray-900 mb-12 text-center">Layanan Desa</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {layananData.length > 0 ? layananData.map((f: any) => (
              <div key={f.id} className={`p-8 rounded-2xl bg-emerald-50 border border-black/5`}>
                <div className="w-14 h-14 rounded-xl bg-white flex items-center justify-center mb-6 shadow-sm overflow-hidden">
                  {f.gambar ? <img src={f.gambar} alt={f.title} className="w-full h-full object-cover" /> : <Briefcase className="text-[#0f766e] w-7 h-7" />}
                </div>
                <h3 className="font-bold text-xl text-gray-900 mb-4">{f.title}</h3>
                <p className="text-sm text-gray-700">{f.description}</p>
                {f.link && (
                  <Link href={f.link} className="mt-4 inline-block text-sm font-bold text-[#0f766e] hover:underline">
                    Kunjungi →
                  </Link>
                )}
              </div>
            )) : <div className="col-span-full text-center text-gray-500">Belum ada layanan tersedia</div>}
          </div>
        </section>

        <section className="space-y-16">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-12 text-center">Informasi Kontak Desa</h2>
            <div className="grid gap-8 lg:grid-cols-2 text-left">
              <div className="space-y-6">
                <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <MapPin size={24} className="text-[#0f766e] flex-shrink-0" />
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">Lokasi</h3>
                      <p className="text-gray-700 leading-relaxed">
                        {systemData['alamat'] || '-'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <Phone size={24} className="text-[#0f766e] flex-shrink-0" />
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">Telepon</h3>
                      <p className="text-gray-700">{systemData['telp'] || '-'}</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="space-y-6">
                <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <Mail size={24} className="text-[#0f766e] flex-shrink-0" />
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">Email</h3>
                      <p className="text-gray-700 break-all">{systemData['email'] || '-'}</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <Globe size={24} className="text-[#0f766e] flex-shrink-0" />
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">Website</h3>
                      <p className="text-gray-700 break-all">{systemData['website'] || '-'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Struktur Pejabat Section */}
          <div className="-mx-6 sm:-mx-8 lg:-mx-12 mb-16">
            <StrukturPejabat data={pejabatData} />
          </div>
        </section>
      </div>
      <PublicFooter />
    </main>
  );
};

