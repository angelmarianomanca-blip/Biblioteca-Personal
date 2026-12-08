import React from 'react';
import { getCurrentUser } from '@/lib/auth';
import { listarDisciplinas } from '@/services/disciplinas.service';
import { listarLibros, obtenerContenidoLibro } from '@/services/libros.service';
import { LandingClient } from '@/components/lumen/LandingClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await getCurrentUser();

  const [booksRes, disciplinas] = await Promise.all([
    listarLibros({
      usuarioId: user ? user.id : undefined,
      orden: 'recent',
      page: 1,
      pageSize: 50,
    }),
    listarDisciplinas({
      usuarioId: user ? user.id : undefined,
      soloActivas: true,
    }),
  ]);

  const featured =
    booksRes.data.find((b) => b.titulo === 'La Geometría del Silencio') ??
    booksRes.data[0];

  const initialStageBook = featured
    ? await obtenerContenidoLibro(featured.id, {
        usuarioId: user ? user.id : undefined,
      }).catch(() => null)
    : null;

  return (
    <LandingClient
      initialUser={user}
      initialBooks={booksRes.data}
      initialDisciplinas={disciplinas}
      initialStageBook={initialStageBook}
    />
  );
}
