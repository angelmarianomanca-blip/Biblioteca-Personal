import { apiHandler, parseIntParam } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { exportarNotasMarkdown } from '@/services/notas.service';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { id } = await context.params;
    const libroId = parseIntParam(id, 'id');
    const { filename, markdown } = await exportarNotasMarkdown(actor, libroId);
    return new Response(markdown, {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  });
}
