'use client';

import React from 'react';
import { User, Shield } from 'lucide-react';

interface Pejabat {
  id: string;
  slug: string;
  title: string;
  value: string;
  photo: string | null;
  urut?: number;
}

export default function StrukturPejabat({ data }: { data: Pejabat[] }) {
  if (!data || data.length === 0) return null;

  const keuchik = data.find(p => p.urut === 1);
  const sekdes = data.find(p => p.urut === 2);
  const kasis = data.filter(p => p.urut && p.urut >= 3 && p.urut <= 5).sort((a,b) => a.urut! - b.urut!);
  const kaurs = data.filter(p => p.urut && p.urut >= 6 && p.urut <= 7).sort((a,b) => a.urut! - b.urut!);
  const stafs = data.filter(p => p.urut && p.urut >= 8 && p.urut <= 9).sort((a,b) => a.urut! - b.urut!);
  const kaduses = data.filter(p => p.urut && p.urut >= 10 && p.urut <= 15).sort((a,b) => a.urut! - b.urut!);

  const renderCard = (pejabat: Pejabat | null, isTop: boolean = false, isStatic: boolean = false, staticTitle: string = "") => (
    <div className={`relative bg-white rounded-xl shadow-sm border p-4 flex flex-col items-center text-center w-full max-w-[200px] hover:shadow-md transition-shadow z-10 mx-auto ${isTop ? 'border-[#0f766e] shadow-md border-b-4' : 'border-gray-200'} ${isStatic ? 'bg-gray-100 justify-center h-full !bg-[#facc15]/20 !border-[#facc15]' : ''}`}>
      {!isStatic && pejabat ? (
        <>
          <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full mb-3 flex items-center justify-center overflow-hidden border-2 ${isTop ? 'border-[#0f766e]/20 bg-[#0f766e]/10 text-[#0f766e]' : 'border-gray-100 bg-gray-50 text-gray-400'}`}>
            {pejabat.photo ? (
              <img src={pejabat.photo} alt={pejabat.value} className="w-full h-full object-cover" />
            ) : (
              <User size={24} />
            )}
          </div>
          <h3 className="font-bold text-gray-900 text-sm sm:text-base mb-1 leading-tight">{pejabat.value || 'Belum Diisi'}</h3>
          <p className="text-[10px] sm:text-xs font-bold text-[#0f766e] uppercase tracking-wider">{pejabat.title}</p>
        </>
      ) : (
        <h3 className="font-bold text-gray-800 text-xs sm:text-sm">{staticTitle}</h3>
      )}
    </div>
  );

  return (
    <section className="py-20 bg-gray-50 overflow-x-hidden relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">Struktur Pemerintahan</h2>
          <p className="mt-2 text-gray-600 font-medium text-lg">Gampong Jeulingke</p>
        </div>
        
        {/* Wrapper Hierarki */}
        <div className="flex flex-col items-center gap-12 sm:gap-16">
          
          {/* Level 1: Keuchik */}
          <div className="w-full flex justify-center">
            {keuchik && renderCard(keuchik, true)}
          </div>

          {/* Level 2: Tuha Peut - Sekretaris - LPM */}
          <div className="w-full flex flex-wrap justify-center items-stretch gap-6 sm:gap-12 lg:gap-24">
            <div className="flex-1 flex justify-end">
              <div className="w-full max-w-[200px]">
                {renderCard(null, false, true, "TUHA PEUT GAMPONG")}
              </div>
            </div>
            
            <div className="flex-shrink-0">
              {sekdes && renderCard(sekdes)}
            </div>

            <div className="flex-1 flex justify-start">
              <div className="w-full max-w-[200px]">
                {renderCard(null, false, true, "LPM / LEMBAGA ADAT")}
              </div>
            </div>
          </div>

          {/* Level 3 & 4: Kasi (Kiri) dan Kaur+Staf (Kanan) */}
          <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8">
             {/* Kiri: Kasi (Seksi-seksi) */}
             <div className="flex flex-col items-center lg:items-end lg:pr-12 border-b lg:border-b-0 lg:border-r border-gray-200 pb-12 lg:pb-0">
                <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-6">Unsur Pelaksana Teknis</h4>
                <div className="flex flex-wrap justify-center lg:justify-end gap-6 w-full">
                  {kasis.map((kasi, i) => (
                    <div key={i}>{renderCard(kasi)}</div>
                  ))}
                </div>
             </div>

             {/* Kanan: Kaur & Staf (Unsur Sekretariat) */}
             <div className="flex flex-col items-center lg:items-start lg:pl-12">
                <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-6">Unsur Sekretariat</h4>
                <div className="flex flex-wrap justify-center lg:justify-start gap-12 w-full">
                  {kaurs.map((kaur, i) => (
                    <div key={i} className="flex flex-col gap-6">
                      {renderCard(kaur)}
                      {stafs[i] && (
                        <div className="relative flex flex-col items-center">
                          {/* Garis vertikal penghubung Kaur ke Staf (Opsional, hanya visual ringan) */}
                          <div className="w-px h-6 bg-gray-300 absolute -top-6"></div>
                          {renderCard(stafs[i])}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
             </div>
          </div>

          {/* Level 5: Kadus */}
          <div className="w-full mt-8 pt-12 border-t border-gray-200">
             <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-8 text-center">Unsur Pelaksana Kewilayahan (Kepala Dusun)</h4>
             <div className="flex flex-wrap justify-center gap-6">
               {kaduses.map((kadus, i) => (
                 <div key={i}>{renderCard(kadus)}</div>
               ))}
             </div>
          </div>

        </div>
      </div>
    </section>
  );
}
