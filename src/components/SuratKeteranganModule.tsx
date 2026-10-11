'use client';

import { useState, useEffect } from 'react';
import { FileText, Upload, CheckCircle, Clock, AlertCircle, Trash2 } from 'lucide-react';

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

interface SuratKeteranganModuleProps {
  showForm?: boolean;
  showStatus?: boolean;
}

export default function SuratKeteranganModule({ showForm = true, showStatus = true }: SuratKeteranganModuleProps) {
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
      setMessage('Permohonan Anda berhasil dikirim! Silakan pantau status di bawah ini.');
      setFormData({ name: '', nik: '', kk: '', phone: '', ktp: null, doc1: null, doc2: null });
    }, 1500);
  };

  return (
    <div className="space-y-8">
      {/* Form Section */}
      {showForm && (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
          <h3 className="text-xl font-bold text-gray-900 mb-6">Ajukan Surat Keterangan</h3>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Nama Lengkap</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  placeholder="Masukkan nama lengkap"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-[#0f766e] focus:outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">NIK (Sesuai KTP)</label>
                <input 
                  required
                  type="text" 
                  value={formData.nik}
                  onChange={e => setFormData({...formData, nik: e.target.value})}
                  placeholder="Masukkan 16 digit NIK"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-[#0f766e] focus:outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Nomor Kartu Keluarga</label>
                <input 
                  required
                  type="text" 
                  value={formData.kk}
                  onChange={e => setFormData({...formData, kk: e.target.value})}
                  placeholder="Masukkan nomor KK"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-[#0f766e] focus:outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Nomor HP / WhatsApp</label>
                <input 
                  required
                  type="tel" 
                  value={formData.phone}
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                  placeholder="E.g. 08123456789"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-[#0f766e] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-gray-100">
              <h3 className="font-bold text-gray-900 border-l-4 border-[#0f766e] pl-3">Dokumen Pendukung</h3>
              
              <div className="grid gap-4 md:grid-cols-3">
                {/* KTP - Mandatory */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-600 uppercase">Foto KTP (Wajib)</label>
                  <div className={`relative h-32 w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center transition-colors ${formData.ktp ? 'bg-green-50 border-green-300' : 'bg-gray-50 border-gray-300 hover:border-[#0f766e]'}`}>
                    {formData.ktp ? (
                      <div className="text-center p-2">
                        <CheckCircle size={24} className="text-green-600 mx-auto mb-1" />
                        <p className="text-[10px] text-green-700 truncate max-w-full">Berhasil dipilih</p>
                        <button type="button" onClick={() => setFormData({...formData, ktp: null})} className="mt-2 text-[10px] font-bold text-red-500 hover:underline">Ganti</button>
                      </div>
                    ) : (
                      <>
                        <Upload size={20} className="text-gray-400 mb-2" />
                        <p className="text-[10px] text-gray-500 text-center px-4">Klik untuk upload KTP</p>
                      </>
                    )}
                    <input type="file" accept="image/*,.pdf" onChange={e => handleFileUpload(e, 'ktp')} className="absolute inset-0 opacity-0 cursor-pointer" />
                  </div>
                </div>

                {/* Doc 1 - Optional */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-600 uppercase">Lampiran 1 (Opsional)</label>
                  <div className={`relative h-32 w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center transition-colors ${formData.doc1 ? 'bg-blue-50 border-blue-300' : 'bg-gray-50 border-gray-300 hover:border-[#0f766e]'}`}>
                    {formData.doc1 ? (
                      <div className="text-center p-2">
                        <CheckCircle size={24} className="text-blue-600 mx-auto mb-1" />
                        <p className="text-[10px] text-blue-700 truncate max-w-full">Berhasil dipilih</p>
                        <button type="button" onClick={() => setFormData({...formData, doc1: null})} className="mt-2 text-[10px] font-bold text-red-500 hover:underline">Ganti</button>
                      </div>
                    ) : (
                      <>
                        <Upload size={20} className="text-gray-400 mb-2" />
                        <p className="text-[10px] text-gray-500 text-center px-4">Klik untuk upload</p>
                      </>
                    )}
                    <input type="file" accept="image/*,.pdf" onChange={e => handleFileUpload(e, 'doc1')} className="absolute inset-0 opacity-0 cursor-pointer" />
                  </div>
                </div>

                {/* Doc 2 - Optional */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-600 uppercase">Lampiran 2 (Opsional)</label>
                  <div className={`relative h-32 w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center transition-colors ${formData.doc2 ? 'bg-blue-50 border-blue-300' : 'bg-gray-50 border-gray-300 hover:border-[#0f766e]'}`}>
                    {formData.doc2 ? (
                      <div className="text-center p-2">
                        <CheckCircle size={24} className="text-blue-600 mx-auto mb-1" />
                        <p className="text-[10px] text-blue-700 truncate max-w-full">Berhasil dipilih</p>
                        <button type="button" onClick={() => setFormData({...formData, doc2: null})} className="mt-2 text-[10px] font-bold text-red-500 hover:underline">Ganti</button>
                      </div>
                    ) : (
                      <>
                        <Upload size={20} className="text-gray-400 mb-2" />
                        <p className="text-[10px] text-gray-500 text-center px-4">Klik untuk upload</p>
                      </>
                    )}
                    <input type="file" accept="image/*,.pdf" onChange={e => handleFileUpload(e, 'doc2')} className="absolute inset-0 opacity-0 cursor-pointer" />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4">
              <button 
                disabled={isSubmitting}
                type="submit" 
                className="w-full rounded-xl bg-[#0f766e] py-4 font-bold text-white shadow-lg transition-all hover:bg-[#084d48] disabled:bg-gray-400"
              >
                {isSubmitting ? 'Sedang Mengirim...' : 'Kirim Permohonan Surat'}
              </button>
              {message && <p className="mt-3 text-center text-sm font-semibold text-green-600">{message}</p>}
            </div>
          </form>
        </div>
      )}

      {/* Status Tracking Section */}
      {showStatus && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-gray-900">Riwayat & Status Permohonan</h3>
            <div className="text-xs text-gray-500 flex items-center gap-1">
              <Clock size={14} /> Update otomatis (Demo Mode)
            </div>
          </div>
          
          <div className="grid gap-4">
            {requests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 bg-white">
                <FileText size={48} className="mx-auto mb-4 opacity-20" />
                <p>Anda belum pernah mengajukan surat keterangan.</p>
              </div>
            ) : (
              requests.map((req) => (
                <div key={req.id} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:shadow-md">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="h-12 w-12 rounded-full bg-[#0f766e]/10 flex items-center justify-center text-[#0f766e] flex-shrink-0">
                        <FileText size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">Surat Keterangan - {req.name}</h3>
                        <p className="text-xs text-gray-500">ID: {req.id} • Diajukan: {req.date}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded text-gray-600">NIK: {req.nik}</span>
                          <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded text-gray-600">KK: {req.kk}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end gap-2">
                      <StatusBadge status={req.status} />
                      {req.status === 'Selesai' && (
                        <button className="text-xs font-bold text-[#0f766e] hover:underline flex items-center gap-1">
                          Pelayanan Selesai
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    'Masuk': 'bg-blue-100 text-blue-700',
    'Diterima': 'bg-yellow-100 text-yellow-700',
    'Ditolak': 'bg-red-100 text-red-700',
    'Approved': 'bg-purple-100 text-purple-700',
    'Selesai': 'bg-green-100 text-green-700',
  };

  const icons: Record<string, React.ReactNode> = {
    'Masuk': <Clock size={12} />,
    'Diterima': <AlertCircle size={12} />,
    'Ditolak': <Trash2 size={12} />,
    'Approved': <CheckCircle size={12} />,
    'Selesai': <CheckCircle size={12} />,
  };

  const label: Record<string, string> = {
    'Masuk': 'Verifikasi Admin',
    'Diterima': 'Menunggu Approval Pimpinan',
    'Ditolak': 'Permohonan Ditolak',
    'Approved': 'Tanda Tangan Offline',
    'Selesai': 'Selesai & Sesuai',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${styles[status]}`}>
      {icons[status]}
      {label[status]}
    </span>
  );
}
