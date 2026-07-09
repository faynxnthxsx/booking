import { Resend } from 'resend';

// สร้าง client แบบ lazy (ไม่สร้างตอน import) เพื่อไม่ให้ build พังถ้า env var
// มีปัญหา (เช่น มี newline แฝงมาจากการ copy-paste ใน Vercel dashboard) —
// จะพังตอน runtime ที่เรียกใช้จริงแทน ซึ่ง catch ไว้อยู่แล้วในแต่ละฟังก์ชันด้านล่าง
function getResend() {
  return new Resend(process.env.RESEND_API_KEY?.trim());
}

export async function sendApprovalEmail(
  email: string,
  equipmentName: string,
  startDate: string,
  endDate: string
) {
  try {
    await getResend().emails.send({
      from: 'Equipment Booking <noreply@resend.dev>',
      to: email,
      subject: `Your equipment request has been approved! ✅`,
      html: `
        <h2>Request Approved</h2>
        <p>Your request for <strong>${equipmentName}</strong> has been approved!</p>
        <div style="background: #f0f0f0; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p><strong>Equipment:</strong> ${equipmentName}</p>
          <p><strong>From:</strong> ${startDate}</p>
          <p><strong>To:</strong> ${endDate}</p>
        </div>
        <p>Please return the equipment on time to avoid penalties.</p>
      `,
    });
  } catch (error) {
    console.error('Email error:', error);
  }
}

export async function sendRejectionEmail(
  email: string,
  equipmentName: string,
  reason: string
) {
  try {
    await getResend().emails.send({
      from: 'Equipment Booking <noreply@resend.dev>',
      to: email,
      subject: `Your equipment request has been rejected`,
      html: `
        <h2>Request Rejected</h2>
        <p>Your request for <strong>${equipmentName}</strong> could not be approved.</p>
        <p><strong>Reason:</strong> ${reason}</p>
        <p>Please try again later or contact support.</p>
      `,
    });
  } catch (error) {
    console.error('Email error:', error);
  }
}

export async function sendPenaltyEmail(
  email: string,
  daysLate: number
) {
  try {
    await getResend().emails.send({
      from: 'Equipment Booking <noreply@resend.dev>',
      to: email,
      subject: `⚠️ Late Return Penalty`,
      html: `
        <h2>Late Return Penalty</h2>
        <p>You returned equipment <strong>${daysLate} days late</strong>.</p>
        <p>This counts as a late return strike on your account.</p>
        <p style="color: red; font-weight: bold;">Please return equipment on time in the future to avoid bans.</p>
      `,
    });
  } catch (error) {
    console.error('Email error:', error);
  }
}