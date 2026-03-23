import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { sendPenaltyEmail } from '@/lib/email';

const prisma = new PrismaClient();

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { actualReturnDate } = await request.json();
    const requestId = params.id;

    // Get borrow request
    const borrowRequest = await prisma.borrowRequest.findUnique({
      where: { id: requestId },
      include: { user: true, equipment: true },
    });

    if (!borrowRequest) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    // Calculate days late
    const expectedDate = new Date(borrowRequest.expectedReturnDate);
    const actualDate = new Date(actualReturnDate);
    const daysLate = Math.max(
      0,
      Math.ceil((actualDate.getTime() - expectedDate.getTime()) / (1000 * 60 * 60 * 24))
    );

    // Update borrow request
    const updatedRequest = await prisma.borrowRequest.update({
      where: { id: requestId },
      data: { status: 'RETURNED' },
    });

    // Create borrow history
    await prisma.borrowHistory.create({
      data: {
        requestId,
        userId: borrowRequest.userId,
        equipmentId: borrowRequest.equipmentId,
        expectedReturnDate: borrowRequest.expectedReturnDate,
        actualReturnDate: actualDate,
        returnStatus: daysLate > 0 ? 'LATE' : 'ON_TIME',
        daysLate,
      },
    });

    // Handle penalty if late
    if (daysLate > 0) {
      const user = await prisma.user.findUnique({
        where: { id: borrowRequest.userId },
      });

      if (user) {
        const newLateCount = user.lateReturnCount + 1;

        // Determine penalty level
        let maxBorrowDays = 7;
        let shouldBan = false;
        let banUntil = null;

        if (newLateCount === 1) {
          maxBorrowDays = 3; // First warning
        } else if (newLateCount === 2) {
          maxBorrowDays = 2; // Second warning
        } else if (newLateCount >= 3) {
          shouldBan = true;
          banUntil = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // Ban for 3 days
        }

        // Update user
        await prisma.user.update({
          where: { id: borrowRequest.userId },
          data: {
            lateReturnCount: newLateCount,
            banUntil: shouldBan ? banUntil : user.banUntil,
            lastLateReturnDate: actualDate,
          },
        });

        // Create restriction record
        if (shouldBan) {
          await prisma.borrowRestriction.create({
            data: {
              userId: borrowRequest.userId,
              restrictionType: 'BORROW_BANNED',
              banReason: `3rd late return - ${daysLate} days late`,
              banUntil,
            },
          });
        } else if (maxBorrowDays < 7) {
          await prisma.borrowRestriction.create({
            data: {
              userId: borrowRequest.userId,
              restrictionType: 'MAX_DAYS',
              maxBorrowDays,
              banReason: `Late return warning #${newLateCount} - ${daysLate} days late`,
              expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            },
          });
        }

        // Send penalty email
        await sendPenaltyEmail(user.email, daysLate);
      }
    }

    return NextResponse.json({
      message: 'Equipment returned',
      daysLate,
      status: daysLate > 0 ? 'LATE' : 'ON_TIME',
    });
  } catch (error) {
    console.error('Return error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}