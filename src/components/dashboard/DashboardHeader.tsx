'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { User, LogOut, Home, ChevronDown } from 'lucide-react';
import { getSessionAction, logoutAction, getCurrentProfileAction } from '@/actions/auth.action';
import { getSystemConfigAction } from '@/actions/system.action';

interface UserInfo {
  email: string;
  role: string;
  name: string;
}

const getRoleLabel = (role: string) => {
  const labels: Record<string, string> = {
    administrator: 'Administrator',
    operator: 'Operator',
    'kepala-desa': 'Kepala Desa',
    'sekretaris-desa': 'Sekretaris Desa',
    'kaur-keuangan': 'Kaur Keuangan',
    'petugas-layanan': 'Petugas Layanan',
    warga: 'Warga',
  };
  return labels[role] || 'Warga';
};

const isRouteAllowed = (role: string, path: string): boolean => {
  if (role === 'administrator') return true;

  // Shared public & operational service routes accessible to authenticated users
  if (
    path.startsWith('/layanan') ||
    path.startsWith('/monitoring') ||
    path === '/' ||
    path.startsWith('/berita') ||
    path.startsWith('/agenda') ||
    path.startsWith('/galeri') ||
    path.startsWith('/profil-desa') ||
    path.startsWith('/kontak') ||
    path.startsWith('/tentang')
  ) {
    return true;
  }

  // Tandatangan TTE is exclusive to kepala-desa
  if (path.startsWith('/tandatangan')) {
    return role === 'kepala-desa';
  }

  // Own role dashboard and all subpages
  if (path.startsWith(`/${role}`)) {
    return true;
  }

  // Operator pages access matrix:
  if (path.startsWith('/operator')) {
    if (role === 'operator') return true;

    if (role === 'kepala-desa') {
      return (
        path.startsWith('/operator/data-dusun') ||
        path.startsWith('/operator/data-penduduk') ||
        path.startsWith('/operator/pejabat') ||
        path.startsWith('/operator/aset') ||
        path.startsWith('/operator/manajemen/laporan-keuangan') ||
        path.startsWith('/operator/kelembagaan') ||
        path.startsWith('/operator/berita') ||
        path.startsWith('/operator/galeri')
      );
    }

    if (role === 'sekretaris-desa') {
      return (
        path.startsWith('/operator/data-dusun') ||
        path.startsWith('/operator/data-penduduk') ||
        path.startsWith('/operator/pejabat') ||
        path.startsWith('/operator/aset') ||
        path.startsWith('/operator/buat-surat') ||
        path.startsWith('/operator/kelembagaan') ||
        path.startsWith('/operator/berita')
      );
    }

    if (role === 'kaur-keuangan') {
      return path.startsWith('/operator/manajemen/laporan-keuangan');
    }

    if (role === 'petugas-layanan') {
      return (
        path.startsWith('/operator/data-penduduk') ||
        path.startsWith('/operator/data-dusun') ||
        path.startsWith('/operator/buat-surat')
      );
    }

    return false;
  }

  return false;
};

export default function DashboardHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [systemData, setSystemData] = useState<Record<string, { value?: string } | undefined>>({});
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch system data
    getSystemConfigAction()
      .then(res => {
        if (res.success && res.data) {
          setSystemData(res.data);
        }
      })
      .catch(err => console.error(err));

    // Get user session
    const checkAuth = async () => {
      let activeRole = 'warga';
      let activeName = 'Pengguna';
      let activeEmail = '';

      // 1. Coba ambil profile asli dari server terlebih dahulu (single source of truth)
      try {
        const profRes = await getCurrentProfileAction();
        if (profRes.success && profRes.profile) {
          const profile = profRes.profile;
          activeRole = profile.role || 'warga';
          activeName = profile.staff?.nama || profile.penduduk?.nama || profile.role || 'Pengguna';
          activeEmail = profile.email || '';
          
          setUserInfo({
            email: activeEmail,
            role: activeRole,
            name: activeName,
          });

          // Perbarui local & session storage agar konsisten
          if (typeof window !== 'undefined') {
            localStorage.setItem('user_session', JSON.stringify({
              role: activeRole,
              email: activeEmail,
              name: activeName,
              userId: profile.user_id,
            }));
            sessionStorage.setItem('user_profile_meta', JSON.stringify({
              role: activeRole,
              nik: profile.penduduk?.nik || null,
              isKadus: Boolean(profile.isKadus),
              kadusDusunIds: profile.kadusDusunIds || [],
            }));
          }

          // Route Protection
          if (!isRouteAllowed(activeRole, pathname)) {
            router.push(`/${activeRole}`);
          }
          return;
        }
      } catch (err) {
        console.warn('[DashboardHeader] Server profile check fallback:', err);
      }

      // 2. Fallback: Cek Supabase session & local storage
      try {
        const res = await getSessionAction();
        if (res.success && res.session?.user) {
          const localData = typeof window !== 'undefined' ? localStorage.getItem('user_session') : null;
          const parsed = localData ? JSON.parse(localData) : {};
          activeRole = parsed.role || 'warga';
          activeEmail = res.session.user.email || parsed.email || '';
          activeName = res.session.user.user_metadata?.name || parsed.name || activeEmail || 'Pengguna';

          setUserInfo({
            email: activeEmail,
            role: activeRole,
            name: activeName,
          });

          // Route Protection
          if (!isRouteAllowed(activeRole, pathname)) {
            router.push(`/${activeRole}`);
          }
          return;
        }
      } catch (err) {
        console.warn('[DashboardHeader] Session check fallback:', err);
      }

      // 3. Fallback jika offline
      if (typeof window !== 'undefined') {
        const localData = localStorage.getItem('user_session');
        const isOfflineMode = !navigator.onLine;
        if (localData) {
          try {
            const parsed = JSON.parse(localData);
            if (parsed && parsed.role) {
              setUserInfo({
                email: parsed.email || '',
                role: parsed.role,
                name: parsed.name || parsed.email || 'Pengguna',
              });
              if (!isRouteAllowed(parsed.role, pathname)) {
                router.push(`/${parsed.role}`);
              }
              return;
            }
          } catch {}
        }

        if (!isOfflineMode) {
          localStorage.removeItem('user_session');
          sessionStorage.removeItem('user_profile_meta');
          router.push(`/login?redirect=${encodeURIComponent(pathname)}`);
        }
      }
    };
    checkAuth();
  }, [pathname]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    try {
      await logoutAction();
      localStorage.removeItem('user_session');
      sessionStorage.removeItem('user_profile_meta');
      setDropdownOpen(false);
      router.push('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const knownRoleSegments = ['administrator', 'operator', 'kepala-desa', 'sekretaris-desa', 'kaur-keuangan', 'petugas-layanan', 'warga'];
  const currentPathRole = knownRoleSegments.includes(pathname.split('/')[1]) ? pathname.split('/')[1] : 'warga';
  const displayRole = userInfo?.role || currentPathRole;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/95 backdrop-blur-lg">
      <div className="flex h-14 items-center justify-between px-4 sm:px-8 lg:px-12">
        {/* Left: Logo + Title */}
        <Link href={`/${displayRole}`} className="flex items-center gap-3">
          <Image
            src={systemData['logo']?.value || "https://bandaacehkota.go.id/assets/images/logo.png"}
            alt="Logo"
            width={32}
            height={32}
            className="h-8 w-8 object-contain"
          />
          <div>
            <h1 className="text-sm font-bold text-[#0f766e] leading-tight">
              {systemData['title']?.value || 'Gampong Digital'}
            </h1>
            <p className="text-[10px] text-gray-500 leading-tight">Dashboard {getRoleLabel(displayRole)}</p>
          </div>
        </Link>

        {/* Center: Home link */}


        {/* Right: User info */}
        {userInfo ? (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="inline-flex items-center gap-2.5 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 pl-3 pr-3 py-1.5 text-sm transition-all"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0f766e] text-white">
                <User size={14} />
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-sm font-semibold leading-tight text-gray-900 truncate max-w-[140px]">
                  {userInfo.name}
                </p>
                <p className="text-[10px] leading-tight text-gray-500">
                  {getRoleLabel(userInfo.role)}
                </p>
              </div>
              <ChevronDown size={14} className={`text-gray-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-gray-200 bg-white py-2 shadow-xl z-[60]">
                <div className="px-4 py-2.5 border-b border-gray-100">
                  <p className="text-sm font-semibold text-gray-900 truncate">{userInfo.name}</p>
                  <p className="text-xs text-gray-500 truncate">{userInfo.email}</p>
                </div>
                <button
                  onClick={() => router.push('/')}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-gray-500 hover:bg-gray-100 hover:text-[#0f766e] transition-colors"
                >
                  <Home size={16} />
                  Ke Halaman Publik
                </button>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut size={16} />
                  Keluar
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="h-7 w-28 rounded-lg bg-gray-100 animate-pulse" />
        )}
      </div>
    </header>
  );
}
