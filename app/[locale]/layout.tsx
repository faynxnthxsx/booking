// app/[locale]/layout.tsx
import '../globals.css';

import { Noto_Sans_Thai } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { Providers } from './Providers';

// ฟอนต์เดียวรองรับทั้งไทย/อังกฤษ ครอบคลุมน้ำหนักที่ใช้จริงในแอป (font-medium ถึง font-black)
const notoSansThai = Noto_Sans_Thai({
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-noto-thai',
  display: 'swap',
});

export default async function RootLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const messages = await getMessages();

  return (
    // 🟢 เติม suppressHydrationWarning ทั้งที่ html และ body
    <html lang={locale} className={notoSansThai.variable} suppressHydrationWarning>
      <body className="bg-slate-50 text-slate-900 dark:bg-[#060913] dark:text-white min-h-screen transition-colors duration-500" suppressHydrationWarning>
        <NextIntlClientProvider messages={messages} locale={locale}>
          <Providers>
            <main className="w-full min-h-screen">
              {children}
            </main>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}