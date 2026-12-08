import { NextResponse } from 'next/server';
import { apiHandler, parseIntParam, parseJsonBody } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { actualizarDisciplina } from '@/services/disciplinas.service';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { id } = await context.params;
    const disciplinaId = parseIntParam(id, 'id');
    const body = await parseJsonBody(req);
    const disciplina = await actualizarDisciplina(actor, disciplinaId, body);
    return NextResponse.json({ disciplina }, { status: 200 });
  });
}
