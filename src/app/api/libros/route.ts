import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-handler';
import { getCurrentUser } from '@/lib/auth';
import { listarLibros } from '@/services/libros.service';

export async function GET(req: Request) {
  return apiHandler(async () => {
    const { searchParams } = new URL(req.url);
    const user = await getCurrentUser();
    const incluirInactivos =
      searchParams.get('incluirInactivos') === 'true' && !!user;
    const ordenRaw = searchParams.get('orden');
    const orden =
      ordenRaw === 'reads' ||
      ordenRaw === 'title' ||
      ordenRaw === 'pages' ||
      ordenRaw === 'recent'
        ? ordenRaw
        : 'recent';

    const res = await listarLibros({
      usuarioId: user ? user.id : undefined,
      q: searchParams.get('q') ?? undefined,
      disciplina: searchParams.get('disciplina') ?? undefined,
      disciplinaId: searchParams.get('disciplinaId')
        ? Number(searchParams.get('disciplinaId'))
        : undefined,
      orden,
      incluirInactivos,
      page: searchParams.get('page') ? Number(searchParams.get('page')) : undefined,
      pageSize: searchParams.get('pageSize')
        ? Number(searchParams.get('pageSize'))
        : undefined,
    });
    return NextResponse.json(res, { status: 200 });
  });
}
