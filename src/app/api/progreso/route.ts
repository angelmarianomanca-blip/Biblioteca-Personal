import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { listarProgresoUsuario } from '@/services/progreso.service';

export async function GET() {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const data = await listarProgresoUsuario(actor);
    return NextResponse.json({ data }, { status: 200 });
  });
}
