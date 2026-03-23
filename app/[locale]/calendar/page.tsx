// app/[locale]/calendar/page.tsx
import { getTranslations, getLocale } from 'next-intl/server';
import { prisma } from '@/lib/prisma';
import CalendarClient from './CalendarClient';

export default async function CalendarPage() {
  const t = await getTranslations('calendar'); // อย่าลืมเพิ่มใน JSON
  const locale = await getLocale();

  // 1. ดึงข้อมูลตรงจาก Prisma (รวม Equipment และ User มาให้จบใน Query เดียว)
  const approvedRequests = await prisma.borrowRequest.findMany({
    where: { status: 'APPROVED' },
    include: {
      equipment: true,
      user: true,
    },
  });

  // 2. แปลงข้อมูลให้พร้อมส่ง (Serialize) 
  // เพราะ Server Component ส่ง Date Object ตรงๆ ไป Client ไม่ได้ในบางกรณี
  const events = approvedRequests.map((req) => ({
    id: req.id,
    title: `${req.equipment.name} - ${req.user.name}`,
    start: req.startDate.toISOString(), // ส่งเป็น String ISO
    end: req.endDate.toISOString(),
    resource: {
      equipment: req.equipment.name,
      user: req.user.name,
      status: req.status,
    },
  }));

  return (
    <main className="min-h-screen bg-[#1a1f2e] p-8 text-white">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">Equipment Schedule</h1>
        
        {/* ส่งข้อมูลที่ดึงเสร็จแล้วไปให้ Client Component วาดปฏิทิน */}
        <CalendarClient initialEvents={events} locale={locale} />
      </div>
    </main>
  );
}