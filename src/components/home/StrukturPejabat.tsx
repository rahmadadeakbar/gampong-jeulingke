'use client';

import React, { useState, useRef } from 'react';
import Image from 'next/image';
import { 
  User, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Layers, 
  LayoutGrid, 
  Table as TableIcon,
  Shield, 
  Award, 
  ChevronRight,
  CheckCircle2,
  Building
} from 'lucide-react';

export interface Pejabat {
  id?: string;
  slug?: string;
  title: string;
  value: string;
  photo?: string | null;
  urut?: number;
  [key: string]: any;
}

const DEFAULT_PEJABAT: Pejabat[] = [
  { urut: 1, slug: 'keuchik', title: 'KEUCHIK GAMPONG JEULINGKE', value: 'H. ZULHAN HANAFIAH, S.Kom', photo: null },
  { urut: 2, slug: 'sekretaris', title: 'SEKRETARIS', value: 'MOCH. SYAUKI, SE, MM', photo: null },
  { urut: 3, slug: 'kasi-pemerintahan', title: 'KASI PEMERINTAHAN', value: 'MUHAMMAD IKBAL WIRZA', photo: null },
  { urut: 4, slug: 'kasi-kesejahteraan', title: 'KASI KESEJAHTERAAN', value: 'JANWAR, ST', photo: null },
  { urut: 5, slug: 'kasi-pelayanan', title: 'KASI PELAYANAN', value: 'SAHRUL AULIA R, A.Md', photo: null },
  { urut: 6, slug: 'kaur-keuangan', title: 'KAUR KEUANGAN', value: 'ALDI RIVANSYAH, S.Sos', photo: null },
  { urut: 7, slug: 'kaur-umum', title: 'KAUR UMUM', value: 'AINAL MARDIAH', photo: null },
  { urut: 8, slug: 'staf-keuangan', title: 'STAF', value: 'MALIKUN ULFA, SE', photo: null },
  { urut: 9, slug: 'staf-umum', title: 'STAF', value: 'ERFINA OKTA N.', photo: null },
  { urut: 10, slug: 'kadus-jeulingke-indah', title: 'KADUS JEULINGKE INDAH', value: 'RONALDI, SE', photo: null },
  { urut: 11, slug: 'kadus-ujong-krueng', title: 'KADUS UJONG KRUENG', value: 'EKKI PURNAMA, SE', photo: null },
  { urut: 12, slug: 'kadus-rawa-bakti', title: 'KADUS RAWA BAKTI', value: 'AZHARI Z, ST', photo: null },
  { urut: 13, slug: 'kadus-rajawali', title: 'KADUS RAJAWALI', value: 'H. SUDIRMAN', photo: null },
  { urut: 14, slug: 'kadus-lampoh-raya', title: 'KADUS LAMPOH RAYA', value: 'FAHRURRAZI', photo: null },
  { urut: 15, slug: 'kadus-rawa-sakti', title: 'KADUS RAWA SAKTI', value: 'MIRZA NANDA, S.PD', photo: null }
];

export default function StrukturPejabat({ data }: { data?: Pejabat[] }) {
  const [zoom, setZoom] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'diagram' | 'grid' | 'table'>('diagram');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const boardRef = useRef<HTMLDivElement>(null);

  // Merge data with verified names from Gambar 3 to GUARANTEE names always display
  const officialsList: Pejabat[] = DEFAULT_PEJABAT.map(def => {
    const found = data?.find(d => 
      (d.urut && d.urut === def.urut) || 
      (d.slug && d.slug === def.slug) ||
      (d.title && d.title.toLowerCase().replace(/[^a-z]/g, '').includes(def.title.toLowerCase().replace(/[^a-z]/g, '').slice(0, 8)))
    );

    // Guaranteed resolution of official's full name
    const resolvedName = (found?.value && String(found.value).trim().length > 0 && String(found.value).trim() !== 'Belum Diisi')
      ? String(found.value).trim()
      : (found?.nama && String(found.nama).trim().length > 0)
        ? String(found.nama).trim()
        : (found?.name && String(found.name).trim().length > 0)
          ? String(found.name).trim()
          : def.value;

    const resolvedTitle = (found?.title && String(found.title).trim().length > 0)
      ? String(found.title).trim()
      : def.title;

    return {
      ...def,
      ...(found || {}),
      value: resolvedName,
      title: resolvedTitle,
      photo: found?.photo || def.photo,
    };
  });

  const keuchik = officialsList.find(p => p.urut === 1) || DEFAULT_PEJABAT[0];
  const sekdes = officialsList.find(p => p.urut === 2) || DEFAULT_PEJABAT[1];
  const kasiPemerintahan = officialsList.find(p => p.urut === 3) || DEFAULT_PEJABAT[2];
  const kasiKesejahteraan = officialsList.find(p => p.urut === 4) || DEFAULT_PEJABAT[3];
  const kasiPelayanan = officialsList.find(p => p.urut === 5) || DEFAULT_PEJABAT[4];
  const kaurKeuangan = officialsList.find(p => p.urut === 6) || DEFAULT_PEJABAT[5];
  const kaurUmum = officialsList.find(p => p.urut === 7) || DEFAULT_PEJABAT[6];
  const stafKeuangan = officialsList.find(p => p.urut === 8) || DEFAULT_PEJABAT[7];
  const stafUmum = officialsList.find(p => p.urut === 9) || DEFAULT_PEJABAT[8];
  
  const kaduses = [
    officialsList.find(p => p.urut === 10) || DEFAULT_PEJABAT[9],
    officialsList.find(p => p.urut === 11) || DEFAULT_PEJABAT[10],
    officialsList.find(p => p.urut === 12) || DEFAULT_PEJABAT[11],
    officialsList.find(p => p.urut === 13) || DEFAULT_PEJABAT[12],
    officialsList.find(p => p.urut === 14) || DEFAULT_PEJABAT[13],
    officialsList.find(p => p.urut === 15) || DEFAULT_PEJABAT[14],
  ];

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.15, 1.6));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.15, 0.65));
  const handleResetZoom = () => setZoom(1);

  // Render individual official portrait photo card with prominently visible Name and Jabatan
  const renderOfficialCard = (pejabat: Pejabat, isKeuchik = false) => {
    const officialName = pejabat.value || 'Nama Pejabat';
    const officialTitle = pejabat.title || 'Jabatan';

    return (
      <div 
        className={`bg-white border-2 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 p-2 sm:p-2.5 flex flex-col items-center justify-between text-center select-none group ${
          isKeuchik 
            ? 'border-teal-700 shadow-md ring-2 ring-teal-600/30' 
            : 'border-slate-300 hover:border-teal-600'
        }`}
        style={{ width: '100%', height: '100%' }}
      >
        {/* Photo Container with Official Gold/Accent Corner Frame */}
        <div className="relative w-14 h-18 sm:w-16 sm:h-20 mb-1 flex-shrink-0">
          {/* Gold accent tag behind top-right of photo like in Gambar 3 */}
          <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-[#eab308] rounded-tr-sm -z-0 shadow-sm" />
          
          <div className="relative z-10 w-full h-full bg-slate-100 border border-slate-300 rounded overflow-hidden shadow-inner flex items-center justify-center">
            {pejabat.photo ? (
              <img 
                src={pejabat.photo} 
                alt={officialName} 
                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300" 
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-slate-100 to-slate-200 text-slate-400">
                <User size={24} className="text-slate-500 opacity-70" />
                <span className="text-[8px] text-slate-400 font-semibold mt-0.5">FOTO</span>
              </div>
            )}
          </div>
        </div>

        {/* Name & Position Block - Guaranteed prominently displayed */}
        <div className="w-full flex flex-col items-center justify-center flex-grow pt-0.5">
          {/* Official's Full Name (Bold, high-contrast black font) */}
          <div className="w-full bg-slate-50 rounded py-0.5 px-1 border border-slate-100">
            <h4 
              className="font-black text-slate-950 text-[11px] sm:text-[12px] leading-tight tracking-tight uppercase line-clamp-2"
              title={officialName}
            >
              {officialName}
            </h4>
          </div>

          {/* Position / Jabatan */}
          <p className={`font-extrabold text-[9px] sm:text-[10px] uppercase tracking-wider mt-1 leading-tight ${
            isKeuchik ? 'text-teal-800' : 'text-slate-600'
          }`}>
            {officialTitle}
          </p>
        </div>
      </div>
    );
  };

  return (
    <section id="struktur" className="py-16 sm:py-24 bg-gradient-to-b from-slate-50 via-slate-100/60 to-slate-50 relative overflow-hidden">
      
      {/* Decorative background ambient accents */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200/80 text-xs font-semibold uppercase tracking-wider mb-3">
            <Award size={14} className="text-teal-600" />
            <span>Pemerintahan Gampong</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Struktur Pemerintahan
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Bagan Organisasi dan Tata Kerja Pemerintah Gampong Jeulingke, Kecamatan Syiah Kuala, Kota Banda Aceh
          </p>

          {/* Interactive Toolbar: Mode Switcher & Zoom */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {/* View Mode Toggle */}
            <div className="inline-flex p-1 bg-slate-200/80 rounded-xl border border-slate-300 shadow-inner">
              <button
                onClick={() => setViewMode('diagram')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'diagram'
                    ? 'bg-white text-teal-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers size={14} />
                <span>Bagan Resmi (Sesuai Papan Kantor)</span>
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-teal-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid size={14} />
                <span>Tampilan Kartu</span>
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-teal-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TableIcon size={14} />
                <span>Daftar Nama Pejabat</span>
              </button>
            </div>

            {/* Diagram Controls (only visible in diagram mode) */}
            {viewMode === 'diagram' && (
              <div className="hidden sm:inline-flex items-center gap-1 px-2 py-1 bg-white rounded-xl border border-slate-300 shadow-sm">
                <button
                  onClick={handleZoomOut}
                  title="Perkecil Bagan"
                  aria-label="Perkecil"
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  <ZoomOut size={16} />
                </button>
                <span className="text-[11px] font-mono font-bold text-slate-700 px-1.5 min-w-[42px] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={handleZoomIn}
                  title="Perbesar Bagan"
                  aria-label="Perbesar"
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  <ZoomIn size={16} />
                </button>
                <button
                  onClick={handleResetZoom}
                  title="Reset Ukuran"
                  aria-label="Reset Ukuran"
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors ml-1 border-l border-slate-200 cursor-pointer"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* VIEW MODE 1: OFFICIAL FRAMED DIAGRAM (SESUAI GAMBAR 3 PAPAN STRUKTUR)    */}
        {/* ========================================================================= */}
        {viewMode === 'diagram' && (
          <div className="relative">
            {/* Mobile Scroll Hint Banner */}
            <div className="sm:hidden mb-2 text-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-teal-100/80 text-teal-900 rounded-full text-xs font-semibold">
                <span>&larr;</span> Geser ke samping untuk melihat seluruh bagan <span>&rarr;</span>
              </span>
            </div>

            {/* Aluminum Metallic Frame Wrapper (Matching the framed wall chart in Image 3) */}
            <div 
              ref={boardRef}
              className="w-full overflow-x-auto overflow-y-visible pb-6 rounded-2xl bg-gradient-to-br from-slate-200 via-slate-300 to-slate-200 p-2 sm:p-4 shadow-2xl border-4 sm:border-[8px] border-slate-300"
            >
              {/* Inner White Board Container */}
              <div 
                className="bg-white rounded-xl border border-slate-300 shadow-sm relative mx-auto transition-transform duration-200 origin-top"
                style={{ 
                  width: '1180px', 
                  minWidth: '1180px', 
                  height: '1130px',
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top center'
                }}
              >
                
                {/* 1. CHART HEADER (Exact replica of top of Gambar 3 with Logo Kemendes) */}
                <div className="absolute top-4 left-6 right-6 flex items-center justify-between border-b-2 border-slate-200 pb-3">
                  {/* Left: Lambang Daerah Kota Banda Aceh */}
                  <div className="flex items-center gap-3 w-48">
                    <div className="w-16 h-16 relative flex-shrink-0">
                      <Image
                        src="/icons/icon-192x192.png"
                        alt="Lambang Kota Banda Aceh"
                        width={64}
                        height={64}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </div>

                  {/* Center: Official Title */}
                  <div className="text-center flex-1">
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-wider uppercase leading-tight font-serif">
                      STRUKTUR PEMERINTAHAN
                    </h1>
                    <h2 className="text-xl sm:text-2xl font-black text-teal-800 tracking-widest uppercase leading-snug">
                      GAMPONG JEULINGKE
                    </h2>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">
                      Kecamatan Syiah Kuala &bull; Kota Banda Aceh
                    </p>
                  </div>

                  {/* Right: Logo Kementerian Desa (Kemendes) sesuai permintaan */}
                  <div className="flex items-center justify-end gap-3 w-48">
                    <div className="w-16 h-16 relative flex-shrink-0 flex items-center justify-center">
                      <img
                        src="https://kemendes.com/wp-content/uploads/2025/10/logo_kemendes.png"
                        alt="Logo Kementerian Desa"
                        width={64}
                        height={64}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = "/icons/logo-lpm.svg";
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* ============================================================= */}
                {/* 2. SVG CONNECTING LINES (Mathematical hierarchy matching Image 3) */}
                {/* ============================================================= */}
                <svg 
                  className="absolute inset-0 w-full h-full pointer-events-none z-0"
                  viewBox="0 0 1180 1130"
                >
                  {/* --- GARIS KOORDINASI (DASHED LINES) LEVEL 1 --- */}
                  {/* Tuha Peut to Keuchik: Horizontal dashed line at Y = 170 */}
                  <path 
                    d="M 175,195 L 175,170 L 500,170" 
                    fill="none" 
                    stroke="#1e293b" 
                    strokeWidth="2" 
                    strokeDasharray="5,4" 
                  />
                  {/* Keuchik to LPM / Lembaga Adat: Horizontal dashed line at Y = 170 */}
                  <path 
                    d="M 680,170 L 1005,170 L 1005,195" 
                    fill="none" 
                    stroke="#1e293b" 
                    strokeWidth="2" 
                    strokeDasharray="5,4" 
                  />

                  {/* --- GARIS KOMANDO / STRUKTURAL (SOLID LINES) --- */}
                  {/* Main Central Trunk: From bottom of Keuchik (590, 295) straight down to bottom Kadus rail (590, 860) */}
                  <line 
                    x1="590" y1="295" 
                    x2="590" y2="860" 
                    stroke="#1e293b" 
                    strokeWidth="2.5" 
                  />

                  {/* Branch to Sekretaris (To the Right): at Y = 340 */}
                  <line 
                    x1="590" y1="340" 
                    x2="780" y2="340" 
                    stroke="#1e293b" 
                    strokeWidth="2.5" 
                  />
                  <circle cx="590" cy="340" r="4.5" fill="#1e293b" />
                  <circle cx="780" cy="340" r="4" fill="#1e293b" />

                  {/* Lines under Sekretaris: from bottom (860, 460) drops to Y = 475 and splits to Kaur Keuangan (755) & Kaur Umum (965) */}
                  <line x1="860" y1="460" x2="860" y2="475" stroke="#1e293b" strokeWidth="2.5" />
                  <line x1="755" y1="475" x2="965" y2="475" stroke="#1e293b" strokeWidth="2.5" />
                  <circle cx="860" cy="475" r="4" fill="#1e293b" />

                  {/* Drops into Kaur Keuangan (755, 490) & Kaur Umum (965, 490) */}
                  <line x1="755" y1="475" x2="755" y2="490" stroke="#1e293b" strokeWidth="2.5" />
                  <line x1="965" y1="475" x2="965" y2="490" stroke="#1e293b" strokeWidth="2.5" />

                  {/* Line from Kaur Keuangan (755, 650) to Staf Keuangan (755, 680) */}
                  <line x1="755" y1="650" x2="755" y2="680" stroke="#1e293b" strokeWidth="2.5" />
                  <circle cx="755" cy="665" r="3.5" fill="#1e293b" />

                  {/* Line from Kaur Umum (965, 650) to Staf Umum (965, 680) */}
                  <line x1="965" y1="650" x2="965" y2="680" stroke="#1e293b" strokeWidth="2.5" />
                  <circle cx="965" cy="665" r="3.5" fill="#1e293b" />

                  {/* Branch to 3 KASIs (To the Left): Branches off central trunk at Y = 475 */}
                  <line x1="590" y1="475" x2="115" y2="475" stroke="#1e293b" strokeWidth="2.5" />
                  <circle cx="590" cy="475" r="4.5" fill="#1e293b" />

                  {/* Drops into Kasi Pemerintahan (115), Kasi Kesejahteraan (275), Kasi Pelayanan (435) */}
                  <line x1="115" y1="475" x2="115" y2="490" stroke="#1e293b" strokeWidth="2.5" />
                  <line x1="275" y1="475" x2="275" y2="490" stroke="#1e293b" strokeWidth="2.5" />
                  <line x1="435" y1="475" x2="435" y2="490" stroke="#1e293b" strokeWidth="2.5" />
                  <circle cx="115" cy="475" r="4" fill="#1e293b" />
                  <circle cx="275" cy="475" r="4" fill="#1e293b" />
                  <circle cx="435" cy="475" r="4" fill="#1e293b" />

                  {/* Horizontal Rail for 6 KEPALA DUSUN at bottom (Y = 860): Spans from 95 to 1085 */}
                  <line x1="95" y1="860" x2="1085" y2="860" stroke="#1e293b" strokeWidth="2.5" />
                  <circle cx="590" cy="860" r="5" fill="#1e293b" />

                  {/* Drops to each of the 6 Kadus cards (at Y = 880) */}
                  <line x1="95" y1="860" x2="95" y2="880" stroke="#1e293b" strokeWidth="2.5" />
                  <line x1="293" y1="860" x2="293" y2="880" stroke="#1e293b" strokeWidth="2.5" />
                  <line x1="491" y1="860" x2="491" y2="880" stroke="#1e293b" strokeWidth="2.5" />
                  <line x1="689" y1="860" x2="689" y2="880" stroke="#1e293b" strokeWidth="2.5" />
                  <line x1="887" y1="860" x2="887" y2="880" stroke="#1e293b" strokeWidth="2.5" />
                  <line x1="1085" y1="860" x2="1085" y2="880" stroke="#1e293b" strokeWidth="2.5" />

                  <circle cx="95" cy="860" r="4" fill="#1e293b" />
                  <circle cx="293" cy="860" r="4" fill="#1e293b" />
                  <circle cx="491" cy="860" r="4" fill="#1e293b" />
                  <circle cx="689" cy="860" r="4" fill="#1e293b" />
                  <circle cx="887" cy="860" r="4" fill="#1e293b" />
                  <circle cx="1085" cy="860" r="4" fill="#1e293b" />
                </svg>

                {/* ============================================================= */}
                {/* 3. HTML NODES / CARDS (Positioned to match Gambar 3 exactly) */}
                {/* ============================================================= */}
                
                {/* --- LEVEL 1: TOP ROW --- */}
                {/* TUHA PEUT GAMPONG (Solid Dark Box on Left) */}
                <div 
                  className="absolute z-10 flex flex-col justify-center items-center text-center p-3 rounded-lg bg-slate-900 text-white border-2 border-slate-700 shadow-md"
                  style={{ left: '90px', top: '195px', width: '170px', height: '80px' }}
                >
                  <h3 className="font-extrabold text-sm tracking-wider uppercase leading-snug">
                    TUHA PEUT<br />GAMPONG
                  </h3>
                  <span className="text-[9px] text-slate-300 font-semibold mt-0.5">Badan Legislasi Gampong</span>
                </div>

                {/* KEUCHIK GAMPONG JEULINGKE (Center Top) */}
                <div 
                  className="absolute z-10"
                  style={{ left: '500px', top: '125px', width: '180px', height: '170px' }}
                >
                  {renderOfficialCard(keuchik, true)}
                </div>

                {/* LPM / LEMBAGA ADAT (Solid Gold/Yellow Box on Right) */}
                <div 
                  className="absolute z-10 flex flex-col justify-center items-center text-center p-3 rounded-lg bg-[#eab308] text-slate-900 border-2 border-[#ca8a04] shadow-md"
                  style={{ left: '920px', top: '195px', width: '170px', height: '80px' }}
                >
                  <h3 className="font-extrabold text-sm tracking-wider uppercase leading-snug">
                    LPM / LEMBAGA<br />ADAT
                  </h3>
                  <span className="text-[9px] text-slate-800 font-semibold mt-0.5">Mitra Pemberdayaan</span>
                </div>

                {/* --- LEVEL 2 & 3: MIDDLE SECTION --- */}
                {/* SEKRETARIS (Right of trunk) */}
                <div 
                  className="absolute z-10"
                  style={{ left: '780px', top: '295px', width: '160px', height: '165px' }}
                >
                  {renderOfficialCard(sekdes)}
                </div>

                {/* 3 KASI (PELAKSANA TEKNIS) - In ONE HORIZONTAL ROW on the left */}
                {/* KASI PEMERINTAHAN */}
                <div 
                  className="absolute z-10"
                  style={{ left: '40px', top: '490px', width: '150px', height: '160px' }}
                >
                  {renderOfficialCard(kasiPemerintahan)}
                </div>

                {/* KASI KESEJAHTERAAN */}
                <div 
                  className="absolute z-10"
                  style={{ left: '200px', top: '490px', width: '150px', height: '160px' }}
                >
                  {renderOfficialCard(kasiKesejahteraan)}
                </div>

                {/* KASI PELAYANAN */}
                <div 
                  className="absolute z-10"
                  style={{ left: '360px', top: '490px', width: '150px', height: '160px' }}
                >
                  {renderOfficialCard(kasiPelayanan)}
                </div>

                {/* KAUR KEUANGAN & STAF KEUANGAN (Under Sekretaris, Left column) */}
                <div 
                  className="absolute z-10"
                  style={{ left: '680px', top: '490px', width: '150px', height: '160px' }}
                >
                  {renderOfficialCard(kaurKeuangan)}
                </div>

                <div 
                  className="absolute z-10"
                  style={{ left: '680px', top: '680px', width: '150px', height: '155px' }}
                >
                  {renderOfficialCard(stafKeuangan)}
                </div>

                {/* KAUR UMUM & STAF UMUM (Under Sekretaris, Right column) */}
                <div 
                  className="absolute z-10"
                  style={{ left: '890px', top: '490px', width: '150px', height: '160px' }}
                >
                  {renderOfficialCard(kaurUmum)}
                </div>

                <div 
                  className="absolute z-10"
                  style={{ left: '890px', top: '680px', width: '150px', height: '155px' }}
                >
                  {renderOfficialCard(stafUmum)}
                </div>

                {/* --- LEVEL 4: BOTTOM ROW (6 KEPALA DUSUN) --- */}
                {/* Kadus 1: Jeulingke Indah */}
                <div 
                  className="absolute z-10"
                  style={{ left: '20px', top: '880px', width: '150px', height: '160px' }}
                >
                  {renderOfficialCard(kaduses[0])}
                </div>

                {/* Kadus 2: Ujong Krueng */}
                <div 
                  className="absolute z-10"
                  style={{ left: '218px', top: '880px', width: '150px', height: '160px' }}
                >
                  {renderOfficialCard(kaduses[1])}
                </div>

                {/* Kadus 3: Rawa Bakti */}
                <div 
                  className="absolute z-10"
                  style={{ left: '416px', top: '880px', width: '150px', height: '160px' }}
                >
                  {renderOfficialCard(kaduses[2])}
                </div>

                {/* Kadus 4: Rajawali */}
                <div 
                  className="absolute z-10"
                  style={{ left: '614px', top: '880px', width: '150px', height: '160px' }}
                >
                  {renderOfficialCard(kaduses[3])}
                </div>

                {/* Kadus 5: Lampoh Raya */}
                <div 
                  className="absolute z-10"
                  style={{ left: '812px', top: '880px', width: '150px', height: '160px' }}
                >
                  {renderOfficialCard(kaduses[4])}
                </div>

                {/* Kadus 6: Rawa Sakti */}
                <div 
                  className="absolute z-10"
                  style={{ left: '1010px', top: '880px', width: '150px', height: '160px' }}
                >
                  {renderOfficialCard(kaduses[5])}
                </div>

                {/* --- CHART FOOTER / LEGEND --- */}
                <div className="absolute bottom-2 left-6 right-6 pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between text-[11px] text-slate-500">
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-0.5 bg-slate-800 inline-block"></span>
                      <span className="font-semibold text-slate-700">Garis Komando / Hirarkis</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-6 border-t-2 border-dashed border-slate-800 inline-block"></span>
                      <span className="font-semibold text-slate-700">Garis Koordinasi / Konsultatif</span>
                    </div>
                  </div>
                  <div className="font-medium">
                    Pemerintah Gampong Jeulingke &bull; Sumber: Papan Struktur Resmi Kantor Keuchik
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW MODE 2: RESPONSIVE CARDS VIEW (IDEAL FOR MOBILE BROWSING)           */}
        {/* ========================================================================= */}
        {viewMode === 'grid' && (
          <div className="space-y-12">
            
            {/* Filter Tabs for Categorized View */}
            <div className="flex flex-wrap items-center justify-center gap-2 pb-2">
              {[
                { id: 'all', label: 'Semua Pejabat' },
                { id: 'keuchik', label: 'Pimpinan & Lembaga' },
                { id: 'sekretariat', label: 'Unsur Sekretariat' },
                { id: 'teknis', label: 'Pelaksana Teknis (Kasi)' },
                { id: 'kewilayahan', label: 'Kepala Dusun (Kadus)' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activeCategory === tab.id
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Pimpinan & Lembaga */}
            {(activeCategory === 'all' || activeCategory === 'keuchik') && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Shield size={18} className="text-teal-700" />
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 uppercase tracking-wide">
                    Pimpinan & Lembaga Gampong
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Tuha Peut */}
                  <div className="rounded-xl bg-slate-900 text-white p-5 border border-slate-700 flex flex-col justify-center items-center text-center shadow-sm">
                    <h4 className="font-extrabold text-base tracking-wider uppercase">TUHA PEUT GAMPONG</h4>
                    <p className="text-xs text-slate-300 mt-1">Badan Permusyawaratan Gampong</p>
                    <span className="mt-3 px-2.5 py-1 rounded-full bg-slate-800 text-[11px] text-slate-300 border border-slate-700">
                      Garis Koordinasi
                    </span>
                  </div>

                  {/* Keuchik */}
                  <div className="rounded-xl bg-white p-4 border-2 border-teal-600 shadow-md flex flex-col items-center text-center">
                    <div className="relative w-24 h-28 mb-2 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
                      {keuchik.photo ? (
                        <img src={keuchik.photo} alt={keuchik.value} className="w-full h-full object-cover object-top" />
                      ) : (
                        <User size={36} className="text-slate-400" />
                      )}
                    </div>
                    <h4 className="font-extrabold text-slate-900 text-sm uppercase">{keuchik.value}</h4>
                    <p className="text-xs font-bold text-teal-700 uppercase tracking-wider mt-0.5">{keuchik.title}</p>
                    <span className="mt-2 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 text-[10px] font-semibold border border-teal-200">
                      Pimpinan Gampong
                    </span>
                  </div>

                  {/* LPM / Lembaga Adat */}
                  <div className="rounded-xl bg-[#eab308] text-slate-900 p-5 border border-[#ca8a04] flex flex-col justify-center items-center text-center shadow-sm">
                    <h4 className="font-extrabold text-base tracking-wider uppercase">LPM / LEMBAGA ADAT</h4>
                    <p className="text-xs text-slate-800 mt-1">Lembaga Pemberdayaan Masyarakat</p>
                    <span className="mt-3 px-2.5 py-1 rounded-full bg-amber-600/20 text-[11px] text-slate-900 font-medium border border-amber-600/30">
                      Mitra Kerja
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Unsur Sekretariat */}
            {(activeCategory === 'all' || activeCategory === 'sekretariat') && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <ChevronRight size={18} className="text-teal-700" />
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 uppercase tracking-wide">
                    Unsur Sekretariat (Tata Usaha & Keuangan)
                  </h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  {[sekdes, kaurKeuangan, stafKeuangan, kaurUmum, stafUmum].map((officer, idx) => (
                    <div key={idx} className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow">
                      <div className="w-16 h-20 sm:w-20 sm:h-24 mb-2 rounded bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                        {officer.photo ? (
                          <img src={officer.photo} alt={officer.value} className="w-full h-full object-cover object-top" />
                        ) : (
                          <User size={24} className="text-slate-400" />
                        )}
                      </div>
                      <h4 className="font-bold text-slate-900 text-xs uppercase line-clamp-2">{officer.value}</h4>
                      <p className="text-[10px] font-semibold text-teal-700 uppercase mt-0.5">{officer.title}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Unsur Pelaksana Teknis (Kasi) */}
            {(activeCategory === 'all' || activeCategory === 'teknis') && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <ChevronRight size={18} className="text-teal-700" />
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 uppercase tracking-wide">
                    Unsur Pelaksana Teknis (Kepala Seksi)
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[kasiPemerintahan, kasiKesejahteraan, kasiPelayanan].map((kasi, idx) => (
                    <div key={idx} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow">
                      <div className="w-20 h-24 mb-2 rounded bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                        {kasi.photo ? (
                          <img src={kasi.photo} alt={kasi.value} className="w-full h-full object-cover object-top" />
                        ) : (
                          <User size={28} className="text-slate-400" />
                        )}
                      </div>
                      <h4 className="font-bold text-slate-900 text-xs sm:text-sm uppercase">{kasi.value}</h4>
                      <p className="text-xs font-semibold text-teal-700 uppercase mt-0.5">{kasi.title}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Unsur Pelaksana Kewilayahan (Kadus) */}
            {(activeCategory === 'all' || activeCategory === 'kewilayahan') && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <ChevronRight size={18} className="text-teal-700" />
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 uppercase tracking-wide">
                    Unsur Pelaksana Kewilayahan (Kepala Dusun)
                  </h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {kaduses.map((kadus, idx) => (
                    <div key={idx} className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow">
                      <div className="w-16 h-20 sm:w-20 sm:h-24 mb-2 rounded bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                        {kadus.photo ? (
                          <img src={kadus.photo} alt={kadus.value} className="w-full h-full object-cover object-top" />
                        ) : (
                          <User size={24} className="text-slate-400" />
                        )}
                      </div>
                      <h4 className="font-bold text-slate-900 text-xs uppercase line-clamp-2">{kadus.value}</h4>
                      <p className="text-[10px] font-semibold text-teal-700 uppercase mt-0.5">{kadus.title}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW MODE 3: OFFICIAL TABLE LIST (LAMPIRAN NAMA & JABATAN PEJABAT)       */}
        {/* ========================================================================= */}
        {viewMode === 'table' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden">
            <div className="p-5 sm:p-6 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Building size={20} className="text-teal-400" />
                  Daftar Resmi Aparatur Pemerintah Gampong Jeulingke
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Kecamatan Syiah Kuala, Kota Banda Aceh &bull; Berdasarkan SK dan Bagan Resmi Kantor Keuchik
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-semibold w-fit">
                <CheckCircle2 size={14} />
                15 Pejabat + 2 Lembaga
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 text-slate-700 text-xs uppercase font-extrabold border-b border-slate-200">
                  <tr>
                    <th scope="col" className="px-4 py-3.5 w-14 text-center">No</th>
                    <th scope="col" className="px-6 py-3.5">Nama Pejabat / Lembaga</th>
                    <th scope="col" className="px-6 py-3.5">Jabatan Resmi</th>
                    <th scope="col" className="px-6 py-3.5">Unsur / Bidang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {/* Lembaga Tingkat Atas */}
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-500 text-center">-</td>
                    <td className="px-6 py-3.5 font-bold text-slate-900">TUHA PEUT GAMPONG</td>
                    <td className="px-6 py-3.5 text-teal-800 font-semibold">Badan Permusyawaratan Gampong</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-slate-900 text-white text-[11px] font-semibold">
                        Badan Legislasi / Koordinasi
                      </span>
                    </td>
                  </tr>

                  {/* Keuchik */}
                  <tr className="bg-teal-50/40 hover:bg-teal-50/70 transition-colors font-medium">
                    <td className="px-4 py-3.5 font-bold text-teal-900 text-center">1</td>
                    <td className="px-6 py-3.5 font-extrabold text-slate-900">{keuchik.value}</td>
                    <td className="px-6 py-3.5 text-teal-900 font-bold">{keuchik.title}</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-teal-100 text-teal-900 text-[11px] font-bold border border-teal-200">
                        Kepala Pemerintahan Gampong
                      </span>
                    </td>
                  </tr>

                  {/* LPM */}
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-500 text-center">-</td>
                    <td className="px-6 py-3.5 font-bold text-slate-900">LPM / LEMBAGA ADAT</td>
                    <td className="px-6 py-3.5 text-amber-800 font-semibold">Lembaga Pemberdayaan Masyarakat</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-semibold border border-amber-300">
                        Mitra Kerja / Koordinasi
                      </span>
                    </td>
                  </tr>

                  {/* 2. Sekretaris */}
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-500 text-center">2</td>
                    <td className="px-6 py-3.5 font-bold text-slate-900">{sekdes.value}</td>
                    <td className="px-6 py-3.5 text-teal-800 font-semibold">{sekdes.title}</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 text-[11px] font-semibold border border-slate-200">
                        Pimpinan Sekretariat
                      </span>
                    </td>
                  </tr>

                  {/* 3. Kasi Pemerintahan */}
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-500 text-center">3</td>
                    <td className="px-6 py-3.5 font-bold text-slate-900">{kasiPemerintahan.value}</td>
                    <td className="px-6 py-3.5 text-teal-800 font-semibold">{kasiPemerintahan.title}</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 text-[11px] font-semibold border border-blue-200">
                        Pelaksana Teknis
                      </span>
                    </td>
                  </tr>

                  {/* 4. Kasi Kesejahteraan */}
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-500 text-center">4</td>
                    <td className="px-6 py-3.5 font-bold text-slate-900">{kasiKesejahteraan.value}</td>
                    <td className="px-6 py-3.5 text-teal-800 font-semibold">{kasiKesejahteraan.title}</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 text-[11px] font-semibold border border-blue-200">
                        Pelaksana Teknis
                      </span>
                    </td>
                  </tr>

                  {/* 5. Kasi Pelayanan */}
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-500 text-center">5</td>
                    <td className="px-6 py-3.5 font-bold text-slate-900">{kasiPelayanan.value}</td>
                    <td className="px-6 py-3.5 text-teal-800 font-semibold">{kasiPelayanan.title}</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 text-[11px] font-semibold border border-blue-200">
                        Pelaksana Teknis
                      </span>
                    </td>
                  </tr>

                  {/* 6. Kaur Keuangan */}
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-500 text-center">6</td>
                    <td className="px-6 py-3.5 font-bold text-slate-900">{kaurKeuangan.value}</td>
                    <td className="px-6 py-3.5 text-teal-800 font-semibold">{kaurKeuangan.title}</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-semibold border border-emerald-200">
                        Unsur Sekretariat
                      </span>
                    </td>
                  </tr>

                  {/* 7. Kaur Umum */}
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-500 text-center">7</td>
                    <td className="px-6 py-3.5 font-bold text-slate-900">{kaurUmum.value}</td>
                    <td className="px-6 py-3.5 text-teal-800 font-semibold">{kaurUmum.title}</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-semibold border border-emerald-200">
                        Unsur Sekretariat
                      </span>
                    </td>
                  </tr>

                  {/* 8. Staf Keuangan */}
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-500 text-center">8</td>
                    <td className="px-6 py-3.5 font-bold text-slate-900">{stafKeuangan.value}</td>
                    <td className="px-6 py-3.5 text-teal-800 font-semibold">STAF KEUANGAN</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium border border-slate-200">
                        Staf Pelaksana
                      </span>
                    </td>
                  </tr>

                  {/* 9. Staf Umum */}
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-500 text-center">9</td>
                    <td className="px-6 py-3.5 font-bold text-slate-900">{stafUmum.value}</td>
                    <td className="px-6 py-3.5 text-teal-800 font-semibold">STAF UMUM</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium border border-slate-200">
                        Staf Pelaksana
                      </span>
                    </td>
                  </tr>

                  {/* 10 - 15 Kadus */}
                  {kaduses.map((kadus, i) => (
                    <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-slate-500 text-center">{10 + i}</td>
                      <td className="px-6 py-3.5 font-bold text-slate-900">{kadus.value}</td>
                      <td className="px-6 py-3.5 text-teal-800 font-semibold">{kadus.title}</td>
                      <td className="px-6 py-3.5">
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-[11px] font-semibold border border-amber-200">
                          Kepala Dusun (Kewilayahan)
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
