'use client';

import { ThemeProvider } from 'next-themes';
// import { Script } from 'next/script'; // ถ้าจะใช้สคริปต์ให้ใช้ตัวนี้

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      {/* ห้ามใส่ <script> ... </script> ตรงๆ ในนี้ */}
      {children}
    </ThemeProvider>
  );
}