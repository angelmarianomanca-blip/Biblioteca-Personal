import { and, asc, eq, sql } from 'drizzle-orm';
import { db, disciplinas, libros } from '@/db';
import { requireAdmin, type AuthUser } from '@/lib/auth';
import { ApiError, zodToApiError } from '@/lib/errors';
import { createDisciplinaSchema, updateDisciplinaSchema } from '@/lib/schemas';
import { normalizeText, nowIso, slugify } from '@/lib/format';

export interface DisciplinaDTO {
  id: number;
  nombre: string;
  slug: string;
  activa: boolean;
  cantidadLibros: number;
  creadoEn: string;
}

/**
 * RF-C4: Listado de disciplinas con conteo de volúmenes activos.
 */
export async function listarDisciplinas(options?: {
  soloActivas?: boolean;
}): Promise<DisciplinaDTO[]> {
  const rows = await db
    .select({
      id: disciplinas.id,
      nombre: disciplinas.nombre,
      slug: disciplinas.slug,
      activa: disciplinas.activa,
      creadoEn: disciplinas.creadoEn,
    })
    .from(disciplinas)
    .orderBy(asc(disciplinas.id));

  const counts = await db
    .select({
      disciplinaId: libros.disciplinaId,
      total: sql<number>`count(*)`,
    })
    .from(libros)
    .where(eq(libros.activo, true))
    .groupBy(libros.disciplinaId);

  const countMap = new Map<number, number>();
  for (const c of counts) {
    countMap.set(c.disciplinaId, Number(c.total));
  }

  const mapped: DisciplinaDTO[] = rows.map((r) => ({
    id: r.id,
    nombre: r.nombre,
    slug: r.slug,
    activa: r.activa,
    cantidadLibros: countMap.get(r.id) ?? 0,
    creadoEn: r.creadoEn,
  }));

  return options?.soloActivas ? mapped.filter((d) => d.activa) : mapped;
}

/**
 * RF-C4 / Regla 2 y 7: Alta de disciplina con unicidad normalizada.
 */
export async function crearDisciplina(
  actor: AuthUser,
  input: unknown
): Promise<DisciplinaDTO> {
  requireAdmin(actor);

  const parsed = createDisciplinaSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const nombreClean = normalizeText(parsed.data.nombre);
  const slug = slugify(nombreClean);

  const dup = await db
    .select({ id: disciplinas.id })
    .from(disciplinas)
    .where(
      sql`lower(${disciplinas.nombre}) = ${nombreClean.toLowerCase()} OR ${disciplinas.slug} = ${slug}`
    )
    .limit(1);

  if (dup.length > 0) {
    throw new ApiError(
      409,
      'DISCIPLINA_DUPLICADA',
      `La disciplina «${nombreClean}» ya existe en el catálogo.`
    );
  }

  const [created] = await db
    .insert(disciplinas)
    .values({
      nombre: nombreClean,
      slug,
      activa: true,
      creadoEn: nowIso(),
    })
    .returning();

  return {
    id: created.id,
    nombre: created.nombre,
    slug: created.slug,
    activa: created.activa,
    cantidadLibros: 0,
    creadoEn: created.creadoEn,
  };
}

/**
 * RF-C4 / Regla 2, 7 y 8: Renombrar o activar/ocultar disciplina.
 * Regla 8: Protege con 409 DISCIPLINA_EN_USO si se intenta desactivar teniendo libros activos.
 */
export async function actualizarDisciplina(
  actor: AuthUser,
  disciplinaId: number,
  input: unknown
): Promise<DisciplinaDTO> {
  requireAdmin(actor);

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

  const activeBooks = await db
    .select({ total: sql<number>`count(*)` })
    .from(libros)
    .where(and(eq(libros.disciplinaId, disciplinaId), eq(libros.activo, true)));

  const activeCount = Number(activeBooks[0]?.total ?? 0);

  // Regla 8: Protección de disciplinas en uso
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
        sql`(lower(${disciplinas.nombre}) = ${nombreClean.toLowerCase()} OR ${disciplinas.slug} = ${slug}) AND ${disciplinas.id} != ${disciplinaId}`
      )
      .limit(1);

    if (dup.length > 0) {
      throw new ApiError(
        409,
        'DISCIPLINA_DUPLICADA',
        `Ya existe otra disciplina llamada «${nombreClean}».`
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
    nombre: updated.nombre,
    slug: updated.slug,
    activa: updated.activa,
    cantidadLibros: activeCount,
    creadoEn: updated.creadoEn,
  };
}
