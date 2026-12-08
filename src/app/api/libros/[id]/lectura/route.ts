import { NextResponse } from 'next/server';
import { apiHandler, parseIntParam } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { registrarLectura } from '@/services/libros.service';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { id } = await context.params;
    const libroId = parseIntParam(id, 'id');
    const result = await registrarLectura(actor, libroId);
    return NextResponse.json(result, { status: 200 });
  });
}
