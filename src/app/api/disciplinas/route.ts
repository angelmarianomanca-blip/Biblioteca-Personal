import { NextResponse } from 'next/server';
import { apiHandler, parseJsonBody } from '@/lib/api-handler';
import { getCurrentUser, requireAuth } from '@/lib/auth';
import {
  crearDisciplina,
  listarDisciplinas,
} from '@/services/disciplinas.service';

export async function GET(req: Request) {
  return apiHandler(async () => {
    const { searchParams } = new URL(req.url);
    const user = await getCurrentUser();
    const todasParam = searchParams.get('todas') === 'true';
    const soloActivas = !(todasParam && !!user);
    const data = await listarDisciplinas({
      usuarioId: user ? user.id : undefined,
      soloActivas,
    });
    return NextResponse.json({ data }, { status: 200 });
  });
}

export async function POST(req: Request) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const body = await parseJsonBody(req);
    const disciplina = await crearDisciplina(actor, body);
    return NextResponse.json({ disciplina }, { status: 201 });
  });
}
