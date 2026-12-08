import React from 'react';
import { getCurrentUser } from '@/lib/auth';
import { listarDisciplinas } from '@/services/disciplinas.service';
import { listarLibros, obtenerContenidoLibro } from '@/services/libros.service';
import { LandingClient } from '@/components/lumen/LandingClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await getCurrentUser();

  // Visitantes sin sesión: cero consultas a Turso -> carga instantánea en móviles
  if (!user) {
    return (
      <LandingClient
        initialUser={null}
        initialBooks={[]}
        initialDisciplinas={[]}
        initialStageBook={null}
      />
    );
  }

  const [booksRes, disciplinas] = await Promise.all([
    listarLibros({
      usuarioId: user.id,
      orden: 'recent',
      page: 1,
      pageSize: 24,
    }),
    listarDisciplinas({
      usuarioId: user.id,
      soloActivas: true,
    }),
  ]);

  const featured = booksRes.data[0];
  const initialStageBook = featured
    ? await obtenerContenidoLibro(featured.id, {
        usuarioId: user.id,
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
