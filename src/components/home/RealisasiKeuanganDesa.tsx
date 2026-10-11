'use client';

import { useState, useEffect } from 'react';
import { DollarSign, Download, FileText } from 'lucide-react';
import { getAllLaporanKeuanganAction } from '@/actions/keuangan.action';

export default function RealisasiKeuanganDesa() {
  const [laporan, setLaporan] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllLaporanKeuanganAction()
      .then(res => {
        if (res.success && res.data && res.data.length > 0) {
          setLaporan(res.data[0]);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <section className="w-full bg-white px-6 py-16 sm:px-8 sm:py-24 lg:px-12 border-t border-gray-100">
        <div className="mx-auto max-w-6xl text-center text-gray-500 animate-pulse">
          Memuat Data Keuangan Desa...
        </div>
      </section>
    );
  }

  if (!laporan) return null;

  return (
    <section className="w-full bg-white px-6 py-16 sm:px-8 sm:py-24 lg:px-12 border-t border-gray-100">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 text-center md:text-left md:flex md:items-end md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#0f766e]/10 px-4 py-2 mb-4">
              <DollarSign size={16} className="text-[#0f766e]" />
              <span className="text-sm font-semibold text-[#0f766e] uppercase">Transparansi Keuangan</span>
            </div>
            <h2 className="text-4xl font-bold text-gray-900 sm:text-5xl">Realisasi Keuangan Desa {laporan.seri}</h2>
            <p className="text-gray-600 mt-2 max-w-xl">Laporan terbaru terkait realisasi anggaran dan keuangan desa.</p>
          </div>
          <a 
            href={laporan.file}
            target="_blank"
            rel="noreferrer"
            className="mt-6 md:mt-0 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0f766e] to-[#1a8e88] hover:shadow-lg transition-all text-white px-6 py-3 font-semibold"
          >
            <Download size={18} />
            Unduh Dokumen
          </a>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-gray-50 rounded-2xl p-8 border border-gray-100">
              <FileText size={40} className="text-[#0f766e] mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">{laporan.title}</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                {laporan.description || "Tidak ada deskripsi tambahan untuk laporan ini."}
              </p>
              <div className="mt-6 pt-6 border-t border-gray-200">
                <p className="text-xs text-gray-500 font-medium">Diunggah pada: {new Date(laporan.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              </div>
            </div>
          </div>
          
          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-gray-200 overflow-hidden h-[600px] bg-gray-100 flex items-center justify-center">
              {laporan.file.endsWith('.pdf') ? (
                <iframe 
                  src={`https://docs.google.com/gview?url=${encodeURIComponent(laporan.file)}&embedded=true`} 
                  className="w-full h-full"
                  frameBorder="0"
                />
              ) : (
                <img src={laporan.file} alt="Preview Laporan" className="max-w-full max-h-full object-contain" />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
