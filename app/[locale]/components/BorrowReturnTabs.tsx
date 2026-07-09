'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';

// แท็บสลับ "ยืมอุปกรณ์" / "คืนอุปกรณ์" ใช้ร่วมกันทั้งหน้า /request และ /return
// จะได้สลับไปมาได้ในคลิกเดียว ไม่ต้องหาเมนูใหม่
export default function BorrowReturnTabs({ active }: { active: 'borrow' | 'return' }) {
  const locale = useLocale();

  const tabClass = (isActive: boolean) =>
    `!px-5 !py-2.5 !rounded-lg !font-bold !text-sm !text-center !transition-all ${
      isActive
        ? '!bg-blue-600 !text-white !shadow-md'
        : '!bg-transparent !text-slate-500 dark:!text-slate-400 hover:!bg-slate-50 dark:hover:!bg-slate-800 hover:!text-slate-900 dark:hover:!text-white'
    }`;

  return (
    <div className="!inline-flex !items-center !gap-2 !p-1.5 !bg-white dark:!bg-[#15192b] !rounded-xl !border !border-slate-200 dark:!border-slate-800/80 !shadow-sm !w-full sm:!w-auto">
      <Link href={`/${locale}/request`} className={`!flex-1 sm:!flex-none ${tabClass(active === 'borrow')}`}>
        {locale === 'en' ? 'Borrow' : 'ยืมอุปกรณ์'}
      </Link>
      <Link href={`/${locale}/return`} className={`!flex-1 sm:!flex-none ${tabClass(active === 'return')}`}>
        {locale === 'en' ? 'Return' : 'คืนอุปกรณ์'}
      </Link>
    </div>
  );
}
