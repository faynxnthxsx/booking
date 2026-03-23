'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import Link from 'next/link';

export default function Navbar() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const toggleLocale = () => {
    const newLocale = locale === 'en' ? 'th' : 'en';
    const newPathname = pathname.replace(`/${locale}`, `/${newLocale}`);
    router.push(newPathname);
  };

  const navLinks = [
  { href: `/request`, label: t('request') },
  { href: `/track`, label: t('track') },
  { href: `/equipment`, label: t('equipment') },
  { href: `/return`, label: 'Return' },
  { href: `/profile`, label: t('profile') },
];

  return (
    <nav className="bg-dark-card border-b border-dark-light p-4 flex justify-between items-center sticky top-0 z-50">
      <Link href={`/${locale}`} className="text-xl font-bold text-accent-cyan hover:opacity-80">
        Equipment Booking
      </Link>

      <div className="flex items-center gap-6">
        {navLinks.map(link => (
          <Link
            key={link.href}
            href={link.href}
            className="text-white hover:text-accent-cyan transition text-sm"
          >
            {link.label}
          </Link>
        ))}

        <button
          onClick={toggleLocale}
          className="px-4 py-2 bg-accent-cyan text-dark-bg rounded font-bold hover:opacity-80 text-sm"
        >
          {locale === 'en' ? 'ไทย' : 'English'}
        </button>
      </div>
    </nav>
  );
}