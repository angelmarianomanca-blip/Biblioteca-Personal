import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { obtenerSantuario } from '@/services/santuario.service';

export async function GET() {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const data = await obtenerSantuario(actor);
    return NextResponse.json(data, { status: 200 });
  });
}
