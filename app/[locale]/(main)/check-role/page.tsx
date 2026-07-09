'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { createBrowserClient } from '@supabase/ssr';
import { isAdminUser } from '@/lib/isAdmin';

export default function CheckRolePage() {
  const router = useRouter();
  const locale = useLocale();

  useEffect(() => {
    const checkUserRole = async () => {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // ดึงข้อมูลคนล็อกอิน
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        if (isAdminUser(user)) {
          // ถ้าเป็น Admin ถีบไปหน้าหลังบ้าน — ต้องเป็น subpage ที่มีจริง เพราะ
          // /admin เฉยๆ ไม่มี page.tsx (เคยพาไปเจอ 404 ตรงนี้มาแล้ว)
          router.replace(`/${locale}/admin/departments`);
        } else {
          // ถ้าเป็น User ธรรมดา ถีบไปหน้าแดชบอร์ดผู้ใช้
          router.replace(`/${locale}`);
        }
      } else {
        // ถ้าหลุดเข้ามาโดยไม่ล็อกอิน เตะกลับไปหน้า Login
        router.replace(`/${locale}/login`);
      }
    };

    checkUserRole();
  }, [locale, router]);

  // หน้านี้โชว์แค่แป๊บเดียวตอนกำลังโหลดแยกทาง
  return (
    <div className="!min-h-screen !flex !items-center !justify-center !bg-slate-50 dark:!bg-[#060913]">
      <div className="!text-center !animate-pulse">
        <div className="!text-4xl !mb-4">🎫</div>
        <h2 className="!text-xl !font-bold !text-slate-800 dark:!text-white">กำลังตรวจสอบสิทธิ์...</h2>
        <p className="!text-sm !text-slate-500 !mt-2">Checking your credentials</p>
      </div>
    </div>
  );
}