'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { MapPin, Phone, Mail, FileText, CheckCircle, Heart, GraduationCap, Briefcase, ChevronRight } from 'lucide-react';
import { getAllLayananAction } from '@/actions/layanan.action';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { desaInfo } from '@/data/mock/beranda';



export default function LayananPage() {
  const [layananData, setLayananData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLayanan = async () => {
      try {
        const { data, success } = await getAllLayananAction();
        if (success && data) setLayananData(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchLayanan();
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
            <span className="text-[#0f766e] font-semibold">Layanan Desa</span>
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="relative mx-auto max-w-6xl">
          <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
            Layanan Desa
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/90">
            Berbagai layanan publik yang kami sediakan untuk kemudahan dan kesejahteraan masyarakat
          </p>
        </div>
      </section>

      {/* Daftar Layanan */}
      <section className="w-full px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {loading ? (
              <div className="col-span-full py-12 text-center text-gray-500">Memuat data layanan...</div>
            ) : layananData.length > 0 ? (
              layananData.map((service) => {
                const content = (
                  <>
                    {service.gambar ? (
                      <img src={service.gambar} alt={service.title} className="h-12 w-12 object-contain mb-4 text-[#0f766e]" />
                    ) : (
                      <CheckCircle size={36} className="mb-4 text-[#0f766e]" />
                    )}
                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#0f766e]">{service.title}</h3>
                    <p className="text-gray-600 text-sm mb-4 leading-relaxed">{service.description}</p>
                  </>
                );

                if (service.link) {
                  return (
                    <Link key={service.id} href={service.link} className="group rounded-xl border border-gray-200 bg-white p-8 transition-all hover:shadow-lg hover:border-[#0f766e]">
                      {content}
                      <div className="mt-4 flex items-center gap-2 text-[#0f766e] font-bold text-sm">
                        Kunjungi Layanan <ChevronRight size={16} />
                      </div>
                    </Link>
                  );
                }

                return (
                  <div key={service.id} className="group rounded-xl border border-gray-200 bg-white p-8 transition-all hover:shadow-lg hover:border-[#0f766e]">
                    {content}
                  </div>
                );
              })
            ) : (
              <div className="col-span-full py-12 text-center text-gray-500">Belum ada layanan yang tersedia saat ini.</div>
            )}
          </div>
        </div>
      </section>

      {/* Prosedur Layanan */}
      <section className="w-full bg-gray-50 px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold text-gray-900 mb-12">Prosedur Umum Layanan</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              { step: 1, title: "Kunjungi Kantor", desc: "Datangi kantor keuchik dengan membawa dokumen yang diperlukan" },
              { step: 2, title: "Daftar", desc: "Lakukan pendaftaran dan isi formulir permohonan" },
              { step: 3, title: "Verifikasi", desc: "Tim desa melakukan verifikasi data dan persyaratan" },
              { step: 4, title: "Serah Terima", desc: "Ambil dokumen yang telah selesai di kantor desa" },
            ].map((item) => (
              <div key={item.step} className="rounded-xl border border-gray-200 bg-white p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0f766e] text-white font-bold">
                    {item.step}
                  </div>
                  <h3 className="font-bold text-gray-900">{item.title}</h3>
                </div>
                <p className="text-sm text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hubungi Kami */}
      <section className="w-full px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#084d48] p-8 sm:p-12 text-white text-center">
            <h2 className="text-3xl font-bold mb-4">Butuh Informasi Lebih Lanjut?</h2>
            <p className="text-white/90 mb-8 max-w-2xl mx-auto">
              Hubungi kantor desa kami untuk mendapatkan informasi lengkap tentang layanan dan persyaratan yang dibutuhkan.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <a href={`tel:${desaInfo.telepon}`} className="inline-flex items-center gap-2 bg-[#f59d31] hover:bg-[#f5a844] px-6 py-3 rounded-lg font-semibold transition-all">
                <Phone size={20} />
                Hubungi Kami
              </a>
              <a href={`mailto:${desaInfo.email}`} className="inline-flex items-center gap-2 border-2 border-white hover:bg-white/10 px-6 py-3 rounded-lg font-semibold transition-all">
                <Mail size={20} />
                Email
              </a>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
