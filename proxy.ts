import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { isAdminUser } from './lib/isAdmin';

const locales = ['en', 'th'];

const handleI18nRouting = createMiddleware({
  locales,
  defaultLocale: 'th',
  localePrefix: 'always'
});

export default async function proxy(request: NextRequest) {
  const response = handleI18nRouting(request);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return request.cookies.get(name)?.value; },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options });
          response.cookies.set({ name, value: '', ...options });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  // 🟢 สร้างบัตร VIP: ถ้า Role เป็น ADMIN "หรือ" อีเมลตรงกับของเรา ให้ถือว่าเป็นแอดมินทั้งหมด!
  const isAdmin = isAdminUser(user);

  const pathname = request.nextUrl.pathname;
  const locale = pathname.split('/')[1] || 'th'; 

  const isAuthPage = pathname.includes('/login');
  // 🟢 หน้าตั้งรหัสผ่านใหม่ต้องเข้าได้แม้ "ยังไม่ login" เพราะ Supabase recovery
  // link ฝัง token มาใน URL hash (#...) ซึ่ง server เห็นไม่ได้ ต้องรอฝั่ง client
  // ไปแลก token เป็น session เอง — ถ้า middleware เตะออกก่อน จะเข้าหน้านี้ไม่ได้เลย
  const isResetPasswordPage = pathname.includes('/reset-password');
  // 🟢 หน้านี้คือปลายทางที่ Google OAuth เด้งกลับมา (ทั้งเป็น full-page navigation
  // ไม่ใช่ client-side push) พร้อม ?code=... ที่ต้องให้ฝั่ง client แลกเป็น session
  // เอง ณ ตอนที่ request แรกมาถึง server ยังไม่มี cookie session เลย — ถ้า
  // middleware เตะกลับ /login ก่อน จะกลายเป็น "กด Google login แล้วเด้งกลับ
  // login วนไป" ทันที (เคยเป็นบั๊กจริง หลังเพิ่ม isProtectedPage = !isAuthPage)
  const isCheckRolePage = pathname.includes('/check-role');

  // 🟢 ทุกหน้าต้อง login ก่อนถึงจะเข้าได้ ยกเว้นหน้า login, หน้าตั้งรหัสผ่านใหม่,
  // และหน้า check-role (ต้องรอฝั่ง client แลก token/code เป็น session ก่อน)
  // (route ใต้ /api ถูกกันไว้แล้วใน matcher ด้านล่าง เลยไม่ต้องเช็คซ้ำตรงนี้)
  const isProtectedPage = !isAuthPage && !isResetPasswordPage && !isCheckRolePage;

  if (!user && isProtectedPage) {
    // 🟢 จำหน้าที่ตั้งใจจะไปไว้ใน ?next= เพื่อเด้งกลับมาที่เดิมได้หลัง login
    // (สำคัญมากสำหรับ flow สแกน QR ที่ยังไม่ได้ login — เดิมเตะไป /login เฉยๆ
    // แล้วหลุดปลายทางไปเลย ต้องมาเริ่มหาอุปกรณ์/คำขอใหม่เอง)
    const loginUrl = new URL(`/${locale}/login`, request.url);
    loginUrl.searchParams.set('next', pathname + request.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  if (user && isAuthPage) {
    // 🟢 ถ้ามาจากลิงก์ที่มี ?next= (เช่น เพิ่ง login เสร็จจากปลายทางที่ถูกเตะมา)
    // ให้กลับไปที่นั่นก่อน ไม่งั้นค่อย fallback ไปตามสิทธิ์ผู้ใช้แบบเดิม
    const next = request.nextUrl.searchParams.get('next');
    if (next && next.startsWith('/') && !next.startsWith('//')) {
      return NextResponse.redirect(new URL(next, request.url));
    }
    // 🟢 3. ถ้าเป็น Admin ให้เด้งไปหน้าตั้งค่าระบบแทน
    if (isAdmin) {
      return NextResponse.redirect(new URL(`/${locale}/admin/departments`, request.url));
    } else {
      return NextResponse.redirect(new URL(`/${locale}/equipment`, request.url));
    }
  }

  // 🟢 4. ยามตรวจบัตร VIP ตรงนี้! ถ้าเข้าหน้า admin แต่ไม่มีบัตร VIP (isAdmin = false) ค่อยเตะกลับ
  if (pathname.includes('/admin') && !isAdmin) {
    return NextResponse.redirect(new URL(`/${locale}/equipment`, request.url));
  }

  return response;
}

export const config = {
  matcher: ['/', '/(th|en)/:path*', '/((?!api|_next|_vercel|.*\\..*).*)']
};