import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const borrowStats = await prisma.booking.groupBy({
      by: ['equipmentId'],
      _count: {
        equipmentId: true,
      },
    });

    const stats = await Promise.all(
      borrowStats.map(async (stat) => {
        const equipment = await prisma.equipment.findUnique({
          where: { id: stat.equipmentId },
        });
        return {
          name: equipment?.title || 'Unknown',
          count: stat._count.equipmentId,
        };
      })
    );

    stats.sort((a, b) => b.count - a.count);

    const pendingCount = await prisma.booking.count({
      where: { status: 'PENDING' },
    });

    const approvedCount = await prisma.booking.count({
      where: { status: 'APPROVED' },
    });

    const totalEquipment = await prisma.equipment.count();

    return NextResponse.json({
      topEquipment: stats.slice(0, 5),
      pending: pendingCount,
      approved: approvedCount,
      totalEquipment,
    });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}