import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  // ลบ session cookie
  const response = NextResponse.json({ message: 'Logged out' });
  response.cookies.delete('sb-auth-token');
  return response;
}