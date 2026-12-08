import { NextResponse } from 'next/server';
import { apiHandler, parseIntParam, parseJsonBody } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { actualizarUsuario } from '@/services/usuarios.service';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { id } = await context.params;
    const targetId = parseIntParam(id, 'id');
    const body = await parseJsonBody(req);
    const usuario = await actualizarUsuario(actor, targetId, body);
    return NextResponse.json({ usuario }, { status: 200 });
  });
}
