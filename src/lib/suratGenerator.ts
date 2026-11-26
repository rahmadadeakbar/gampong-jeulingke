import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import ImageModule from 'docxtemplater-image-module-free';
import { supabaseAdmin } from '@/lib/supabase/admin';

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

export interface ConvertSuratOptions {
  includeSignature?: boolean;
}

/**
 * Mengonversi template dokumen MS Word (.docx) mentah dengan memasukkan data variabel.
 * @param surat_raw Bisa berupa URL string menuju file template, atau ArrayBuffer langsung.
 * @param data_row Object JSON berisi key-value untuk variabel yang akan di-substitusi.
 * @param options Opsi render dokumen, misal includeSignature untuk menyisipkan tanda tangan dari bucket jlke_data_surat (tandatangan.png) ke tag {{ttd}}.
 * @returns Buffer hasil dokumen yang sudah dirender.
 */
export async function convert_surat_raw(
  surat_raw: string | ArrayBuffer, 
  data_row: Record<string, any>,
  options?: ConvertSuratOptions
): Promise<Buffer> {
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

  const modules: any[] = [];
  const shouldIncludeSignature = options?.includeSignature ?? (data_row.includeSignature === true);

  if (shouldIncludeSignature) {
    let signatureBuffer: Buffer | null = null;
    const bucketName = 'jlke_data_surat';
    const fileName = 'tandatangan.png';

    try {
      // 1. Coba ambil dari public URL storage Supabase
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (supabaseUrl) {
        const publicUrl = `${supabaseUrl}/storage/v1/object/public/${bucketName}/${fileName}`;
        const res = await fetch(publicUrl);
        if (res.ok) {
          signatureBuffer = Buffer.from(await res.arrayBuffer());
        }
      }

      // 2. Fallback menggunakan Supabase Admin Client jika fetch public gagal
      if (!signatureBuffer) {
        const { data, error } = await supabaseAdmin.storage
          .from(bucketName)
          .download(fileName);
        if (!error && data) {
          signatureBuffer = Buffer.from(await data.arrayBuffer());
        }
      }
    } catch (err) {
      console.warn('[convert_surat_raw] Gagal mengunduh tandatangan.png dari bucket jlke_data_surat:', err);
    }

    if (signatureBuffer && signatureBuffer.length > 0) {
      let targetWidth = 150;
      let targetHeight = 75;

      try {
        const sharp = (await import('sharp')).default;
        const meta = await sharp(signatureBuffer).metadata();
        if (meta.width && meta.height) {
          const ratio = meta.width / meta.height;
          targetWidth = 150;
          targetHeight = Math.round(150 / ratio);
          // Batasi tinggi maksimum proporsional agar dokumen tetap rapi
          if (targetHeight > 100) {
            targetHeight = 100;
            targetWidth = Math.round(100 * ratio);
          }
        }
      } catch (err) {
        console.warn('[convert_surat_raw] Gagal membaca metadata ukuran gambar tanda tangan (menggunakan ukuran default):', err);
      }

      const imageOptions = {
        centered: false,
        getImage: () => signatureBuffer,
        getSize: () => [targetWidth, targetHeight],
        setParser: (tag: string) => {
          if (tag === 'ttd' || tag === '%ttd') {
            return {
              type: 'placeholder',
              value: 'ttd',
              module: 'open-xml-templating/docxtemplater-image-module',
              centered: false,
            };
          }
          return null;
        },
      };

      const imageModule = new ImageModule(imageOptions);
      modules.push(imageModule);
      data_row.ttd = 'signature';
    } else {
      // Jika berkas tanda tangan belum ada di bucket, kosongkan tag {{ttd}}
      data_row.ttd = '';
    }
  } else {
    // Jika tidak menyertakan tanda tangan (preview / draft), hapus tag {{ttd}} dengan string kosong
    data_row.ttd = '';
  }

  // Initialize Docxtemplater with ImageModule if available
  const doc = new Docxtemplater(zip, {
    modules: modules.length > 0 ? modules : undefined,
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

  // Render the document (replace variables & inject images)
  doc.render(data_row);

  // Generate the updated document
  const buf = doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  });

  return buf;
}
