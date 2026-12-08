import { NextResponse } from 'next/server';
import { apiHandler, parseIntParam, parseJsonBody } from '@/lib/api-handler';
import { getCurrentUser, requireAuth } from '@/lib/auth';
import { actualizarLibro, obtenerLibroPorId } from '@/services/libros.service';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const { id } = await context.params;
    const libroId = parseIntParam(id, 'id');
    const user = await getCurrentUser();
    const libro = await obtenerLibroPorId(libroId, {
      usuarioId: user ? user.id : undefined,
    });
    return NextResponse.json({ libro }, { status: 200 });
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { id } = await context.params;
    const libroId = parseIntParam(id, 'id');
    const body = await parseJsonBody(req);
    const libro = await actualizarLibro(actor, libroId, body);
    return NextResponse.json({ libro }, { status: 200 });
  });
}
