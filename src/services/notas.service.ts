import { and, asc, eq } from 'drizzle-orm';
import { capitulosRenglones, db, libros, notasRenglon } from '@/db';
import type { AuthUser } from '@/lib/auth';
import { ApiError, zodToApiError } from '@/lib/errors';
import { createNotaSchema, updateNotaSchema } from '@/lib/schemas';
import { nowIso, slugify } from '@/lib/format';
import { obtenerLibroPorId } from './libros.service';

export interface NotaRenglonDTO {
  id: number;
  usuarioId: number;
  libroId: number;
  capituloIndex: number;
  renglonIndex: number;
  contenido: string;
  esMarcador: boolean;
  textoRenglon?: string;
  capituloTitulo?: string;
  actualizadoEn: string;
  creadoEn: string;
}

/**
 * RF-N1 / Regla 10 (CR-01): Listar las notas y marcadores propios del usuario para una obra.
 */
export async function listarNotasDeLibro(
  actor: AuthUser,
  libroId: number
): Promise<NotaRenglonDTO[]> {
  await obtenerLibroPorId(libroId, { usuarioId: actor.id });

  const notes = await db
    .select()
    .from(notasRenglon)
    .where(
      and(eq(notasRenglon.usuarioId, actor.id), eq(notasRenglon.libroId, libroId))
    )
    .orderBy(asc(notasRenglon.capituloIndex), asc(notasRenglon.renglonIndex));

  const lines = await db
    .select({
      capituloIndex: capitulosRenglones.capituloIndex,
      capituloTitulo: capitulosRenglones.capituloTitulo,
      renglonIndex: capitulosRenglones.renglonIndex,
      texto: capitulosRenglones.texto,
    })
    .from(capitulosRenglones)
    .where(eq(capitulosRenglones.libroId, libroId));

  const lineMap = new Map<string, { texto: string; capituloTitulo: string }>();
  for (const l of lines) {
    lineMap.set(`${l.capituloIndex}:${l.renglonIndex}`, {
      texto: l.texto,
      capituloTitulo: l.capituloTitulo,
    });
  }

  return notes.map((n) => {
    const ref = lineMap.get(`${n.capituloIndex}:${n.renglonIndex}`);
    return {
      id: n.id,
      usuarioId: n.usuarioId,
      libroId: n.libroId,
      capituloIndex: n.capituloIndex,
      renglonIndex: n.renglonIndex,
      contenido: n.contenido,
      esMarcador: n.esMarcador,
      textoRenglon: ref?.texto,
      capituloTitulo: ref?.capituloTitulo,
      actualizadoEn: n.actualizadoEn,
      creadoEn: n.creadoEn,
    };
  });
}

/**
 * RF-N1 / Regla 10 (CR-01): Crear o actualizar marcador/nota sobre un renglón.
 */
export async function crearNotaEnLibro(
  actor: AuthUser,
  libroId: number,
  input: unknown
): Promise<NotaRenglonDTO> {
  const parsed = createNotaSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const [book] = await db
    .select({ id: libros.id })
    .from(libros)
    .where(
      and(
        eq(libros.id, libroId),
        eq(libros.activo, true),
        eq(libros.creadoPorId, actor.id)
      )
    )
    .limit(1);

  if (!book) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'La obra no existe.');
  }

  const [lineRef] = await db
    .select({
      texto: capitulosRenglones.texto,
      capituloTitulo: capitulosRenglones.capituloTitulo,
    })
    .from(capitulosRenglones)
    .where(
      and(
        eq(capitulosRenglones.libroId, libroId),
        eq(capitulosRenglones.capituloIndex, parsed.data.capituloIndex),
        eq(capitulosRenglones.renglonIndex, parsed.data.renglonIndex)
      )
    )
    .limit(1);

  if (!lineRef) {
    throw new ApiError(
      422,
      'VALIDACION',
      'El renglón indicado no existe dentro de esta obra.',
      [{ campo: 'renglonIndex', mensaje: 'Ubicación fuera de rango.' }]
    );
  }

  const now = nowIso();

  // Si el usuario ya tenía una nota en exactamente ese renglón, la actualizamos de forma limpia
  const [existing] = await db
    .select()
    .from(notasRenglon)
    .where(
      and(
        eq(notasRenglon.usuarioId, actor.id),
        eq(notasRenglon.libroId, libroId),
        eq(notasRenglon.capituloIndex, parsed.data.capituloIndex),
        eq(notasRenglon.renglonIndex, parsed.data.renglonIndex)
      )
    )
    .limit(1);

  if (existing) {
    const [updated] = await db
      .update(notasRenglon)
      .set({
        contenido: parsed.data.contenido,
        esMarcador: parsed.data.esMarcador,
        actualizadoEn: now,
      })
      .where(eq(notasRenglon.id, existing.id))
      .returning();

    return {
      ...updated,
      textoRenglon: lineRef.texto,
      capituloTitulo: lineRef.capituloTitulo,
    };
  }

  const [created] = await db
    .insert(notasRenglon)
    .values({
      usuarioId: actor.id,
      libroId,
      capituloIndex: parsed.data.capituloIndex,
      renglonIndex: parsed.data.renglonIndex,
      contenido: parsed.data.contenido,
      esMarcador: parsed.data.esMarcador,
      actualizadoEn: now,
      creadoEn: now,
    })
    .returning();

  return {
    ...created,
    textoRenglon: lineRef.texto,
    capituloTitulo: lineRef.capituloTitulo,
  };
}

/**
 * RF-N1 / Regla 10 (CR-01): Editar nota propia (prohibido editar notas ajenas -> 403).
 */
export async function actualizarNota(
  actor: AuthUser,
  notaId: number,
  input: unknown
): Promise<NotaRenglonDTO> {
  const parsed = updateNotaSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const [existing] = await db
    .select()
    .from(notasRenglon)
    .where(eq(notasRenglon.id, notaId))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Nota no encontrada.');
  }
  // Regla 10: Aislamiento de notas personales
  if (existing.usuarioId !== actor.id) {
    throw new ApiError(
      403,
      'SIN_PERMISO',
      'No tenés permiso para modificar notas de otro lector.'
    );
  }

  const [updated] = await db
    .update(notasRenglon)
    .set({
      contenido:
        parsed.data.contenido !== undefined
          ? parsed.data.contenido
          : existing.contenido,
      esMarcador:
        parsed.data.esMarcador !== undefined
          ? parsed.data.esMarcador
          : existing.esMarcador,
      actualizadoEn: nowIso(),
    })
    .where(eq(notasRenglon.id, notaId))
    .returning();

  return updated;
}

/**
 * RF-N1 / Regla 10 (CR-01): Eliminar nota propia (prohibido borrar notas ajenas -> 403).
 */
export async function eliminarNota(
  actor: AuthUser,
  notaId: number
): Promise<{ ok: true }> {
  const [existing] = await db
    .select()
    .from(notasRenglon)
    .where(eq(notasRenglon.id, notaId))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Nota no encontrada.');
  }
  if (existing.usuarioId !== actor.id) {
    throw new ApiError(
      403,
      'SIN_PERMISO',
      'No tenés permiso para eliminar notas de otro lector.'
    );
  }

  await db.delete(notasRenglon).where(eq(notasRenglon.id, notaId));
  return { ok: true };
}

/**
 * RF-N2 (CR-01): Exportar todas las notas y marcadores propios de una obra en Markdown limpio.
 */
export async function exportarNotasMarkdown(
  actor: AuthUser,
  libroId: number
): Promise<{ filename: string; markdown: string }> {
  const libro = await obtenerLibroPorId(libroId, { usuarioId: actor.id });
  const notas = await listarNotasDeLibro(actor, libroId);

  const lines: string[] = [
    `# Notas y Marcadores — ${libro.titulo}`,
    '',
    `- **Autoría:** ${libro.autor}`,
    `- **Disciplina:** ${libro.disciplinaNombre}`,
    `- **Lector:** ${actor.nombre} (${actor.email})`,
    `- **Exportado desde:** Biblioteca · Santuario Editorial (${new Date().toLocaleDateString('es-AR')})`,
    '',
    '---',
    '',
  ];

  if (notas.length === 0) {
    lines.push('_Todavía no registraste marcadores ni notas en esta obra._');
  } else {
    notas.forEach((n, idx) => {
      const tipo = n.contenido ? 'Nota' : 'Marcador';
      const capLabel = n.capituloTitulo || `Capítulo ${n.capituloIndex + 1}`;
      lines.push(
        `## ${String(idx + 1).padStart(2, '0')}. ${tipo} · ${capLabel} · Renglón ${n.renglonIndex + 1}`
      );
      lines.push('');
      if (n.textoRenglon) {
        lines.push(`> «${n.textoRenglon}»`);
        lines.push('');
      }
      if (n.contenido) {
        lines.push(n.contenido);
        lines.push('');
      }
    });
  }

  const filename = `notas-${slugify(libro.titulo)}.md`;
  return {
    filename,
    markdown: lines.join('\n'),
  };
}
