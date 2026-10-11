'use client';

import Link from 'next/link';
import { MapPin, Phone, Mail, Globe, ChevronRight, Clock, Share2, Send, MessageCircle, Loader2 } from 'lucide-react';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';

import { useState, useEffect } from 'react';
import { jamKantor } from '@/data/mock/beranda';
import { getProfilDesaDataAction } from '@/actions/profildesa.action';

export default function KontakPage() {
  const [loading, setLoading] = useState(true);
  const [systemData, setSystemData] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    nama: '',
    email: '',
    telepon: '',
    subjek: '',
    pesan: ''
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { success, systemMap } = await getProfilDesaDataAction();
        if (success && systemMap) {
          const mappedSystem: Record<string, string> = {};
          Object.keys(systemMap).forEach(key => {
            mappedSystem[key] = systemMap[key]?.value || '';
          });
          setSystemData(mappedSystem);
        }
      } catch (e) {
        console.error("Gagal memuat kontak:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Format pesan untuk WhatsApp
    const waNumber = systemData['whatsapp'] || systemData['telp'] || "6281234567890"; // Nomor tujuan
    // bersihkan prefix 0 dan jadikan format internasional
    const cleanWaNumber = waNumber.replace(/[^0-9]/g, '').replace(/^0/, '62');

    const text = `Halo, saya ingin menghubungi Pemerintah Desa.
    
*Nama*: ${formData.nama}
*Email*: ${formData.email}
*No. Telepon*: ${formData.telepon}

*Subjek*: ${formData.subjek}

*Pesan*:
${formData.pesan}`;

    const waLink = `https://wa.me/${cleanWaNumber}?text=${encodeURIComponent(text)}`;
    window.open(waLink, '_blank');
  };

  return (
    <main className="w-full bg-white text-foreground">
      <PublicHeader />

      {/* Breadcrumb */}
      <section className="w-full border-b border-gray-200 bg-gray-50 px-6 py-4 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-2 text-sm">
            <Link href="/" className="text-gray-600 hover:text-[#0f766e]">Beranda</Link>
            <ChevronRight size={16} className="text-gray-400" />
            <span className="text-[#0f766e] font-semibold">Kontak</span>
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="relative mx-auto max-w-6xl">
          <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
            Hubungi Kami
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/90">
            Informasi kontak dan jam operasional kantor desa
          </p>
        </div>
      </section>

      {/* Informasi Kontak */}
      <section className="w-full px-6 py-16 sm:px-8 sm:py-24 lg:px-12 relative min-h-[300px]">
        {loading ? (
           <div className="absolute inset-0 flex justify-center items-center"><Loader2 className="animate-spin text-[#0f766e]" size={48} /></div>
        ) : (
          <div className="mx-auto max-w-6xl">
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-gray-200 bg-white p-8 text-center hover:shadow-lg transition-all flex flex-col justify-center">
                <div className="flex justify-center mb-4">
                  <MapPin size={32} className="text-[#0f766e]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Alamat</h3>
                <p className="text-gray-700 text-sm leading-relaxed" dangerouslySetInnerHTML={{__html: systemData['alamat'] || '-'}}></p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-8 text-center hover:shadow-lg transition-all flex flex-col justify-center">
                <div className="flex justify-center mb-4 gap-2">
                  <Phone size={24} className="text-[#0f766e]" />
                  <MessageCircle size={24} className="text-[#25D366]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Telepon & WA</h3>
                <div className="flex flex-col gap-3 text-sm">
                  <div>
                    <span className="text-gray-500 block text-xs">Kantor</span>
                    <a href={`tel:${systemData['telp']}`} className="text-[#0f766e] font-semibold hover:text-[#084d48]">
                      {systemData['telp'] || '-'}
                    </a>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-xs">WhatsApp</span>
                    <a href={`https://wa.me/${(systemData['whatsapp'] || '').replace(/[^0-9]/g, '').replace(/^0/, '62')}`} target="_blank" rel="noreferrer" className="text-[#25D366] font-semibold hover:text-[#128C7E]">
                      {systemData['whatsapp'] || '-'}
                    </a>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-8 text-center hover:shadow-lg transition-all flex flex-col justify-center">
                <div className="flex justify-center mb-4">
                  <Mail size={32} className="text-[#0f766e]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Email</h3>
                <a href={`mailto:${systemData['email']}`} className="text-[#0f766e] font-semibold hover:text-[#084d48] break-all text-sm">
                  {systemData['email'] || '-'}
                </a>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-8 text-center hover:shadow-lg transition-all flex flex-col justify-center">
                <div className="flex justify-center mb-4">
                  <Globe size={32} className="text-[#0f766e]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Website</h3>
                <p className="text-gray-700 text-sm break-all">{systemData['website'] || '-'}</p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Jam Operasional */}
      <section className="w-full bg-gray-50 px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Jam Operasional Kantor</h2>
          <div className="grid gap-6 md:grid-cols-3 max-w-2xl mx-auto">
            {jamKantor.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-gray-200 bg-white p-6 text-center">
                <Clock size={24} className="text-[#0f766e] mx-auto mb-3" />
                <h3 className="font-bold text-gray-900 mb-2">{item.hari}</h3>
                <p className={`text-sm ${item.jam === "Tutup" ? "text-red-600 font-semibold" : "text-[#0f766e] font-semibold"}`}>
                  {item.jam}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Form Kontak */}
      <section className="w-full px-6 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Kirim Pesan via WhatsApp</h2>
          <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
            <div>
              <label htmlFor="nama" className="block text-sm font-semibold text-gray-700 mb-2">
                Nama Lengkap
              </label>
              <input
                type="text"
                id="nama"
                required
                value={formData.nama}
                onChange={(e) => setFormData({...formData, nama: e.target.value})}
                placeholder="Masukkan nama Anda"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                id="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                placeholder="Masukkan email Anda"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
              />
            </div>

            <div>
              <label htmlFor="telepon" className="block text-sm font-semibold text-gray-700 mb-2">
                Telepon
              </label>
              <input
                type="tel"
                id="telepon"
                required
                value={formData.telepon}
                onChange={(e) => setFormData({...formData, telepon: e.target.value})}
                placeholder="Masukkan nomor telepon"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
              />
            </div>

            <div>
              <label htmlFor="subjek" className="block text-sm font-semibold text-gray-700 mb-2">
                Subjek
              </label>
              <input
                type="text"
                id="subjek"
                required
                value={formData.subjek}
                onChange={(e) => setFormData({...formData, subjek: e.target.value})}
                placeholder="Masukkan subjek pesan"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
              />
            </div>

            <div>
              <label htmlFor="pesan" className="block text-sm font-semibold text-gray-700 mb-2">
                Pesan
              </label>
              <textarea
                id="pesan"
                rows={5}
                required
                value={formData.pesan}
                onChange={(e) => setFormData({...formData, pesan: e.target.value})}
                placeholder="Masukkan pesan Anda"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#0f766e] resize-none"
              />
            </div>

            <button
              type="submit"
              className="flex justify-center items-center gap-2 w-full rounded-lg bg-[#25D366] px-6 py-3 font-semibold text-white transition-all hover:bg-[#128C7E]"
            >
              <MessageCircle size={20} className="text-white" />
              Kirim ke WhatsApp
            </button>
          </form>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
