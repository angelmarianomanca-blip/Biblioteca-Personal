import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-handler';
import { clearSessionCookie } from '@/lib/auth';

export async function POST() {
  return apiHandler(async () => {
    await clearSessionCookie();
    return NextResponse.json({ ok: true }, { status: 200 });
  });
}
