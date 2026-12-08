import { NextResponse } from 'next/server';
import { apiHandler, parseJsonBody } from '@/lib/api-handler';
import { confirmarRecuperacionPassword } from '@/services/auth.service';

export async function POST(req: Request) {
  return apiHandler(async () => {
    const body = await parseJsonBody(req);
    const result = await confirmarRecuperacionPassword(body);
    return NextResponse.json(result, { status: 200 });
  });
}
