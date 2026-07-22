import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

// Supabase free tier พักโปรเจกต์อัตโนมัติถ้าไม่มี request เข้ามาเลย 7 วัน
// endpoint นี้ให้ Vercel Cron ยิงมาวันละครั้งเพื่อกันไม่ให้โปรเจกต์หลับ
// Vercel จะแนบ header "Authorization: Bearer <CRON_SECRET>" มาให้เองถ้ามี
// env var CRON_SECRET ตั้งไว้ในโปรเจกต์ — เช็คตรงนี้กันคนนอกยิง endpoint เล่น
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { error } = await supabase.from('equipment').select('id').limit(1);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, timestamp: new Date().toISOString() });
}
