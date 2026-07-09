'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { createBrowserClient } from '@supabase/ssr';
import { isAdminUser } from '@/lib/isAdmin';

function CheckRoleLoading() {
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

function CheckRoleContent() {
  const router = useRouter();
  const locale = useLocale();
  const searchParams = useSearchParams();

  useEffect(() => {
    const checkUserRole = async () => {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // ดึงข้อมูลคนล็อกอิน
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        // 🟢 ถ้ามาจากลิงก์ที่มี ?next= (เช่น สแกน QR ตั๋วคืน/ยืมตอนยังไม่ login
        // แล้วผ่าน Google OAuth มา check-role นี้) ให้กลับไปที่นั่นก่อน
        const rawNext = searchParams.get('next');
        const next = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : null;

        if (next) {
          router.replace(next);
        } else if (isAdminUser(user)) {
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
  }, [locale, router, searchParams]);

  // หน้านี้โชว์แค่แป๊บเดียวตอนกำลังโหลดแยกทาง
  return <CheckRoleLoading />;
}

export default function CheckRolePage() {
  return (
    <Suspense fallback={<CheckRoleLoading />}>
      <CheckRoleContent />
    </Suspense>
  );
}