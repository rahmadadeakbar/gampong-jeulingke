import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';

/**
 * Utilitas untuk membersihkan tag HTML dari Rich Text Editor
 * menjadi format teks murni yang mendukung baris baru (newline) untuk MS Word.
 */
function cleanHtmlForDocx(html: string): string {
  if (!html) return '';
  let text = html;
  
  // 1. Ganti <br> dengan newline
  text = text.replace(/<br\s*[\/]?>/gi, '\n');
  
  // 2. Ganti penutup tag blok (seperti </div>, </p>, </li>) dengan newline
  text = text.replace(/<\/(div|p|li|h[1-6])>/gi, '\n');
  
  // 3. Hapus semua tag HTML yang tersisa
  text = text.replace(/<[^>]+>/g, '');
  
  // 4. Dekode karakter entitas HTML dasar
  text = text.replace(/&nbsp;/g, ' ');
  text = text.replace(/&amp;/g, '&');
  text = text.replace(/&lt;/g, '<');
  text = text.replace(/&gt;/g, '>');
  text = text.replace(/&quot;/g, '"');
  text = text.replace(/&#39;/g, "'");
  
  // 5. Rapikan newline ganda yang berlebihan (maksimal 2 baris berturut-turut)
  text = text.replace(/\n\s*\n/g, '\n\n');
  
  return text.trim();
}

/**
 * Mengonversi template dokumen MS Word (.docx) mentah dengan memasukkan data variabel.
 * @param surat_raw Bisa berupa URL string menuju file template, atau ArrayBuffer langsung.
 * @param data_row Object JSON berisi key-value untuk variabel yang akan di-substitusi.
 * @returns Buffer hasil dokumen yang sudah dirender.
 */
export async function convert_surat_raw(surat_raw: string | ArrayBuffer, data_row: Record<string, any>): Promise<Buffer> {
  let arrayBuffer: ArrayBuffer;
  
  if (typeof surat_raw === 'string') {
    let urlToFetch = surat_raw;
    // Fix Node 18+ IPv6 fetch issue with localhost
    if (urlToFetch.includes('localhost')) {
      urlToFetch = urlToFetch.replace('localhost', '127.0.0.1');
    }
    
    // Handle relative URLs for server-side fetch
    if (urlToFetch.startsWith('/')) {
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3011';
      urlToFetch = `${baseUrl}${urlToFetch}`;
    }
    
    try {
      const response = await fetch(urlToFetch);
      if (!response.ok) {
        throw new Error(`Failed to fetch template: ${response.statusText} (${response.status}) from URL: ${urlToFetch}`);
      }
      arrayBuffer = await response.arrayBuffer();
    } catch (e: any) {
      console.error(`Fetch template failed for URL: ${urlToFetch}`, e);
      throw e;
    }
  } else {
    arrayBuffer = surat_raw;
  }

  // Load the zip file
  const zip = new PizZip(arrayBuffer);

  // Initialize Docxtemplater
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: { start: '{{', end: '}}' },
    nullGetter: function () {
      return ""; // Replace missing tags with empty string
    },
  });

  // Bersihkan HTML dari input Rich Text Editor (seperti header & keterangan) menjadi teks murni ber-newline
  if (data_row.header && typeof data_row.header === 'string') {
    data_row.header = cleanHtmlForDocx(data_row.header);
  }
  if (data_row.keterangan && typeof data_row.keterangan === 'string') {
    data_row.keterangan = cleanHtmlForDocx(data_row.keterangan);
  }

  // Render the document (replace variables)
  doc.render(data_row);

  // Generate the updated document
  const buf = doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  });

  return buf;
}
