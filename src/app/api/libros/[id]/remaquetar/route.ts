import { NextResponse } from 'next/server';
import { apiHandler, parseIntParam } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { remaquetarLibroConPlantilla } from '@/services/ingesta.service';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { id } = await context.params;
    const libroId = parseIntParam(id, 'id');
    let usarIA = true;
    try {
      const body = (await req.json()) as { usarIA?: boolean };
      if (typeof body?.usarIA === 'boolean') usarIA = body.usarIA;
    } catch {
      // cuerpo vacío permitido
    }
    const result = await remaquetarLibroConPlantilla(actor, libroId, { usarIA });
    return NextResponse.json(result, { status: 200 });
  });
}
