import { NextResponse } from 'next/server';
import { apiHandler, parseIntParam } from '@/lib/api-handler';
import { getCurrentUser } from '@/lib/auth';
import { obtenerContenidoLibro } from '@/services/libros.service';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const { id } = await context.params;
    const libroId = parseIntParam(id, 'id');
    const user = await getCurrentUser();
    const contenido = await obtenerContenidoLibro(libroId, {
      usuarioId: user ? user.id : undefined,
    });
    return NextResponse.json(contenido, { status: 200 });
  });
}
