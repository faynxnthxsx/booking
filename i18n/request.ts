import { getRequestConfig } from 'next-intl/server';
import { notFound } from 'next/navigation';

export default getRequestConfig(async ({ requestLocale }) => {
  // 1. ใน Next.js 16 ค่า locale จะถูกส่งมาในชื่อ requestLocale และเป็น Promise
  const locale = await requestLocale;

  // 2. ตรวจสอบว่ามีค่า locale ไหม และอยู่ในลิสต์ที่เราตั้งไว้หรือเปล่า
  const locales = ['en', 'th'];
  if (!locale || !locales.includes(locale as any)) notFound();

  return {
    locale, // ส่งกลับไปเพื่อให้ระบบรู้ว่าตอนนี้ใช้ภาษาอะไร
    messages: (await import(`../messages/${locale}.json`)).default
  };
});