import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    await prisma.booking.deleteMany();
    await prisma.equipment.deleteMany();
    await prisma.user.deleteMany();

    const user1 = await prisma.user.create({
      data: {
        email: 'user1@test.com',
        name: 'John Doe',
        image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=user1@test.com',
      },
    });

    const user2 = await prisma.user.create({
      data: {
        email: 'user2@test.com',
        name: 'Jane Smith',
        image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=user2@test.com',
      },
    });

    await prisma.equipment.createMany({
      data: [
        {
          title: 'Sony A7IV',
          description: 'Professional Full-Frame Camera',
          category: 'Camera',
          status: 'AVAILABLE',
          image: 'https://via.placeholder.com/300x200?text=Sony+A7IV',
        },
        {
          title: 'Canon EOS R5',
          description: 'Mirrorless DSLR Camera',
          category: 'Camera',
          status: 'AVAILABLE',
          image: 'https://via.placeholder.com/300x200?text=Canon+EOS+R5',
        },
        {
          title: 'DJI Mavic 3',
          description: 'Professional Drone',
          category: 'Drone',
          status: 'AVAILABLE',
          image: 'https://via.placeholder.com/300x200?text=DJI+Mavic+3',
        },
        {
          title: 'Blue Yeti Mic',
          description: 'USB Microphone',
          category: 'Microphone',
          status: 'AVAILABLE',
          image: 'https://via.placeholder.com/300x200?text=Blue+Yeti',
        },
        {
          title: 'Sony FE 24-70mm',
          description: 'Professional Lens',
          category: 'Lens',
          status: 'AVAILABLE',
          image: 'https://via.placeholder.com/300x200?text=Sony+Lens',
        },
      ],
    });

    const allEquipment = await prisma.equipment.findMany();

    for (let i = 0; i < 10; i++) {
      const equipmentId = allEquipment[i % allEquipment.length].id;
      const userId = i % 2 === 0 ? user1.id : user2.id;
      const daysOffset = Math.floor(i / 2);

      await prisma.booking.create({
        data: {
          userId,
          equipmentId,
          borrowDate: new Date(Date.now() - daysOffset * 24 * 60 * 60 * 1000),
          dueDate: new Date(Date.now() + (7 - daysOffset) * 24 * 60 * 60 * 1000),
          status: i < 5 ? 'RETURNED' : 'APPROVED',
          returnDate: i < 5 ? new Date(Date.now() - (daysOffset - 2) * 24 * 60 * 60 * 1000) : null,
        },
      });
    }

    return NextResponse.json({ 
      message: 'Seeded successfully',
      users: 2,
      equipment: allEquipment.length,
      bookings: 10,
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}