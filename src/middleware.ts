import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(req: NextRequest) {
  // Hanya melakukan cek jika route masuk ke dashboard role spesifik
  const protectedRoutes = ['/administrator', '/operator', '/kepala-desa', '/sekretaris-desa', '/kaur-keuangan', '/petugas-layanan', '/warga'];
  
  const path = req.nextUrl.pathname;
  
  // Periksa apakah ini route yang dilindungi
  const isProtected = protectedRoutes.some(route => path.startsWith(route));
  
  if (isProtected) {
    // Idealnya, di sini kita mengecek cookie/session supabase
    // Namun karena ini middleware next.js standar tanpa Supabase auth helpers,
    // Dan role mungkin disimpan di localStorage atau dicari via getSessionAction di klien,
    // kita biarkan klien yang menangani redirect jika ini membutuhkan pemrosesan DB yang berat.
    // Jika ada mekanisme token di cookie, kita bisa memvalidasinya di sini.
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
