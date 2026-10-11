'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { User, LogOut, Home, ChevronDown } from 'lucide-react';
import { getSessionAction, logoutAction } from '@/actions/auth.action';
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

export default function DashboardHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [systemData, setSystemData] = useState<Record<string, any>>({});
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
      try {
        const res = await getSessionAction();
        if (res.success && res.session?.user) {
          const localData = localStorage.getItem('user_session');
          const parsed = localData ? JSON.parse(localData) : {};
          const userRole = parsed.role || 'warga';
          setUserInfo({
            email: res.session.user.email || '',
            role: userRole,
            name: res.session.user.user_metadata?.name || parsed.email || res.session.user.email || '',
          });

          // Route Protection
          const isLayanan = pathname.startsWith('/layanan');
          const isMonitoring = pathname.startsWith('/monitoring');
          if (userRole !== 'administrator' && !pathname.startsWith(`/${userRole}`) && !isLayanan && !isMonitoring) {
            router.push(`/${userRole}`);
          }
        } else {
          localStorage.removeItem('user_session');
          router.push(`/login?redirect=${pathname}`);
        }
      } catch {
        localStorage.removeItem('user_session');
        router.push(`/login?redirect=${pathname}`);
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
      setDropdownOpen(false);
      router.push('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/95 backdrop-blur-lg">
      <div className="flex h-14 items-center justify-between px-6 sm:px-8 lg:px-12">
        {/* Left: Logo + Title */}
        <Link href={`/${pathname.split('/')[1] || 'operator'}`} className="flex items-center gap-3">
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
            <p className="text-[10px] text-gray-500 leading-tight">Dashboard {getRoleLabel(userInfo?.role || 'operator')}</p>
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
