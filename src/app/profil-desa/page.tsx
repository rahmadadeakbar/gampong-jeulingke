'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronRight, MapPin, BookOpen, Stethoscope, Briefcase, Building, Users, User, Mail, Phone, Globe } from 'lucide-react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { getProfilDesaDataAction } from '@/actions/profildesa.action';
import StrukturPejabat from '@/components/home/StrukturPejabat';
import { profileDb } from '@/lib/profileDb';
import { systemDb } from '@/lib/systemDb';
import { dusunDb } from '@/lib/dusunDb';
import { pejabatDb } from '@/lib/pejabatDb';
import { layananDb } from '@/lib/layananDb';

export default function ProfilDesaPage() {
  const [loading, setLoading] = useState(true);
  const [detailData, setDetailData] = useState<Record<string, string>>({});
  const [detailImageData, setDetailImageData] = useState<Record<string, string>>({});
  const [systemData, setSystemData] = useState<Record<string, string>>({});
  const [dusunData, setDusunData] = useState<any[]>([]);
  const [pejabatData, setPejabatData] = useState<any[]>([]);
  const [layananData, setLayananData] = useState<any[]>([]);

  useEffect(() => {
    // Helper: Timeout race 4 detik (perlakukan sebagai offline jika server lambat > 4 detik)
    const timeoutPromise = <T,>(promise: Promise<T>, ms: number = 4000): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT_4S')), ms)),
      ]);

    // 1. Tampilkan data dari IndexedDB local_data_profile melalui dexie.js terlebih dahulu di baris 33
    if (profileDb) {
      profileDb.local_data_profile
        .toArray()
        .then((cached) => {
          if (cached && cached.length > 0) {
            const detailObj: Record<string, string> = {};
            const detailImgObj: Record<string, string> = {};
            cached.forEach((row: any) => {
              if (row.slug) {
                detailObj[row.slug] = row.value || '';
                if (row.image) {
                  detailImgObj[row.slug] = row.image;
                }
              }
            });
            setDetailData(detailObj); // Baris 33: Tampilkan data dari IndexedDB local_data_profile terlebih dahulu
            setDetailImageData(detailImgObj);
            setLoading(false);
          }
        })
        .catch((err) => {
          console.warn('[ProfilDesaPage] Gagal memuat cache local_data_profile dari Dexie:', err);
        });
    }

    // 1. Tampilkan data dari IndexedDB local_data_system melalui dexie.js terlebih dahulu di baris 93
    if (systemDb) {
      systemDb.local_data_system
        .get('system_config')
        .then((cached) => {
          if (cached && cached.data) {
            const sysMap = cached.data;
            const mappedSystem: Record<string, string> = {};
            Object.keys(sysMap).forEach((key) => {
              mappedSystem[key] = sysMap[key]?.value || '';
            });
            mappedSystem['title'] = sysMap['nama-desa']?.value || sysMap['title']?.value || 'Gampong';
            setSystemData(mappedSystem); // Baris 93: Tampilkan data dari IndexedDB local_data_system terlebih dahulu
          }
        })
        .catch((err) => {
          console.warn('[ProfilDesaPage] Gagal memuat cache local_data_system dari Dexie:', err);
        });
    }

    // 1. Tampilkan data dari IndexedDB local_data_dusun melalui dexie.js terlebih dahulu di baris 129
    if (dusunDb) {
      dusunDb.local_data_dusun
        .toArray()
        .then((cached) => {
          if (cached && cached.length > 0) {
            setDusunData(cached); // Tampilkan data dari IndexedDB local_data_dusun terlebih dahulu
          }
        })
        .catch((err) => {
          console.warn('[ProfilDesaPage] Gagal memuat cache local_data_dusun dari Dexie:', err);
        });
    }

    // 1. Tampilkan data dari IndexedDB local_data_pejabat melalui dexie.js terlebih dahulu di baris 161
    if (pejabatDb) {
      pejabatDb.local_data_pejabat
        .toArray()
        .then((cached) => {
          if (cached && cached.length > 0) {
            setPejabatData([...cached].sort((a: any, b: any) => (a.urut || 0) - (b.urut || 0))); // Tampilkan data dari IndexedDB local_data_pejabat terlebih dahulu
          }
        })
        .catch((err) => {
          console.warn('[ProfilDesaPage] Gagal memuat cache local_data_pejabat dari Dexie:', err);
        });
    }

    // 1. Tampilkan data dari IndexedDB local_data_layanan melalui dexie.js terlebih dahulu di baris 191
    if (layananDb) {
      layananDb.local_data_layanan
        .toArray()
        .then((cached) => {
          if (cached && cached.length > 0) {
            setLayananData(cached.slice(0, 4)); // Tampilkan data dari IndexedDB local_data_layanan terlebih dahulu
          }
        })
        .catch((err) => {
          console.warn('[ProfilDesaPage] Gagal memuat cache local_data_layanan dari Dexie:', err);
        });
    }

    // 2. Download dari server dengan fungsi SystemService.getSystemConfigAsMap(), getAllDesaDetail(), DusunService.getAllDusun(), PejabatService.getAllPejabat(), dan LayananService.getAllLayanan() (via getProfilDesaDataAction()) -> simpan ke indexdb melalui dexie.js
    const fetchData = async () => {
      try {
        const {
          success,
          detailData: dData,
          systemMap,
          dusunData: dsData,
          pejabatData: pData,
          layananData: lData,
          allLayanan,
        } = await timeoutPromise(getProfilDesaDataAction(), 4000);

        if (success) {
          if (dData) {
            // Simpan ke indexdb local_data_profile melalui dexie.js
            if (profileDb && dData.length > 0) {
              const pdb = profileDb;
              try {
                await pdb.transaction('rw', pdb.local_data_profile, async () => {
                  await pdb.local_data_profile.clear();
                  await pdb.local_data_profile.bulkAdd(dData);
                });
              } catch (err) {
                console.warn('[ProfilDesaPage] Gagal menyimpan ke IndexedDB local_data_profile:', err);
              }
            }

            const detailObj: Record<string, string> = {};
            const detailImgObj: Record<string, string> = {};
            dData.forEach((row: any) => {
              detailObj[row.slug] = row.value || '';
              if (row.image) {
                detailImgObj[row.slug] = row.image;
              }
            });
            setDetailData(detailObj);
            setDetailImageData(detailImgObj);
          }

          if (systemMap) {
            // Simpan ke indexdb local_data_system melalui dexie.js
            if (systemDb) {
              try {
                await systemDb.local_data_system.put({
                  id: 'system_config',
                  data: systemMap,
                  updated_at: new Date().toISOString(),
                });
              } catch (err) {
                console.warn('[ProfilDesaPage] Gagal menyimpan ke IndexedDB local_data_system:', err);
              }
            }

            const mappedSystem: Record<string, string> = {};
            Object.keys(systemMap).forEach((key) => {
              mappedSystem[key] = systemMap[key]?.value || '';
            });
            mappedSystem['title'] = systemMap['nama-desa']?.value || systemMap['title']?.value || 'Gampong';
            setSystemData(mappedSystem);
          }

          if (dsData) {
            // 2. Download dari server dengan DusunService.getAllDusun() (src/actions/profildesa.action.ts:14) -> simpan ke indexdb local_data_dusun melalui dexie.js
            if (dusunDb && dsData.length > 0) {
              const ddb = dusunDb;
              try {
                await ddb.transaction('rw', ddb.local_data_dusun, async () => {
                  await ddb.local_data_dusun.clear();
                  await ddb.local_data_dusun.bulkAdd(dsData);
                });
              } catch (err) {
                console.warn('[ProfilDesaPage] Gagal menyimpan ke IndexedDB local_data_dusun:', err);
              }
            }
            setDusunData(dsData);
          }

          if (pData) {
            // 2. Download dari server dengan PejabatService.getAllPejabat() (src/actions/profildesa.action.ts:15) -> simpan ke indexdb local_data_pejabat melalui dexie.js
            if (pejabatDb && pData.length > 0) {
              const pdb = pejabatDb;
              try {
                await pdb.transaction('rw', pdb.local_data_pejabat, async () => {
                  await pdb.local_data_pejabat.clear();
                  await pdb.local_data_pejabat.bulkAdd(pData);
                });
              } catch (err) {
                console.warn('[ProfilDesaPage] Gagal menyimpan ke IndexedDB local_data_pejabat:', err);
              }
            }
            setPejabatData([...pData].sort((a: any, b: any) => (a.urut || 0) - (b.urut || 0)));
          }
          if (lData) {
            // 2. Download dari server dengan LayananService.getAllLayanan() (src/actions/profildesa.action.ts:16) -> simpan ke indexdb local_data_layanan melalui dexie.js
            const toSave = (allLayanan && allLayanan.length > 0) ? allLayanan : lData;
            if (layananDb && toSave.length > 0) {
              const ldb = layananDb;
              try {
                await ldb.transaction('rw', ldb.local_data_layanan, async () => {
                  await ldb.local_data_layanan.clear();
                  await ldb.local_data_layanan.bulkAdd(toSave);
                });
              } catch (err) {
                console.warn('[ProfilDesaPage] Gagal menyimpan ke IndexedDB local_data_layanan:', err);
              }
            }
            setLayananData(lData);
          }
        }
      } catch (e: any) {
        if (e?.message === 'TIMEOUT_4S') {
          console.warn('[ProfilDesaPage] Server timeout > 4s, fallback ke offline IndexedDB cache.');
        } else {
          console.error('[ProfilDesaPage] Error saat fetch profil desa:', e);
        }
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

