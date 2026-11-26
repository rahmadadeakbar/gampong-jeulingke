'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { 
  MapPin, 
  Phone, 
  Mail, 
  Clock, 
  ChevronRight, 
  ArrowUp, 
  MessageCircle,
  Building2,
  FileText,
  Compass
} from 'lucide-react';
import { desaInfo } from '@/data/mock/beranda';
import { getSystemConfigAction } from '@/actions/system.action';
import { systemDb } from '@/lib/systemDb';

export default function PublicFooter() {
  const [systemData, setSystemData] = useState<Record<string, any>>({});

  useEffect(() => {
    if (systemDb) {
      systemDb.local_data_system
        .get('system_config')
        .then((cached) => {
          if (cached && cached.data) {
            setSystemData(cached.data);
          }
        })
        .catch(() => {});
    }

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

  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const villageTitle = systemData['title']?.value || desaInfo.name || "Gampong Jeulingke";
  const villageSubtitle = systemData['subtitle']?.value || `Kecamatan ${desaInfo.kecamatan}, Kota ${desaInfo.kota}`;
  const villageAddress = systemData['alamat']?.value || "Jl. Cendana Utama No. 4, Jeulingke, Kec. Syiah Kuala, Kota Banda Aceh, 23114";
  const villagePhone = systemData['telepon']?.value || systemData['telp']?.value || desaInfo.telepon || "(0651) 8303024";
  const villageEmail = systemData['email']?.value || desaInfo.email || "admin@jeulingke.desa.id";
  const rawWhatsApp = systemData['whatsapp']?.value || "08126303024";
  const waNumber = rawWhatsApp.replace(/[^0-9]/g, '').replace(/^0/, '62');

  const navigationLinks = [
    { label: "Beranda", href: "/" },
    { label: "Profil Desa", href: "/profil-desa" },
    { label: "Struktur Pemerintahan", href: "/profil-desa#struktur" },
    { label: "Layanan Publik", href: "/layanan" },
    { label: "Berita & Agenda", href: "/berita" },
    { label: "Kontak", href: "/kontak" },
  ];

  return (
    <footer className="w-full bg-gradient-to-b from-[#064e3b] via-[#043d2e] to-[#022c22] text-white border-t-2 border-emerald-500/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        
        {/* 4 Kolom Sejajar (Clean Multi-Column Grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          
          {/* Kolom 1: Profil & Identitas */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-full p-1 shadow flex-shrink-0">
                <Image
                  src={systemData['logo']?.value || "/icons/icon-192x192.png"}
                  alt="Logo"
                  width={40}
                  height={40}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h3 className="font-bold text-base text-white leading-tight">{villageTitle}</h3>
                <p className="text-xs text-emerald-200/80">{villageSubtitle}</p>
              </div>
            </div>
            <p className="text-xs text-white/75 leading-relaxed">
              Portal informasi resmi dan layanan administrasi digital terpadu Gampong Jeulingke untuk pelayanan publik yang transparan dan berkualitas.
            </p>
            <a
              href={`https://wa.me/${waNumber}?text=Halo%20Admin%20Gampong%20Jeulingke`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-semibold transition-all shadow-sm"
            >
              <MessageCircle size={14} />
              <span>WhatsApp Warga</span>
            </a>
          </div>

          {/* Kolom 2: Navigasi Cepat */}
          <div>
            <h4 className="font-bold text-sm text-emerald-300 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Compass size={15} />
              Navigasi
            </h4>
            <ul className="space-y-1.5 text-xs text-white/80">
              {navigationLinks.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="group flex items-center gap-1.5 hover:text-white transition-colors">
                    <ChevronRight size={13} className="text-emerald-400 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Kolom 3: Jam Layanan Kantor */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-emerald-300 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Clock size={15} />
              Jam Pelayanan
            </h4>
            <div className="text-xs text-white/80 space-y-1.5 p-3 rounded-lg bg-white/5 border border-white/10">
              <div className="flex justify-between items-center">
                <span>Senin – Kamis:</span>
                <span className="font-semibold text-white">08:00 – 16:30</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Jumat:</span>
                <span className="font-semibold text-white">08:00 – 16:30</span>
              </div>
              <div className="pt-1.5 border-t border-white/10 flex justify-between items-center text-emerald-300 font-medium">
                <span>Layanan Online:</span>
                <span>24 Jam Nonstop</span>
              </div>
            </div>
            <Link
              href="/layanan"
              className="inline-flex items-center gap-1.5 text-xs text-emerald-300 hover:text-white transition-colors font-medium"
            >
              <FileText size={13} />
              <span>Layanan Surat Mandiri &rarr;</span>
            </Link>
          </div>

          {/* Kolom 4: Kontak & Alamat */}
          <div>
            <h4 className="font-bold text-sm text-emerald-300 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <MapPin size={15} />
              Kontak Kantor
            </h4>
            <ul className="space-y-2 text-xs text-white/80">
              <li className="flex items-start gap-2">
                <MapPin size={15} className="text-emerald-400 mt-0.5 flex-shrink-0" />
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(villageAddress)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors leading-relaxed"
                >
                  {villageAddress}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone size={14} className="text-emerald-400 flex-shrink-0" />
                <a href={`tel:${villagePhone.replace(/[^0-9+]/g, '')}`} className="hover:text-white transition-colors">
                  {villagePhone}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail size={14} className="text-emerald-400 flex-shrink-0" />
                <a href={`mailto:${villageEmail}`} className="hover:text-white transition-colors truncate">
                  {villageEmail}
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Baris Bawah: Hak Cipta & Tombol Kembali ke Atas */}
        <div className="mt-8 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/65">
          <p>
            &copy; {new Date().getFullYear()} <strong className="text-white font-medium">Pemerintah Gampong Jeulingke</strong>. Semua hak dilindungi.
          </p>
          <button
            onClick={scrollToTop}
            aria-label="Kembali ke atas"
            className="flex items-center gap-1.5 px-3 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-medium transition-all cursor-pointer"
          >
            <span>Atas</span>
            <ArrowUp size={13} />
          </button>
        </div>

      </div>
    </footer>
  );
}
