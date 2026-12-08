import { NextResponse } from 'next/server';
import { apiHandler, parseJsonBody } from '@/lib/api-handler';
import { solicitarRecuperacionPassword } from '@/services/auth.service';

export async function POST(req: Request) {
  return apiHandler(async () => {
    const body = await parseJsonBody(req);
    const result = await solicitarRecuperacionPassword(body);
    return NextResponse.json(result, { status: 200 });
  });
}
