import packageInfo from '../../package.json';

/**
 * Global Cache Versioning Configuration
 * 
 * Versi cache otomatis tersinkronisasi dengan:
 * 1. process.env.NEXT_PUBLIC_APP_VERSION (jika disetel di environment / CI/CD)
 * 2. package.json ("version") sebagai Single Source of Truth otomatis
 * 
 * Pengembang cukup mengubah versi di package.json atau environment variable
 * tanpa perlu mengubah file ini secara manual.
 */
export const APP_CACHE_VERSION: string = 
  process.env.NEXT_PUBLIC_APP_VERSION || packageInfo.version || '1.0.0';

/**
 * Helper untuk menyisipkan parameter versi cache (?v=...) ke URL aset statis
 */
export function withCacheVersion(url: string, version: string = APP_CACHE_VERSION): string {
  if (!url) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${version}`;
}
