'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import { isAdminUser } from '@/lib/isAdmin';

// 🟢 1. กำหนด Type ให้ชัดเจน
type NavLink = {
  href: string;
  label: string;
  icon: string;
  isProfile?: boolean;
};

export default function Navbar() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [initial, setInitial] = useState('U');

  // 🟢 2. State สำหรับตรวจสอบว่าเป็น Admin หรือไม่
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const fallbackName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'User';
        setInitial(fallbackName.charAt(0).toUpperCase());

        let googleImage = user.user_metadata?.avatar_url || user.user_metadata?.picture;
        if (googleImage && googleImage.length > 1000) {
          googleImage = null;
        }

        const safeAvatarUrl = googleImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(fallbackName)}&background=0D8ABC&color=fff&size=128&bold=true`;
        setAvatarUrl(safeAvatarUrl);

        // 🟢 3. ให้สิทธิ์ Admin
        setIsAdmin(isAdminUser(user));
      }
    };
    getUser();
  }, []);

  // 🟢 4. เมนูสำหรับผู้ใช้งานทั่วไป
  const baseNavLinks: NavLink[] = [
    { href: `/${locale}`, label: t('dashboard'), icon: '📊' },
    { href: `/${locale}/equipment`, label: t('equipment'), icon: '💻' },
    { href: `/${locale}/request`, label: t('request'), icon: '📝' },
    { href: `/${locale}/track`, label: t('track'), icon: '🔍' },
  ];

  // 🟢 5. เมนู Admin (เพิ่มให้ 3 ปุ่มเลย!)
  const navLinks: NavLink[] = isAdmin
    ? [
        ...baseNavLinks,
        // ปุ่มไปหน้า จัดการอุปกรณ์
        { href: `/${locale}/admin/equipment`, label: t('manageEquipment'), icon: '📦' },
        // ปุ่มไปหน้า อนุมัติคำขอยืม
        { href: `/${locale}/admin/requests`, label: t('manageRequests'), icon: '📋' },
        // ปุ่มไปหน้า จัดการแผนก
        { href: `/${locale}/admin/departments`, label: t('manageDepartments'), icon: '⚙️' },

        { href: `/${locale}/profile`, label: t('profile'), icon: '👤', isProfile: true }
      ]
    : [
        ...baseNavLinks,
        { href: `/${locale}/profile`, label: t('profile'), icon: '👤', isProfile: true }
      ];

  return (
    <>
      {/* 🖥️ 1. Desktop Navbar */}
      <nav className="hidden md:flex bg-white/90 dark:bg-[#0b101e]/90 backdrop-blur-xl border-b border-slate-200 dark:border-white/5 px-12 py-7 justify-between items-center sticky top-0 z-50 shadow-sm dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)] transition-colors duration-300">

        <Link href={`/${locale}`} className="text-3xl font-black text-slate-900 dark:text-white hover:opacity-80 flex items-center gap-2 tracking-tighter group transition-all">
          <span className="text-blue-500 dark:text-[#00d9ff] dark:drop-shadow-[0_0_8px_rgba(0,217,255,0.8)] group-hover:rotate-12 transition-transform text-4xl">⚡</span>
          Asset<span className="text-blue-500 dark:text-[#00d9ff]">Terminal</span>
        </Link>

        <div className="flex items-center gap-6 lg:gap-10">
          {navLinks.map(link => {
            const isActive = link.href === `/${locale}` ? pathname === `/${locale}` : pathname.includes(link.href);

            if (link.isProfile) {
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative flex items-center justify-center p-1.5 rounded-full transition-all duration-300 ml-4
                    ${isActive
                      ? 'bg-blue-100 dark:bg-blue-500/20 border border-blue-200 dark:border-blue-500/30'
                      : 'bg-transparent border border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                >
                  <div className={`w-10 h-10 rounded-full overflow-hidden border-[3px] transition-all ${isActive ? 'border-blue-500 dark:border-[#00d9ff] shadow-md dark:shadow-[0_0_10px_rgba(0,217,255,0.3)]' : 'border-slate-200 dark:border-slate-700'}`}>
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={link.label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <span className="w-full h-full flex items-center justify-center text-lg bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold">{initial}</span>
                    )}
                  </div>
                </Link>
              );
            }

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-[14px] lg:text-[15px] font-bold transition-all duration-300 relative py-2 ${isActive ? 'text-blue-600 dark:text-[#00d9ff]' : 'text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white'} ${link.href.includes('admin') ? 'text-amber-600 dark:text-amber-500' : ''}`}
              >
                {link.label}
                {isActive && (
                  <span className={`absolute -bottom-[30px] left-0 w-full h-[4px] rounded-t-md ${link.href.includes('admin') ? 'bg-amber-600 dark:bg-amber-500 dark:drop-shadow-[0_0_6px_rgba(245,158,11,1)]' : 'bg-blue-600 dark:bg-[#00d9ff] dark:drop-shadow-[0_0_6px_rgba(0,217,255,1)]'}`}></span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* 📱 2. Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-[#0b101e]/95 backdrop-blur-xl border-t border-slate-200 dark:border-white/5 z-50 flex items-center justify-around p-2 pb-6 shadow-[0_-10px_20px_rgba(0,0,0,0.05)] dark:shadow-[0_-10px_40px_rgba(0,0,0,0.8)] transition-colors duration-300 overflow-x-auto no-scrollbar">
        {navLinks.map(link => {
          const isActive = link.href === `/${locale}` ? pathname === `/${locale}` : pathname.includes(link.href);

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-col items-center gap-1.5 p-2 min-w-[60px] transition-all duration-300 ${isActive ? 'text-blue-600 dark:text-[#00d9ff] -translate-y-2' : 'text-slate-400 dark:text-gray-500 hover:text-slate-700 dark:hover:text-gray-300'}`}
            >
              {link.isProfile ? (
                <div className={`w-8 h-8 rounded-full overflow-hidden border-2 transition-all ${isActive ? 'border-blue-500 dark:border-[#00d9ff] shadow-lg dark:shadow-[0_0_15px_rgba(0,217,255,0.5)] scale-110' : 'border-slate-200 dark:border-slate-700'}`}>
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={link.label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    <span className="w-full h-full flex items-center justify-center text-sm bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold">{initial}</span>
                  )}
                </div>
              ) : (
                <>
                  <span className={`text-xl transition-all duration-300 ${isActive ? 'dark:drop-shadow-[0_0_10px_rgba(0,217,255,0.8)] scale-110' : ''}`}>{link.icon}</span>
                  <span className={`text-[9px] font-black uppercase tracking-tighter ${isActive ? 'opacity-100' : 'opacity-70'} ${link.href.includes('admin') ? 'text-amber-600 dark:text-amber-500' : ''}`}>{link.label}</span>
                </>
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
