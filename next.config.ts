import createNextIntlPlugin from 'next-intl/plugin';

// ชี้ไปที่บ้านใหม่ของไฟล์ i18n
const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // ใส่ config อื่นๆ ของคุณตรงนี้ (ถ้ามี)
};

export default withNextIntl(nextConfig);