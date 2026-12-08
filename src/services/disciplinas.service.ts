import { and, asc, eq, sql } from 'drizzle-orm';
import { db, disciplinas, libros } from '@/db';
import { ensureAppSchema } from '@/db/ensure-schema';
import type { AuthUser } from '@/lib/auth';
import { ApiError, zodToApiError } from '@/lib/errors';
import { createDisciplinaSchema, updateDisciplinaSchema } from '@/lib/schemas';
import { normalizeText, nowIso, slugify } from '@/lib/format';

export interface DisciplinaDTO {
  id: number;
  usuarioId: number | null;
  nombre: string;
  slug: string;
  activa: boolean;
  cantidadLibros: number;
  creadoEn: string;
}

/**
 * Listado de disciplinas con conteo de volúmenes activos.
 * Cuando se pasa usuarioId, devuelve exclusivamente las disciplinas de esa cuenta.
 */
export async function listarDisciplinas(options?: {
  usuarioId?: number;
  soloActivas?: boolean;
}): Promise<DisciplinaDTO[]> {
  await ensureAppSchema();

  const whereClause =
    options?.usuarioId !== undefined
      ? eq(disciplinas.usuarioId, options.usuarioId)
      : undefined;

  const bookCountCondition =
    options?.usuarioId !== undefined
      ? and(eq(libros.activo, true), eq(libros.creadoPorId, options.usuarioId))
      : eq(libros.activo, true);

  // Ambas consultas en paralelo (1 round-trip HTTP a Turso en lugar de 2)
  const [rows, counts] = await Promise.all([
    whereClause
      ? db
          .select({
            id: disciplinas.id,
            usuarioId: disciplinas.usuarioId,
            nombre: disciplinas.nombre,
            slug: disciplinas.slug,
            activa: disciplinas.activa,
            creadoEn: disciplinas.creadoEn,
          })
          .from(disciplinas)
          .where(whereClause)
          .orderBy(asc(disciplinas.id))
      : db
          .select({
            id: disciplinas.id,
            usuarioId: disciplinas.usuarioId,
            nombre: disciplinas.nombre,
            slug: disciplinas.slug,
            activa: disciplinas.activa,
            creadoEn: disciplinas.creadoEn,
          })
          .from(disciplinas)
          .orderBy(asc(disciplinas.id)),
    db
      .select({
        disciplinaId: libros.disciplinaId,
        total: sql<number>`count(*)`,
      })
      .from(libros)
      .where(bookCountCondition)
      .groupBy(libros.disciplinaId),
  ]);

  const countMap = new Map<number, number>();
  for (const c of counts) {
    countMap.set(c.disciplinaId, Number(c.total));
  }

  const mapped: DisciplinaDTO[] = rows.map((r) => ({
    id: r.id,
    usuarioId: r.usuarioId,
    nombre: r.nombre,
    slug: r.slug,
    activa: r.activa,
    cantidadLibros: countMap.get(r.id) ?? 0,
    creadoEn: r.creadoEn,
  }));

  return options?.soloActivas ? mapped.filter((d) => d.activa) : mapped;
}

/**
 * Alta de disciplina personal para la cuenta autenticada (unicidad por usuario).
 */
export async function crearDisciplina(
  actor: AuthUser,
  input: unknown
): Promise<DisciplinaDTO> {
  await ensureAppSchema();
  const parsed = createDisciplinaSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const nombreClean = normalizeText(parsed.data.nombre);
  const slug = slugify(nombreClean);

  const dup = await db
    .select({ id: disciplinas.id })
    .from(disciplinas)
    .where(
      and(
        eq(disciplinas.usuarioId, actor.id),
        sql`(lower(${disciplinas.nombre}) = ${nombreClean.toLowerCase()} OR ${disciplinas.slug} = ${slug})`
      )
    )
    .limit(1);

  if (dup.length > 0) {
    throw new ApiError(
      409,
      'DISCIPLINA_DUPLICADA',
      `Ya tenés una disciplina llamada «${nombreClean}» en tu biblioteca.`
    );
  }

  const [created] = await db
    .insert(disciplinas)
    .values({
      usuarioId: actor.id,
      nombre: nombreClean,
      slug,
      activa: true,
      creadoEn: nowIso(),
    })
    .returning();

  return {
    id: created.id,
    usuarioId: created.usuarioId,
    nombre: created.nombre,
    slug: created.slug,
    activa: created.activa,
    cantidadLibros: 0,
    creadoEn: created.creadoEn,
  };
}

/**
 * Renombrar o activar/ocultar una disciplina propia.
 */
export async function actualizarDisciplina(
  actor: AuthUser,
  disciplinaId: number,
  input: unknown
): Promise<DisciplinaDTO> {
  await ensureAppSchema();
  const parsed = updateDisciplinaSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const [existing] = await db
    .select()
    .from(disciplinas)
    .where(eq(disciplinas.id, disciplinaId))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Disciplina no encontrada.');
  }
  if (existing.usuarioId !== actor.id) {
    throw new ApiError(
      403,
      'SIN_PERMISO',
      'No tenés permiso para modificar una disciplina de otra cuenta.'
    );
  }

  const activeBooks = await db
    .select({ total: sql<number>`count(*)` })
    .from(libros)
    .where(
      and(
        eq(libros.disciplinaId, disciplinaId),
        eq(libros.activo, true),
        eq(libros.creadoPorId, actor.id)
      )
    );

  const activeCount = Number(activeBooks[0]?.total ?? 0);

  if (parsed.data.activa === false && activeCount > 0) {
    throw new ApiError(
      409,
      'DISCIPLINA_EN_USO',
      `No se puede ocultar «${existing.nombre}» porque tiene ${activeCount} ${
        activeCount === 1 ? 'obra activa' : 'obras activas'
      }. Reasigná sus libros antes de ocultarla.`
    );
  }

  const updates: Partial<typeof disciplinas.$inferInsert> = {};

  if (parsed.data.nombre !== undefined) {
    const nombreClean = normalizeText(parsed.data.nombre);
    const slug = slugify(nombreClean);
    const dup = await db
      .select({ id: disciplinas.id })
      .from(disciplinas)
      .where(
        and(
          eq(disciplinas.usuarioId, actor.id),
          sql`(lower(${disciplinas.nombre}) = ${nombreClean.toLowerCase()} OR ${disciplinas.slug} = ${slug}) AND ${disciplinas.id} != ${disciplinaId}`
        )
      )
      .limit(1);

    if (dup.length > 0) {
      throw new ApiError(
        409,
        'DISCIPLINA_DUPLICADA',
        `Ya tenés otra disciplina llamada «${nombreClean}».`
      );
    }
    updates.nombre = nombreClean;
    updates.slug = slug;
  }

  if (parsed.data.activa !== undefined) {
    updates.activa = parsed.data.activa;
  }

  const [updated] = await db
    .update(disciplinas)
    .set(updates)
    .where(eq(disciplinas.id, disciplinaId))
    .returning();

  return {
    id: updated.id,
    usuarioId: updated.usuarioId,
    nombre: updated.nombre,
    slug: updated.slug,
    activa: updated.activa,
    cantidadLibros: activeCount,
    creadoEn: updated.creadoEn,
  };
}

/**
 * Eliminar definitivamente una disciplina propia (protegida si tiene obras activas).
 */
export async function eliminarDisciplina(
  actor: AuthUser,
  disciplinaId: number
): Promise<{ ok: true }> {
  await ensureAppSchema();

  const [existing] = await db
    .select()
    .from(disciplinas)
    .where(eq(disciplinas.id, disciplinaId))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Disciplina no encontrada.');
  }
  if (existing.usuarioId !== actor.id) {
    throw new ApiError(
      403,
      'SIN_PERMISO',
      'No tenés permiso para eliminar una disciplina de otra cuenta.'
    );
  }

  const activeBooks = await db
    .select({ total: sql<number>`count(*)` })
    .from(libros)
    .where(
      and(
        eq(libros.disciplinaId, disciplinaId),
        eq(libros.activo, true),
        eq(libros.creadoPorId, actor.id)
      )
    );

  const activeCount = Number(activeBooks[0]?.total ?? 0);
  if (activeCount > 0) {
    throw new ApiError(
      409,
      'DISCIPLINA_EN_USO',
      `No se puede eliminar «${existing.nombre}» porque tiene ${activeCount} ${
        activeCount === 1 ? 'libro activo' : 'libros activos'
      }. Cambialos de disciplina o dalos de baja primero.`
    );
  }

  await db.transaction(async (tx) => {
    // Limpiar libros ya dados de baja lógica que referencien esta disciplina antes de borrarla
    await tx
      .delete(libros)
      .where(
        and(
          eq(libros.disciplinaId, disciplinaId),
          eq(libros.activo, false),
          eq(libros.creadoPorId, actor.id)
        )
      );
    await tx.delete(disciplinas).where(eq(disciplinas.id, disciplinaId));
  });

  return { ok: true };
}
