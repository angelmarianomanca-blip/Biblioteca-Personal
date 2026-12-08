import { NextResponse } from 'next/server';
import { apiHandler, parseJsonBody } from '@/lib/api-handler';
import { setSessionCookie } from '@/lib/auth';
import { registrarUsuario } from '@/services/auth.service';

export async function POST(req: Request) {
  return apiHandler(async () => {
    const body = await parseJsonBody(req);
    const { usuario, token } = await registrarUsuario(body);
    await setSessionCookie(token);
    return NextResponse.json({ usuario }, { status: 201 });
  });
}
