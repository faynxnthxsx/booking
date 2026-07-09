import { NextResponse } from 'next/server'
import { sendApprovalEmail, sendRejectionEmail } from '@/lib/email'
import { getSupabaseAndAdmin } from '@/lib/admin'

// PATCH: อนุมัติ/ปฏิเสธคำขอยืม — เปลี่ยนสถานะ requests, อัปเดตสถานะ equipment, และส่งอีเมลแจ้งผล
export async function PATCH(request: Request) {
  try {
    const { supabase, isAdmin } = await getSupabaseAndAdmin();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { id, status, reason } = body as { id: string; status: 'APPROVED' | 'REJECTED'; reason?: string };

    if (!id || (status !== 'APPROVED' && status !== 'REJECTED')) {
      return NextResponse.json({ error: 'Missing id or invalid status' }, { status: 400 });
    }

    const { data: existing, error: fetchError } = await supabase
      .from('requests')
      .select('*, equipment ( id, title )')
      .eq('id', id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    const { data: updated, error: updateError } = await supabase
      .from('requests')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (updateError) throw updateError;

    // อนุมัติแล้ว -> อุปกรณ์ถูกยืมออกไป เปลี่ยนสถานะเป็น BORROWED
    if (status === 'APPROVED') {
      const { error: eqError } = await supabase
        .from('equipment')
        .update({ status: 'BORROWED' })
        .eq('id', existing.equipment_id);
      if (eqError) throw eqError;
    }

    const equipmentTitle = (existing.equipment as { title?: string } | null)?.title ?? 'อุปกรณ์';
    if (existing.borrower_email) {
      if (status === 'APPROVED') {
        await sendApprovalEmail(existing.borrower_email, equipmentTitle, existing.borrow_date, existing.return_date);
      } else {
        await sendRejectionEmail(existing.borrower_email, equipmentTitle, reason || 'ไม่ระบุเหตุผล');
      }
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
