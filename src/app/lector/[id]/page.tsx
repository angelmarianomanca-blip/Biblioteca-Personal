import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import {
  obtenerContenidoLibro,
  registrarLectura,
} from '@/services/libros.service';
import { obtenerProgresoLibro } from '@/services/progreso.service';
import { listarNotasDeLibro } from '@/services/notas.service';
import { ReaderClient } from '@/components/lumen/ReaderClient';
import type { PielLiteraria } from '@/db/schema';

export const dynamic = 'force-dynamic';

export default async function LectorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ line?: string; skin?: string; play?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const { id } = await params;
  const sp = await searchParams;
  const libroId = Number(id);
  if (!Number.isInteger(libroId) || libroId <= 0) {
    notFound();
  }

  let contenido;
  try {
    contenido = await obtenerContenidoLibro(libroId);
  } catch {
    notFound();
  }

  // Regla 11: Registrar lectura auditable mediante servicio
  await registrarLectura(user, libroId).catch(() => {});

  const [initialProgress, initialNotas] = await Promise.all([
    obtenerProgresoLibro(user, libroId),
    listarNotasDeLibro(user, libroId),
  ]);

  const queryLine =
    sp.line !== undefined && !Number.isNaN(Number(sp.line))
      ? Number(sp.line)
      : undefined;
  const validSkins: PielLiteraria[] = ['marfil', 'sepia', 'nocturna', 'bosque'];
  const querySkin = validSkins.includes(sp.skin as PielLiteraria)
    ? (sp.skin as PielLiteraria)
    : undefined;
  const queryAutoPlay = sp.play === '1' || sp.play === 'true';

  return (
    <ReaderClient
      contenido={contenido}
      initialProgress={initialProgress}
      initialNotas={initialNotas}
      isAdmin={user.rol === 'admin'}
      queryLine={queryLine}
      querySkin={querySkin}
      queryAutoPlay={queryAutoPlay}
    />
  );
}
