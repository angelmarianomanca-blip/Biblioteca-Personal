import { NextResponse } from 'next/server';
import { apiHandler, parseIntParam } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { resetPasswordUsuario } from '@/services/usuarios.service';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { id } = await context.params;
    const targetId = parseIntParam(id, 'id');
    const result = await resetPasswordUsuario(actor, targetId);
    return NextResponse.json(result, { status: 200 });
  });
}
