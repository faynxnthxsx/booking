import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    const { email, password, name, department } = await request.json();

    // 1. สร้าง user ใน Supabase Auth
    const { data, error } = await supabase.auth.signUpWithPassword({
      email,
      password,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // 2. สร้าง user ใน PostgreSQL
    const user = await prisma.user.create({
      data: {
        id: data.user!.id,
        email,
        name,
        department,
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`,
      },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}