import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const equipment = await prisma.equipment.findMany();
    return NextResponse.json(equipment);
  } catch (error) {
    console.error('Get equipment error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { title, description, category, image, status } = await request.json();

    const equipment = await prisma.equipment.create({
      data: {
        title,
        description,
        category,
        image,
        status: status || 'AVAILABLE',
      },
    });

    return NextResponse.json(equipment, { status: 201 });
  } catch (error) {
    console.error('Create equipment error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}