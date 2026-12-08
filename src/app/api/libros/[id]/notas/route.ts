import { NextResponse } from 'next/server';
import { apiHandler, parseIntParam, parseJsonBody } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { crearNotaEnLibro, listarNotasDeLibro } from '@/services/notas.service';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { id } = await context.params;
    const libroId = parseIntParam(id, 'id');
    const data = await listarNotasDeLibro(actor, libroId);
    return NextResponse.json({ data }, { status: 200 });
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { id } = await context.params;
    const libroId = parseIntParam(id, 'id');
    const body = await parseJsonBody(req);
    const nota = await crearNotaEnLibro(actor, libroId, body);
    return NextResponse.json({ nota }, { status: 201 });
  });
}
