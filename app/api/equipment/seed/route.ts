import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const category = await prisma.equipmentCategory.create({
      data: {
        name: 'Electronics',
        description: 'Electronic equipment',
      },
    }).catch(() => 
      prisma.equipmentCategory.findFirst({
        where: { name: 'Electronics' }
      })
    );

    if (!category) {
      return NextResponse.json({ error: 'Category creation failed' }, { status: 500 });
    }

    await prisma.equipment.createMany({
      data: [
        {
          name: 'Laptop Dell',
          description: 'Dell XPS 15',
          categoryId: category.id,
          status: 'AVAILABLE',
        },
        {
          name: 'Projector Sony',
          description: 'Sony VPL-FHZ70',
          categoryId: category.id,
          status: 'AVAILABLE',
        },
        {
          name: 'Camera Canon',
          description: 'Canon EOS R5',
          categoryId: category.id,
          status: 'MAINTENANCE',
        },
      ],
    });

    return NextResponse.json({ message: 'Data seeded' });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}