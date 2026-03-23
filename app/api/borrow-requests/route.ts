import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ✅ Auto-approval Logic (4 criteria)
async function checkAutoApproval(userId: string, equipmentId: string, endDate: Date) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  const equipment = await prisma.equipment.findUnique({ where: { id: equipmentId } });

  if (!user || !equipment) return false;

  // Criteria 1: Equipment available?
  if (equipment.status !== 'AVAILABLE') return false;

  // Criteria 2: User track record ok? (late_return_count < 3)
  if (user.lateReturnCount >= 3) return false;

  // Criteria 3: No conflicts in date range?
  const conflicts = await prisma.borrowRequest.findMany({
    where: {
      equipmentId,
      status: { in: ['APPROVED', 'BORROWED'] },
      endDate: { gte: new Date() },
    },
  });
  if (conflicts.length > 0) return false;

  // Criteria 4: Borrow duration within max days?
  const category = await prisma.equipmentCategory.findUnique({
    where: { id: equipment.categoryId },
  });
  
  const days = Math.ceil((endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  const maxDays = user.lateReturnCount === 0 ? category?.maxBorrowDaysGood : 
                  user.lateReturnCount === 1 ? category?.maxBorrowDaysFair : 
                  category?.maxBorrowDaysPoor;

  return days <= (maxDays || 7);
}

export async function POST(request: NextRequest) {
  try {
    const { userId, equipmentId, startDate, endDate } = await request.json();

    // Check auto-approval
    const shouldApprove = await checkAutoApproval(userId, equipmentId, new Date(endDate));

    const borrowRequest = await prisma.borrowRequest.create({
      data: {
        userId,
        equipmentId,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        expectedReturnDate: new Date(endDate),
        status: shouldApprove ? 'APPROVED' : 'PENDING',
        approvedAt: shouldApprove ? new Date() : null,
      },
    });

    return NextResponse.json(borrowRequest, { status: 201 });
  } catch (error) {
    console.error('Borrow request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const requests = await prisma.borrowRequest.findMany({
      include: {
        user: true,
        equipment: { include: { category: true } },
      },
    });

    return NextResponse.json(requests);
  } catch (error) {
    console.error('Get requests error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}