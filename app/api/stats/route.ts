import { NextResponse } from 'next/server'
import { subMonths, startOfMonth, endOfMonth, format } from 'date-fns'
import { createSupabaseServerClient } from '@/lib/supabase-server'

// GET: สถิติภาพรวมสำหรับหน้า dashboard (อ่านจาก Supabase ทั้งหมด)
export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();

    // ต้อง login ก่อนถึงจะเห็นสถิติภาพรวม (ไม่ต้องเป็น admin — แค่ล็อกอินก็พอ)
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ดึงคำขอยืมทั้งหมด พร้อมชื่ออุปกรณ์ (join equipment.title)
    const { data: requests, error: reqError } = await supabase
      .from('requests')
      .select('equipment_id, status, borrow_date, equipment ( title )');
    if (reqError) throw reqError;

    // ดึงอุปกรณ์ทั้งหมดพร้อมสถานะ (ใช้ทั้งนับรวมและแยกตามสถานะ)
    const { data: equipmentRows, error: eqError } = await supabase
      .from('equipment')
      .select('status');
    if (eqError) throw eqError;

    const rows = requests ?? [];
    const eqRows = equipmentRows ?? [];

    // จัดอันดับอุปกรณ์ที่ถูกยืมบ่อยที่สุด (top 5)
    const countByEquipment = new Map<string, { name: string; count: number }>();
    for (const r of rows) {
      const key = r.equipment_id ?? 'unknown';
      const name = (r.equipment as { title?: string } | null)?.title ?? 'Unknown';
      const entry = countByEquipment.get(key) ?? { name, count: 0 };
      entry.count += 1;
      countByEquipment.set(key, entry);
    }
    const topEquipment = Array.from(countByEquipment.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // นับตามสถานะคำขอ
    const pending = rows.filter((r) => r.status === 'PENDING').length;
    const approved = rows.filter((r) => r.status === 'APPROVED').length;
    const returned = rows.filter((r) => r.status === 'RETURNED').length;

    // นับอุปกรณ์แยกตามสถานะ
    const totalEquipment = eqRows.length;
    const available = eqRows.filter((e) => e.status === 'AVAILABLE').length;
    const maintenance = eqRows.filter((e) => e.status === 'MAINTENANCE').length;
    const inUse = totalEquipment - available - maintenance;

    // แนวโน้ม 6 เดือนล่าสุด อิงจากเดือนของ borrow_date (นับตาม cohort เดือนที่ยืม
    // ไม่ใช่เดือนที่คืนจริง เพราะ schema ไม่ได้เก็บ timestamp วันที่คืนจริงไว้)
    const now = new Date();
    const trend = Array.from({ length: 6 }, (_, i) => subMonths(now, 5 - i)).map((m) => {
      const start = startOfMonth(m);
      const end = endOfMonth(m);
      const inMonth = rows.filter((r) => {
        if (!r.borrow_date) return false;
        const d = new Date(r.borrow_date);
        return d >= start && d <= end;
      });
      return {
        month: format(m, 'MMM'),
        borrowed: inMonth.length,
        returned: inMonth.filter((r) => r.status === 'RETURNED').length,
      };
    });

    return NextResponse.json({
      topEquipment,
      pending,
      approved,
      returned,
      totalEquipment,
      available,
      inUse,
      maintenance,
      trend,
    });
  } catch (error: unknown) {
    console.error('Stats error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
