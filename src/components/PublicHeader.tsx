'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { LogIn, User, LogOut, LayoutDashboard, ChevronDown, Menu, X } from 'lucide-react';
import { navigation, desaInfo } from '@/data/mock/beranda';
import { getSessionAction, logoutAction } from '@/actions/auth.action';
import { getSystemConfigAction } from '@/actions/system.action';
import { systemDb } from '@/lib/systemDb';

interface UserSession {
  email: string;
  role: string;
  name?: string;
}

export default function PublicHeader() {
  const router = useRouter();
  const [systemData, setSystemData] = useState<Record<string, any>>({});
  const [userSession, setUserSession] = useState<UserSession | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (systemDb) {
      systemDb.local_data_system
        .get('system_config')
        .then((cached) => {
          if (cached && cached.data) {
            setSystemData(cached.data);
          }
        })
        .catch(() => {});
    }

    if (typeof navigator === 'undefined' || navigator.onLine) {
      getSystemConfigAction()
        .then(res => {
          if (res.success && res.data) {
            setSystemData(res.data);
            if (systemDb) {
              systemDb.local_data_system.put({
                id: 'system_config',
                data: res.data,
                updated_at: new Date().toISOString()
              }).catch(() => {});
            }
          }
        })
        .catch(() => {});
    }
  }, []);

  // Check auth state
  useEffect(() => {
    const checkSession = async () => {
      // 1. Coba baca dari localStorage terlebih dahulu (tahan offline 0ms)
      const localData = typeof window !== 'undefined' ? localStorage.getItem('user_session') : null;
      if (localData) {
        try {
          const parsed = JSON.parse(localData);
          if (parsed && (parsed.email || parsed.role)) {
            setUserSession({
              email: parsed.email || '',
              role: parsed.role || 'warga',
              name: parsed.name || parsed.email || 'Pengguna',
            });
          }
        } catch { }
      }

      // 2. Jika online, verifikasi dengan Supabase
      if (typeof navigator === 'undefined' || navigator.onLine) {
        try {
          const res = await getSessionAction();
          if (res.success && res.session?.user) {
            const parsed = localData ? JSON.parse(localData) : {};
            setUserSession({
              email: res.session.user.email || '',
              role: parsed.role || 'warga',
              name: res.session.user.user_metadata?.name || parsed.name || parsed.email || res.session.user.email || 'Pengguna',
            });
          } else if (res.success && !res.session?.user) {
            setUserSession(null);
          }
        } catch {
          // offline / network error: pertahankan sesi lokal jika ada
        }
      }
    };

    checkSession();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logoutAction();
      localStorage.removeItem('user_session');
      sessionStorage.removeItem('user_profile_meta');
      setUserSession(null);
      setDropdownOpen(false);
      router.push('/');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const getDashboardRoute = () => {
    const routeMap: Record<string, string> = {
      administrator: '/administrator',
      operator: '/operator',
      'kepala-desa': '/kepala-desa',
      'sekretaris-desa': '/sekretaris-desa',
      'kaur-keuangan': '/kaur-keuangan',
      'petugas-layanan': '/petugas-layanan',
      warga: '/warga',
    };
    return routeMap[userSession?.role || 'warga'] || '/warga';
  };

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

  return (
    <header className="sticky top-0 z-40 w-full border-b border-gray-200 bg-white/80 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between px-6 sm:px-8 lg:px-12">
        <Link href="/" className="flex items-center gap-2 md:gap-3 flex-shrink-0">
          <Image
            src={systemData['logo']?.value || "https://bandaacehkota.go.id/assets/images/logo.png"}
            alt={systemData['title']?.value || desaInfo.name}
            width={40}
            height={40}
            className="h-8 w-8 md:h-10 md:w-10 object-contain"
            priority
          />
          <div className="min-w-0">
            <h1 className="text-sm md:text-lg font-bold text-[#0f766e] truncate leading-tight">{systemData['title']?.value || desaInfo.name}</h1>
            <p className="text-[10px] md:text-xs text-gray-600 truncate leading-tight">{systemData['subtitle']?.value || desaInfo.kecamatan}</p>
          </div>
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">
          {navigation.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-[#0f766e]"
            >
              {item.icon && <item.icon size={16} />}
              {item.label}
            </Link>
          ))}
          <a
            href="https://jeulingke.desa.id/"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 inline-flex items-center rounded-md border border-[#0f766e] px-3 py-1.5 text-sm font-medium text-[#0f766e] transition-colors hover:bg-[#0f766e] hover:text-white"
          >
            Web Lama
          </a>
        </nav>

        <div className="flex items-center gap-2 lg:gap-4">
          {userSession ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="group inline-flex items-center gap-2.5 rounded-lg bg-gradient-to-r from-[#0f766e] to-[#1a8e88] pl-3 pr-4 py-2 text-sm font-semibold text-white shadow-lg transition-all hover:shadow-xl hover:scale-105 active:scale-95"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20">
                  <User size={16} className="text-white" />
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-sm font-semibold leading-tight text-white truncate max-w-[120px]">
                    {userSession.name}
                  </p>
                  <p className="text-[10px] leading-tight text-white/70">
                    {getRoleLabel(userSession.role)}
                  </p>
                </div>
                <ChevronDown size={14} className={`text-white/70 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-gray-200 bg-white py-2 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200 z-50">
                  <div className="px-4 py-2.5 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-900 truncate">{userSession.name}</p>
                    <p className="text-xs text-gray-500 truncate">{userSession.email}</p>
                  </div>
                  <Link
                    href={getDashboardRoute()}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <LayoutDashboard size={16} className="text-[#0f766e]" />
                    Dashboard
                  </Link>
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
            <Link href="/login" className="group inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#0f766e] to-[#1a8e88] px-4 py-2 lg:px-5 lg:py-2.5 text-sm font-semibold text-white shadow-lg transition-all hover:shadow-xl hover:scale-105 active:scale-95">
              <span className="text-white font-semibold">Login</span>
              <LogIn size={18} className="text-white transition-transform group-hover:translate-x-1" />
            </Link>
          )}

          {/* Mobile Menu Toggle Button */}
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-gray-600 hover:text-[#0f766e] hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-gray-200 bg-white/95 backdrop-blur-md px-4 py-4 shadow-lg animate-in slide-in-from-top-2 z-40">
          <nav className="flex flex-col gap-2">
            {navigation.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-lg px-4 py-3 text-base font-medium text-gray-700 transition-colors hover:bg-[#0f766e]/10 hover:text-[#0f766e]"
              >
                {item.icon && <item.icon size={20} />}
                {item.label}
              </Link>
            ))}
            <div className="pt-2 mt-2 border-t border-gray-100">
              <a
                href="https://jeulingke.desa.id/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center rounded-lg border-2 border-[#0f766e] px-4 py-3 text-base font-bold text-[#0f766e] transition-colors hover:bg-[#0f766e] hover:text-white"
              >
                Web Lama
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

