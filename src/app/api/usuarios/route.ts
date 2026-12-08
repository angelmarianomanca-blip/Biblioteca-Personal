import { NextResponse } from 'next/server';
import { apiHandler, parseJsonBody } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { crearUsuario, listarUsuarios } from '@/services/usuarios.service';

export async function GET(req: Request) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { searchParams } = new URL(req.url);
    const res = await listarUsuarios(actor, {
      q: searchParams.get('q') ?? undefined,
      rol: searchParams.get('rol') ?? undefined,
      estado: searchParams.get('estado') ?? undefined,
      page: searchParams.get('page') ? Number(searchParams.get('page')) : undefined,
      pageSize: searchParams.get('pageSize')
        ? Number(searchParams.get('pageSize'))
        : undefined,
    });
    return NextResponse.json(res, { status: 200 });
  });
}

export async function POST(req: Request) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const body = await parseJsonBody(req);
    const created = await crearUsuario(actor, body);
    return NextResponse.json(created, { status: 201 });
  });
}
