import { NextResponse } from 'next/server';
import { apiHandler, parseIntParam } from '@/lib/api-handler';
import { obtenerContenidoLibro } from '@/services/libros.service';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const { id } = await context.params;
    const libroId = parseIntParam(id, 'id');
    const contenido = await obtenerContenidoLibro(libroId);
    return NextResponse.json(contenido, { status: 200 });
  });
}
