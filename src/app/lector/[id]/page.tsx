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
  let initialProgress;
  let initialNotas;
  try {
    // Ejecutar todas las lecturas en un único lote paralelo para apertura instantánea en móvil
    [contenido, initialProgress, initialNotas] = await Promise.all([
      obtenerContenidoLibro(libroId, { usuarioId: user.id }),
      obtenerProgresoLibro(user, libroId),
      listarNotasDeLibro(user, libroId),
    ]);
  } catch {
    notFound();
  }

  // Registrar lectura en segundo plano sin bloquear el renderizado del lector
  void registrarLectura(user, libroId).catch(() => {});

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
      isAdmin={true}
      queryLine={queryLine}
      querySkin={querySkin}
      queryAutoPlay={queryAutoPlay}
    />
  );
}
