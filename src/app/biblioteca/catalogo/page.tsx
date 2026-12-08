import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { listarLibros } from '@/services/libros.service';
import { listarDisciplinas } from '@/services/disciplinas.service';
import { CatalogoInternoClient } from '@/components/lumen/CatalogoInternoClient';

export const dynamic = 'force-dynamic';

export default async function CatalogoPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    disciplina?: string;
    orden?: string;
    page?: string;
  }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const sp = await searchParams;
  const q = sp.q ?? '';
  const disciplina = sp.disciplina ?? '';
  const ordenRaw = sp.orden ?? 'recent';
  const orden =
    ordenRaw === 'reads' ||
    ordenRaw === 'title' ||
    ordenRaw === 'pages' ||
    ordenRaw === 'recent'
      ? ordenRaw
      : 'recent';
  const page = Math.max(1, Number(sp.page || 1) || 1);

  const [booksRes, disciplinas] = await Promise.all([
    listarLibros({
      usuarioId: user.id,
      q: q || undefined,
      disciplina: disciplina || undefined,
      orden,
      page,
      pageSize: 12,
    }),
    listarDisciplinas({ usuarioId: user.id, soloActivas: false }),
  ]);

  return (
    <CatalogoInternoClient
      initialBooks={booksRes.data}
      total={booksRes.total}
      page={booksRes.page}
      pageSize={booksRes.pageSize}
      disciplinas={disciplinas}
      isAdmin={true}
      initialQ={q}
      initialDisciplina={disciplina}
      initialOrden={orden}
    />
  );
}
