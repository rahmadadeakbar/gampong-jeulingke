'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { getMenusByRole, activeMenus, type MenuGroup } from '@/lib/menus';
import { getCurrentProfileAction } from '@/actions/auth.action';

export default function DashboardNav() {
  const pathname = usePathname();
  const [menus, setMenus] = useState<MenuGroup[]>(activeMenus);
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.dropdown-container')) {
        setOpenGroup(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  useEffect(() => {
    async function loadRealSession() {
      try {
        const result = await getCurrentProfileAction();
        if (result.success && result.profile) {
          const role = result.profile.role || 'operator';
          const roleMenus = getMenusByRole(role);
          if (roleMenus.length > 0) {
            setMenus(roleMenus);
          }
        }
      } catch (error) {
        console.error('Failed to fetch real session menus:', error);
      }
    }
    
    loadRealSession();
  }, []);

  const basePath = `/${pathname.split('/')[1] || 'operator'}`;
  const isDashboard = pathname === basePath;

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <>
      {/* DESKTOP TOP NAVIGATION */}
      <nav className="hidden md:block sticky top-14 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-lg">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-1 py-3 -mx-2">
            <Link
              href={basePath}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap flex-shrink-0 ${
                isDashboard
                  ? 'text-[#0f766e] bg-[#0f766e]/10'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Dashboard
            </Link>
            {menus.map((menu) => {
              const isGroupActive = menu.items.some(
                (item) => item.href && pathname.startsWith(item.href)
              );
              const isOpen = openGroup === menu.title;

              return (
                <div key={menu.title} className="dropdown-container relative flex-shrink-0">
                  <button
                    onClick={() => setOpenGroup(isOpen ? null : menu.title)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap ${
                      isGroupActive
                        ? 'text-[#0f766e] bg-[#0f766e]/10'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {menu.title}
                    <svg
                      className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 14l-7 7m0 0l-7-7m7 7V3"
                      />
                    </svg>
                  </button>
                  <div className={`${isOpen ? 'block' : 'hidden'} absolute left-0 top-full mt-1 w-56 bg-white border border-gray-200 rounded-xl shadow-xl p-2 z-50`}>
                    {menu.items.map((item) => {
                      const Icon = item.icon;
                      if (item.href) {
                        const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                        return (
                          <Link
                            key={item.label}
                            href={item.href}
                            className={`flex items-center gap-3 w-full text-left px-4 py-3 text-sm rounded-lg font-medium transition-colors ${
                              isActive
                                ? 'bg-[#0f766e]/10 text-[#0f766e]'
                                : 'text-gray-700 hover:bg-[#0f766e]/10 hover:text-[#0f766e]'
                            }`}
                          >
                            {Icon && <Icon size={16} />}
                            {item.label}
                          </Link>
                        );
                      }
                      return (
                        <button
                          key={item.label}
                          className="flex items-center gap-3 w-full text-left px-4 py-3 text-sm text-gray-400 rounded-lg cursor-not-allowed"
                        >
                          {Icon && <Icon size={16} />}
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </nav>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-[100] bg-white border-t border-gray-200 pb-6 pt-1 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <div className="flex justify-around items-center h-14 w-full px-1 relative z-[100]">
          <Link href={basePath} onClick={() => setOpenGroup(null)} className={`flex-1 flex flex-col items-center justify-center h-full relative z-[100] cursor-pointer ${isDashboard ? 'text-[#0f766e]' : 'text-gray-500'}`}>
            <svg className="w-6 h-6 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
            <span className="text-[10px] font-medium truncate w-full text-center">Home</span>
          </Link>
          
          {menus.slice(0, 3).map((menu) => {
            const isGroupActive = menu.items.some((item) => item.href && pathname.startsWith(item.href));
            const isOpen = openGroup === menu.title;
            const Icon = menu.items[0]?.icon;

            return (
              <div key={menu.title} className="dropdown-container flex-1 h-full relative z-[100]">
                <button
                  onClick={() => setOpenGroup(isOpen ? null : menu.title)}
                  className={`relative z-[100] cursor-pointer flex flex-col items-center justify-center w-full h-full ${isGroupActive || isOpen ? 'text-[#0f766e]' : 'text-gray-500'}`}
                >
                  {Icon ? <Icon className="w-5 h-5 mb-1" /> : <svg className="w-5 h-5 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>}
                  <span className="text-[10px] font-medium truncate w-full text-center px-1">{menu.title}</span>
                </button>
                {/* Popup Menu */}
                {isOpen && (
                  <>
                    <div className="fixed inset-0 bg-black/20 z-40" onClick={() => setOpenGroup(null)} />
                    <div className="fixed bottom-[100px] left-1/2 -translate-x-1/2 w-[90vw] max-w-sm bg-white rounded-2xl shadow-2xl z-[150] overflow-hidden animate-in slide-in-from-bottom-2">
                      <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                        <h3 className="font-bold text-gray-900">{menu.title}</h3>
                      </div>
                      <div className="p-2 max-h-[60vh] overflow-y-auto">
                        {menu.items.map((item) => {
                          const ItemIcon = item.icon;
                          const isActive = item.href && (pathname === item.href || pathname.startsWith(item.href + '/'));
                          return item.href ? (
                            <Link key={item.label} href={item.href} onClick={() => setOpenGroup(null)} className={`flex items-center gap-3 px-4 py-3 rounded-xl mb-1 ${isActive ? 'bg-[#0f766e]/10 text-[#0f766e]' : 'text-gray-700 hover:bg-gray-50'}`}>
                              {ItemIcon && <ItemIcon size={18} />}
                              <span className="text-sm font-medium">{item.label}</span>
                            </Link>
                          ) : null;
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
          
          {menus.length > 3 && (
            <div className="dropdown-container flex-1 h-full relative z-[100]">
              <button
                onClick={() => setOpenGroup(openGroup === 'more' ? null : 'more')}
                className={`relative z-[100] cursor-pointer flex flex-col items-center justify-center w-full h-full ${openGroup === 'more' ? 'text-[#0f766e]' : 'text-gray-500'}`}
              >
                <svg className="w-5 h-5 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
                <span className="text-[10px] font-medium truncate w-full text-center px-1">Lainnya</span>
              </button>
              {openGroup === 'more' && (
                <>
                  <div className="fixed inset-0 bg-black/20 z-40" onClick={() => setOpenGroup(null)} />
                  <div className="fixed bottom-[100px] left-1/2 -translate-x-1/2 w-[90vw] max-w-sm bg-white rounded-2xl shadow-2xl z-[150] overflow-hidden animate-in slide-in-from-bottom-2">
                    <div className="p-4 border-b border-gray-100 bg-gray-50">
                      <h3 className="font-bold text-gray-900">Menu Lainnya</h3>
                    </div>
                    <div className="p-2 max-h-[60vh] overflow-y-auto">
                      {menus.slice(3).map((menu) => (
                        <div key={menu.title} className="mb-2 pb-2 border-b border-gray-100 last:border-0 last:mb-0 last:pb-0">
                          <div className="px-4 py-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{menu.title}</div>
                          {menu.items.map((item) => {
                            const ItemIcon = item.icon;
                            const isActive = item.href && (pathname === item.href || pathname.startsWith(item.href + '/'));
                            return item.href ? (
                              <Link key={item.label} href={item.href} onClick={() => setOpenGroup(null)} className={`flex items-center gap-3 px-4 py-3 rounded-xl mb-1 ${isActive ? 'bg-[#0f766e]/10 text-[#0f766e]' : 'text-gray-700 hover:bg-gray-50'}`}>
                                {ItemIcon && <ItemIcon size={18} />}
                                <span className="text-sm font-medium">{item.label}</span>
                              </Link>
                            ) : null;
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </nav>
    </>
  );
}
