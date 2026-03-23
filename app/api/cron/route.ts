import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  // Verify cron secret (optional but recommended)
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Find users with expired bans
    const now = new Date();
    const bannedUsers = await prisma.user.findMany({
      where: {
        banUntil: {
          lte: now,
        },
      },
    });

    // Unban them
    for (const user of bannedUsers) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          banUntil: null,
        },
      });

      // Mark restriction as expired
      await prisma.borrowRestriction.updateMany({
        where: {
          userId: user.id,
          restrictionType: 'BORROW_BANNED',
        },
        data: {
          expiresAt: now,
        },
      });
    }

    return NextResponse.json({
      message: `Unbanned ${bannedUsers.length} users`,
    });
  } catch (error) {
    console.error('Unban error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}