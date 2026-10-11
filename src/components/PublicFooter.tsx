'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { MapPin, Phone, Mail } from 'lucide-react';
import { navigation, desaInfo } from '@/data/mock/beranda';
import { getSystemConfigAction } from '@/actions/system.action';

export default function PublicFooter() {
  const [systemData, setSystemData] = useState<Record<string, any>>({});

  useEffect(() => {
    getSystemConfigAction()
      .then(res => {
        if (res.success && res.data) {
          setSystemData(res.data);
        }
      })
      .catch(err => console.error(err));
  }, []);

  return (
    <footer className="w-full border-t border-gray-200 bg-gradient-to-b from-[#0f766e] to-[#084d48] px-6 py-12 sm:px-8 sm:py-16 lg:px-12 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <div>
            <h3 className="font-bold text-lg mb-4">{systemData['title']?.value || "Gampong Jeulingke"}</h3>
            <p className="text-white/80 leading-relaxed text-sm">
              {systemData['deskripsi']?.value || "Portal informasi resmi untuk menyediakan layanan publik yang transparan dan berkualitas."}
            </p>
          </div>
          <div>
            <h4 className="font-bold mb-4">Navigasi</h4>
            <ul className="space-y-2 text-sm text-white/80">
              {navigation.slice(0, 3).map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="flex items-center gap-2 hover:text-white transition-colors">
                    {item.icon && <item.icon size={14} />}
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-4">Kontak</h4>
            <ul className="space-y-2 text-sm text-white/80">
              <li className="flex items-start gap-2">
                <MapPin size={16} className="mt-0.5 flex-shrink-0" />
                <span>{systemData['alamat']?.value || desaInfo.alamat}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone size={16} />
                <span>{systemData['telp']?.value || desaInfo.telepon}</span>
                {systemData['whatsapp']?.value && (
                  <>
                    <span className="mx-1 text-white/40">|</span>
                    <a href={`https://wa.me/${systemData['whatsapp'].value.replace(/[^0-9]/g, '').replace(/^0/, '62')}`} target="_blank" rel="noreferrer" className="text-[#25D366] hover:text-white transition-colors">
                      WA: {systemData['whatsapp'].value}
                    </a>
                  </>
                )}
              </li>
              <li className="flex items-center gap-2">
                <Mail size={16} />
                <span>{systemData['email']?.value || desaInfo.email}</span>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-4">Info Lainnya</h4>
            <ul className="space-y-2 text-sm text-white/80">
              <li>{systemData['subtitle']?.value || desaInfo.kecamatan}</li>
              {systemData['website']?.value && <li>{systemData['website'].value}</li>}
              <li>Banda Aceh, 23115</li>
              <li>Aceh, Indonesia</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/20 pt-8 text-center text-sm text-white/75">
          <p>&copy; 2026 {systemData['title']?.value || desaInfo.fullName}. Semua hak dilindungi.</p>
          <p className="mt-2">Platform Gampong Digital - Transformasi Digital Desa Aceh</p>
        </div>
      </div>
    </footer>
  );
}
