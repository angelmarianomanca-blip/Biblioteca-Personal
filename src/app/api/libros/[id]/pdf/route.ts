import { apiHandler, parseIntParam } from '@/lib/api-handler';
import { getCurrentUser } from '@/lib/auth';
import { obtenerContenidoLibro } from '@/services/libros.service';
import { generateStyledEditorialPdf } from '@/lib/pdf-generator';
import type { PielLiteraria } from '@/db/schema';

const VALID_SKINS: PielLiteraria[] = ['marfil', 'sepia', 'nocturna', 'bosque'];

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const { id } = await context.params;
    const libroId = parseIntParam(id, 'id');
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const pielParam = searchParams.get('piel');
    const piel = VALID_SKINS.includes(pielParam as PielLiteraria)
      ? (pielParam as PielLiteraria)
      : undefined;

    const contenido = await obtenerContenidoLibro(libroId, {
      usuarioId: user ? user.id : undefined,
    });
    const { bytes, filename } = await generateStyledEditorialPdf(contenido, piel);

    return new Response(Buffer.from(bytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  });
}
