'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, Upload, CheckCircle, Home, LogOut, AlertCircle } from 'lucide-react';

interface MenuItem {
  label: string;
  href: string | null;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

const activeMenus: MenuGroup[] = [
  {
    title: "Permohonan",
    items: [
      { label: "Ajukan Surat", href: "/layanan/surat-keterangan" },
      { label: "Status Permohonan", href: "/layanan/surat-keterangan/status" },
    ],
  },
];

interface Request {
  id: string;
  name: string;
  nik: string;
  kk: string;
  phone: string;
  ktp: string | null;
  doc1: string | null;
  doc2: string | null;
  status: 'Masuk' | 'Diterima' | 'Ditolak' | 'Approved' | 'Selesai';
  date: string;
}

export default function SuratKeteranganWarga() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    nik: '',
    kk: '',
    phone: '',
    ktp: null as string | null,
    doc1: null as string | null,
    doc2: null as string | null,
  });

  const [requests, setRequests] = useState<Request[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  // Initialize from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('gampong_requests');
    if (saved) {
      try {
        setRequests(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse requests:', e);
      }
    }
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, field: 'ktp' | 'doc1' | 'doc2') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, [field]: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.ktp) {
      alert('File KTP wajib diunggah!');
      return;
    }

    setIsSubmitting(true);
    const newRequest: Request = {
      id: Math.random().toString(36).substr(2, 9),
      ...formData,
      status: 'Masuk',
      date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    };

    const updated = [newRequest, ...requests];
    setRequests(updated);
    localStorage.setItem('gampong_requests', JSON.stringify(updated));

    // Broadcast for admin/pimpinan if they are in other tabs
    window.dispatchEvent(new Event('storage'));

    setTimeout(() => {
      setIsSubmitting(false);
      setMessage('Permohonan Anda berhasil dikirim! Silakan pantau status permohonan melalui menu "Cek Status".');
      setFormData({ name: '', nik: '', kk: '', phone: '', ktp: null, doc1: null, doc2: null });
    }, 1500);
  };

  return (
    <main className="min-h-screen bg-gray-50 pb-20">
      {/* Page Title */}
      <div className="bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] px-6 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
              <Home size={24} className="text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white/80 uppercase tracking-[0.15em]">Portal Warga</p>
              <h1 className="text-3xl font-bold text-white sm:text-4xl">Ajukan Surat Keterangan</h1>
            </div>
          </div>
          <p className="text-white/90 max-w-2xl">Lengkapi formulir di bawah ini untuk mengajukan surat keterangan dari Gampong Jeulingke.</p>
        </div>
      </div>



      <section className="px-6 py-12 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-4xl">

          <div className="grid gap-8 lg:grid-cols-1">
            {/* Alert Section */}
            <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-8 shadow-sm text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-yellow-100 mb-6">
                <AlertCircle size={32} className="text-yellow-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Halaman Tidak Digunakan</h2>
              <p className="text-gray-600 mb-8 max-w-lg mx-auto">
                Halaman ini sudah tidak digunakan lagi. Pembuatan surat keterangan baru kini dilakukan secara dinamis melalui Portal Layanan Surat.
              </p>
              <Link 
                href="/layanan/surat"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0f766e] px-8 py-4 font-bold text-white shadow-lg transition-all hover:bg-[#084d48]"
              >
                Ke Halaman Layanan Surat <ChevronRight size={20} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}



