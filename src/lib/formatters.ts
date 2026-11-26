/**
 * Utility helpers untuk formatting data teks & tanggal
 */

/**
 * Membersihkan tag HTML dari teks kaya (WYSIWYG/Jodit) untuk dijadikan ringkasan/cuplikan kartu
 */
export function stripHtml(html?: string | null): string {
  if (!html) return '';
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Format tanggal standar Indonesia (contoh: 29 Oktober 2026)
 */
export function formatDateIndonesian(dateStr?: string | null): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Format tanggal agenda desa (menangani format YYYY-MM-DD maupun teks bebas)
 */
export function formatAgendaDate(dateStr?: string | null): string {
  if (!dateStr) return 'Tanggal belum ditentukan';
  
  // Jika sudah dalam format nama bulan Indonesia (misal: "15 Oktober 2026"), kembalikan langsung
  if (/[a-zA-Z]/.test(dateStr) && !dateStr.includes('T') && !dateStr.includes('Z')) {
    return dateStr;
  }

  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  return dateStr;
}

/**
 * Cek apakah tanggal agenda masih akan datang (upcoming) atau sudah lewat (past)
 */
export function isAgendaUpcoming(dateStr?: string | null): boolean {
  if (!dateStr) return true;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return true;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d >= today;
}

/**
 * Cek apakah agenda berstatus dipublikasikan (tampil di beranda & halaman publik)
 */
export function isAgendaPublished(item?: {
  is_published?: boolean | null;
  status?: string | null;
  deskripsi?: string | null;
} | null): boolean {
  if (!item) return false;
  if (item.is_published === false) return false;
  if (item.status === 'unpublished' || item.status === 'internal') return false;
  if (typeof item.deskripsi === 'string' && item.deskripsi.includes('[AGENDA_STATUS:unpublished]')) return false;
  return true;
}

/**
 * Membersihkan metadata internal status dari deskripsi agenda
 */
export function cleanAgendaDescription(deskripsi?: string | null): string {
  if (!deskripsi) return '';
  return deskripsi.replace(/<!--\s*\[AGENDA_STATUS:[^\]]+\]\s*-->/gi, '').trim();
}

/**
 * Mendapatkan detail status publikasi agenda untuk badge UI
 */
export function getAgendaPublishInfo(item?: {
  is_published?: boolean | null;
  status?: string | null;
  deskripsi?: string | null;
} | null): {
  isPublished: boolean;
  label: string;
  badgeClass: string;
  dotColor: string;
} {
  const published = isAgendaPublished(item);
  if (published) {
    return {
      isPublished: true,
      label: 'Publik (Beranda)',
      badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      dotColor: 'bg-emerald-500',
    };
  }
  return {
    isPublished: false,
    label: 'Internal (Khusus Perangkat)',
    badgeClass: 'bg-amber-50 text-amber-700 border border-amber-200',
    dotColor: 'bg-amber-500',
  };
}
