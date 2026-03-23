import createMiddleware from 'next-intl/middleware';
import { NextRequest } from 'next/server';

const handleI18nRouting = createMiddleware({
  locales: ['en', 'th'],
  defaultLocale: 'th',
  localePrefix: 'always'
});

export default function proxy(request: NextRequest) {
  return handleI18nRouting(request);
}

export const config = {
  // Matcher ครอบคลุมหน้าแรก และหน้าภาษาทั้งหมด
  matcher: ['/', '/(th|en)/:path*', '/((?!api|_next|_vercel|.*\\..*).*)']
};