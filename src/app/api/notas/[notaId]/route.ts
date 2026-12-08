import { NextResponse } from 'next/server';
import { apiHandler, parseIntParam, parseJsonBody } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { actualizarNota, eliminarNota } from '@/services/notas.service';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ notaId: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { notaId } = await context.params;
    const idNum = parseIntParam(notaId, 'notaId');
    const body = await parseJsonBody(req);
    const nota = await actualizarNota(actor, idNum, body);
    return NextResponse.json({ nota }, { status: 200 });
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ notaId: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { notaId } = await context.params;
    const idNum = parseIntParam(notaId, 'notaId');
    const res = await eliminarNota(actor, idNum);
    return NextResponse.json(res, { status: 200 });
  });
}
