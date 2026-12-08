import { NextResponse } from 'next/server';
import { apiHandler, parseIntParam, parseJsonBody } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import {
  guardarProgresoLibro,
  obtenerProgresoLibro,
} from '@/services/progreso.service';

export async function GET(
  _req: Request,
  context: { params: Promise<{ libroId: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { libroId } = await context.params;
    const idNum = parseIntParam(libroId, 'libroId');
    const progreso = await obtenerProgresoLibro(actor, idNum);
    return NextResponse.json({ progreso }, { status: 200 });
  });
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ libroId: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { libroId } = await context.params;
    const idNum = parseIntParam(libroId, 'libroId');
    const body = await parseJsonBody(req);
    const progreso = await guardarProgresoLibro(actor, idNum, body);
    return NextResponse.json({ progreso }, { status: 200 });
  });
}
