import { NextResponse } from 'next/server';
import { apiHandler, parseJsonBody } from '@/lib/api-handler';
import { setSessionCookie } from '@/lib/auth';
import { loginConCredenciales } from '@/services/auth.service';

export async function POST(req: Request) {
  return apiHandler(async () => {
    const body = await parseJsonBody(req);
    const { usuario, token } = await loginConCredenciales(body);
    await setSessionCookie(token);
    return NextResponse.json({ usuario }, { status: 200 });
  });
}
