import { and, asc, desc, eq } from 'drizzle-orm';
import {
  capitulosRenglones,
  db,
  disciplinas,
  libros,
  progresoLectura,
  type PielLiteraria,
} from '@/db';
import type { AuthUser } from '@/lib/auth';
import { ApiError, zodToApiError } from '@/lib/errors';
import { upsertProgresoSchema } from '@/lib/schemas';
import { nowIso } from '@/lib/format';

export interface ProgresoDTO {
  id: number;
  usuarioId: number;
  libroId: number;
  capituloIndex: number;
  renglonIndex: number;
  porcentaje: number;
  pielPreferida: PielLiteraria;
  tamanoFuente: number;
  actualizadoEn: string;
}

export interface ProgresoConLibroDTO extends ProgresoDTO {
  libro: {
    id: number;
    titulo: string;
    autor: string;
    disciplinaNombre: string;
    tamanoMb: number;
    duracionTexto: string;
    escenaIndex: number;
    pielPredeterminada: PielLiteraria;
  };
}

/**
 * RF-B1: Lista todo el historial de progreso del usuario autenticado (más reciente primero).
 */
export async function listarProgresoUsuario(
  actor: AuthUser
): Promise<ProgresoConLibroDTO[]> {
  const rows = await db
    .select({
      id: progresoLectura.id,
      usuarioId: progresoLectura.usuarioId,
      libroId: progresoLectura.libroId,
      capituloIndex: progresoLectura.capituloIndex,
      renglonIndex: progresoLectura.renglonIndex,
      porcentaje: progresoLectura.porcentaje,
      pielPreferida: progresoLectura.pielPreferida,
      tamanoFuente: progresoLectura.tamanoFuente,
      actualizadoEn: progresoLectura.actualizadoEn,
      titulo: libros.titulo,
      autor: libros.autor,
      disciplinaNombre: disciplinas.nombre,
      tamanoMb: libros.tamanoMb,
      duracionTexto: libros.duracionTexto,
      escenaIndex: libros.escenaIndex,
      pielPredeterminada: libros.pielPredeterminada,
    })
    .from(progresoLectura)
    .innerJoin(libros, eq(progresoLectura.libroId, libros.id))
    .innerJoin(disciplinas, eq(libros.disciplinaId, disciplinas.id))
    .where(
      and(
        eq(progresoLectura.usuarioId, actor.id),
        eq(libros.activo, true),
        eq(libros.creadoPorId, actor.id)
      )
    )
    .orderBy(desc(progresoLectura.actualizadoEn));

  return rows.map((r) => ({
    id: r.id,
    usuarioId: r.usuarioId,
    libroId: r.libroId,
    capituloIndex: r.capituloIndex,
    renglonIndex: r.renglonIndex,
    porcentaje: r.porcentaje,
    pielPreferida: r.pielPreferida,
    tamanoFuente: r.tamanoFuente,
    actualizadoEn: r.actualizadoEn,
    libro: {
      id: r.libroId,
      titulo: r.titulo,
      autor: r.autor,
      disciplinaNombre: r.disciplinaNombre,
      tamanoMb: r.tamanoMb,
      duracionTexto: r.duracionTexto,
      escenaIndex: r.escenaIndex,
      pielPredeterminada: r.pielPredeterminada,
    },
  }));
}

/**
 * RF-L3: Obtener progreso exacto del usuario en un libro.
 */
export async function obtenerProgresoLibro(
  actor: AuthUser,
  libroId: number
): Promise<ProgresoDTO | null> {
  const [row] = await db
    .select()
    .from(progresoLectura)
    .where(
      and(
        eq(progresoLectura.usuarioId, actor.id),
        eq(progresoLectura.libroId, libroId)
      )
    )
    .limit(1);

  if (!row) return null;

  return {
    id: row.id,
    usuarioId: row.usuarioId,
    libroId: row.libroId,
    capituloIndex: row.capituloIndex,
    renglonIndex: row.renglonIndex,
    porcentaje: row.porcentaje,
    pielPreferida: row.pielPreferida,
    tamanoFuente: row.tamanoFuente,
    actualizadoEn: row.actualizadoEn,
  };
}

/**
 * RF-L3 / Regla 9: Upsert idempotente del progreso acotado al rango real del libro.
 */
export async function guardarProgresoLibro(
  actor: AuthUser,
  libroId: number,
  input: unknown
): Promise<ProgresoDTO> {
  const parsed = upsertProgresoSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const [book] = await db
    .select({ id: libros.id, pielPredeterminada: libros.pielPredeterminada })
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
    throw new ApiError(404, 'NO_ENCONTRADO', 'La obra no existe o no está activa.');
  }

  // Consultar todos los renglones ordenados para acotar el índice y calcular porcentaje global
  const allLines = await db
    .select({
      capituloIndex: capitulosRenglones.capituloIndex,
      renglonIndex: capitulosRenglones.renglonIndex,
    })
    .from(capitulosRenglones)
    .where(eq(capitulosRenglones.libroId, libroId))
    .orderBy(
      asc(capitulosRenglones.capituloIndex),
      asc(capitulosRenglones.renglonIndex)
    );

  let safeCap = parsed.data.capituloIndex;
  let safeLine = parsed.data.renglonIndex;
  let porcentaje = 0;

  if (allLines.length > 0) {
    const maxCap = allLines[allLines.length - 1].capituloIndex;
    safeCap = Math.max(0, Math.min(maxCap, safeCap));
    const capLines = allLines.filter((l) => l.capituloIndex === safeCap);
    const maxLineInCap =
      capLines.length > 0 ? capLines[capLines.length - 1].renglonIndex : 0;
    safeLine = Math.max(0, Math.min(maxLineInCap, safeLine));

    const globalIdx = allLines.findIndex(
      (l) => l.capituloIndex === safeCap && l.renglonIndex === safeLine
    );
    const pos = globalIdx >= 0 ? globalIdx + 1 : 1;
    porcentaje = Math.max(1, Math.min(100, Math.round((pos / allLines.length) * 100)));
  }

  const now = nowIso();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(progresoLectura)
      .where(
        and(
          eq(progresoLectura.usuarioId, actor.id),
          eq(progresoLectura.libroId, libroId)
        )
      )
      .limit(1);

    if (existing) {
      const [updated] = await tx
        .update(progresoLectura)
        .set({
          capituloIndex: safeCap,
          renglonIndex: safeLine,
          porcentaje,
          pielPreferida: parsed.data.pielPreferida ?? existing.pielPreferida,
          tamanoFuente: parsed.data.tamanoFuente ?? existing.tamanoFuente,
          actualizadoEn: now,
        })
        .where(eq(progresoLectura.id, existing.id))
        .returning();

      return {
        id: updated.id,
        usuarioId: updated.usuarioId,
        libroId: updated.libroId,
        capituloIndex: updated.capituloIndex,
        renglonIndex: updated.renglonIndex,
        porcentaje: updated.porcentaje,
        pielPreferida: updated.pielPreferida,
        tamanoFuente: updated.tamanoFuente,
        actualizadoEn: updated.actualizadoEn,
      };
    }

    const [created] = await tx
      .insert(progresoLectura)
      .values({
        usuarioId: actor.id,
        libroId,
        capituloIndex: safeCap,
        renglonIndex: safeLine,
        porcentaje,
        pielPreferida: parsed.data.pielPreferida ?? book.pielPredeterminada,
        tamanoFuente: parsed.data.tamanoFuente ?? 23,
        actualizadoEn: now,
        creadoEn: now,
      })
      .returning();

    return {
      id: created.id,
      usuarioId: created.usuarioId,
      libroId: created.libroId,
      capituloIndex: created.capituloIndex,
      renglonIndex: created.renglonIndex,
      porcentaje: created.porcentaje,
      pielPreferida: created.pielPreferida,
      tamanoFuente: created.tamanoFuente,
      actualizadoEn: created.actualizadoEn,
    };
  });
}
