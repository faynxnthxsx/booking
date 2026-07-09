import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { sendPenaltyEmail } from '@/lib/email'
import { getSupabaseAndAdmin } from '@/lib/admin'

// POST: บันทึกการคืนอุปกรณ์ — เปลี่ยนสถานะ request เป็น RETURNED, equipment กลับเป็น AVAILABLE, คำนวณวันที่คืนช้า
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) { return cookieStore.get(name)?.value },
          set(name: string, value: string, options: CookieOptions) { cookieStore.set({ name, value, ...options }) },
          remove(name: string, options: CookieOptions) { cookieStore.set({ name, value: '', ...options }) },
        },
      }
    );

    const { data: existing, error: fetchError } = await supabase
      .from('requests')
      .select('*, equipment ( id, title )')
      .eq('id', id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    // ต้องเป็นเจ้าของคำขอเอง หรือแอดมิน ถึงจะกดคืนแทนได้ — กัน user อื่นเดา/รู้ Ref ID
    // ของคนอื่นแล้วมากดคืนแทนได้เอง (ก่อนหน้านี้ endpoint นี้ไม่เช็คเลย)
    const { isAdmin } = await getSupabaseAndAdmin();
    const { data: { user } } = await supabase.auth.getUser();
    if (!isAdmin && existing.user_id !== user?.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (existing.status !== 'APPROVED') {
      return NextResponse.json({ error: `Cannot return a request with status ${existing.status}` }, { status: 400 });
    }

    const returnDate = new Date(existing.return_date);
    const today = new Date();
    returnDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    const daysLate = Math.max(0, Math.ceil((today.getTime() - returnDate.getTime()) / (1000 * 60 * 60 * 24)));

    const { error: updateError } = await supabase
      .from('requests')
      .update({ status: 'RETURNED' })
      .eq('id', id);
    if (updateError) throw updateError;

    const { error: eqError } = await supabase
      .from('equipment')
      .update({ status: 'AVAILABLE' })
      .eq('id', existing.equipment_id);
    if (eqError) throw eqError;

    if (daysLate > 0 && existing.borrower_email) {
      await sendPenaltyEmail(existing.borrower_email, daysLate);
    }

    return NextResponse.json({ success: true, daysLate });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
