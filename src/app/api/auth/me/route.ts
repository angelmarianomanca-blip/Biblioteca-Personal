import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';

export async function GET() {
  return apiHandler(async () => {
    const usuario = await requireAuth();
    return NextResponse.json({ usuario }, { status: 200 });
  });
}
