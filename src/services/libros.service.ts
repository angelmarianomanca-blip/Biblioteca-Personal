import { and, asc, desc, eq, sql } from 'drizzle-orm';
import {
  capitulosRenglones,
  db,
  disciplinas,
  libros,
  type PielLiteraria,
  type TipoBloque,
} from '@/db';
import { ensureAppSchema } from '@/db/ensure-schema';
import type { AuthUser } from '@/lib/auth';
import { ApiError, zodToApiError } from '@/lib/errors';
import { updateLibroSchema } from '@/lib/schemas';
import { normalizeText } from '@/lib/format';

export interface LibroDTO {
  id: number;
  titulo: string;
  autor: string;
  subtitulo: string;
  disciplinaId: number;
  disciplinaNombre: string;
  disciplinaSlug: string;
  paginas: number;
  tamanoMb: number;
  duracionTexto: string;
  lecturas: number;
  pielPredeterminada: PielLiteraria;
  escenaIndex: number;
  colorLomo: string;
  colorAcento: string;
  activo: boolean;
  creadoPorId: number | null;
  creadoEn: string;
}

export interface RenglonContenidoDTO {
  renglonIndex: number;
  texto: string;
  tipo: TipoBloque;
  bloque: number;
  etiqueta: string | null;
}

export interface CapituloContenidoDTO {
  capituloIndex: number;
  capituloTitulo: string;
  renglones: RenglonContenidoDTO[];
}

export interface IndiceItemDTO {
  nivel: 1 | 2;
  titulo: string;
  capituloIndex: number;
  renglonIndex: number;
}

export interface LibroContenidoDTO {
  libro: LibroDTO;
  capitulos: CapituloContenidoDTO[];
  indice: IndiceItemDTO[];
  totalRenglones: number;
}

/**
 * Listado de catálogo con búsqueda, filtro por disciplina, orden y paginación.
 * Cuando se indica usuarioId, devuelve exclusivamente las obras de esa cuenta.
 */
export async function listarLibros(params?: {
  usuarioId?: number;
  q?: string;
  disciplina?: string;
  disciplinaId?: number;
  orden?: 'recent' | 'reads' | 'title' | 'pages';
  incluirInactivos?: boolean;
  page?: number;
  pageSize?: number;
}): Promise<{ data: LibroDTO[]; page: number; pageSize: number; total: number }> {
  await ensureAppSchema();
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params?.pageSize ?? 20));
  const q = (params?.q ?? '').trim().toLowerCase();
  const discFilter = (params?.disciplina ?? '').trim().toLowerCase();

  const conditions = [];
  if (params?.usuarioId !== undefined) {
    conditions.push(eq(libros.creadoPorId, params.usuarioId));
  }
  if (!params?.incluirInactivos) {
    conditions.push(eq(libros.activo, true));
  }
  if (params?.disciplinaId) {
    conditions.push(eq(libros.disciplinaId, params.disciplinaId));
  }

  const baseQuery = db
    .select({
      id: libros.id,
      titulo: libros.titulo,
      autor: libros.autor,
      subtitulo: libros.subtitulo,
      disciplinaId: libros.disciplinaId,
      disciplinaNombre: disciplinas.nombre,
      disciplinaSlug: disciplinas.slug,
      disciplinaActiva: disciplinas.activa,
      paginas: libros.paginas,
      tamanoMb: libros.tamanoMb,
      duracionTexto: libros.duracionTexto,
      lecturas: libros.lecturas,
      pielPredeterminada: libros.pielPredeterminada,
      escenaIndex: libros.escenaIndex,
      colorLomo: libros.colorLomo,
      colorAcento: libros.colorAcento,
      activo: libros.activo,
      creadoPorId: libros.creadoPorId,
      creadoEn: libros.creadoEn,
    })
    .from(libros)
    .innerJoin(disciplinas, eq(libros.disciplinaId, disciplinas.id));

  const rows =
    conditions.length > 0
      ? await baseQuery.where(and(...conditions)).orderBy(desc(libros.id))
      : await baseQuery.orderBy(desc(libros.id));

  let filtered = rows.filter((r) => {
    if (
      discFilter &&
      discFilter !== 'todas' &&
      r.disciplinaNombre.toLowerCase() !== discFilter &&
      r.disciplinaSlug.toLowerCase() !== discFilter
    ) {
      return false;
    }
    if (q) {
      const hit =
        r.titulo.toLowerCase().includes(q) ||
        r.autor.toLowerCase().includes(q) ||
        r.subtitulo.toLowerCase().includes(q) ||
        r.disciplinaNombre.toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const orden = params?.orden ?? 'recent';
  filtered = [...filtered].sort((a, b) => {
    if (orden === 'reads') return b.lecturas - a.lecturas;
    if (orden === 'title') return a.titulo.localeCompare(b.titulo, 'es');
    if (orden === 'pages') return b.paginas - a.paginas;
    return b.id - a.id;
  });

  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const data: LibroDTO[] = filtered.slice(start, start + pageSize).map((r) => ({
    id: r.id,
    titulo: r.titulo,
    autor: r.autor,
    subtitulo: r.subtitulo,
    disciplinaId: r.disciplinaId,
    disciplinaNombre: r.disciplinaNombre,
    disciplinaSlug: r.disciplinaSlug,
    paginas: r.paginas,
    tamanoMb: r.tamanoMb,
    duracionTexto: r.duracionTexto,
    lecturas: r.lecturas,
    pielPredeterminada: r.pielPredeterminada,
    escenaIndex: r.escenaIndex,
    colorLomo: r.colorLomo,
    colorAcento: r.colorAcento,
    activo: r.activo,
    creadoPorId: r.creadoPorId,
    creadoEn: r.creadoEn,
  }));

  return { data, page, pageSize, total };
}

/**
 * Obtener metadatos de una obra por ID verificando propiedad cuando se pasa usuarioId.
 */
export async function obtenerLibroPorId(
  libroId: number,
  options?: { usuarioId?: number; incluirInactivos?: boolean }
): Promise<LibroDTO> {
  await ensureAppSchema();
  const rows = await db
    .select({
      id: libros.id,
      titulo: libros.titulo,
      autor: libros.autor,
      subtitulo: libros.subtitulo,
      disciplinaId: libros.disciplinaId,
      disciplinaNombre: disciplinas.nombre,
      disciplinaSlug: disciplinas.slug,
      paginas: libros.paginas,
      tamanoMb: libros.tamanoMb,
      duracionTexto: libros.duracionTexto,
      lecturas: libros.lecturas,
      pielPredeterminada: libros.pielPredeterminada,
      escenaIndex: libros.escenaIndex,
      colorLomo: libros.colorLomo,
      colorAcento: libros.colorAcento,
      activo: libros.activo,
      creadoPorId: libros.creadoPorId,
      creadoEn: libros.creadoEn,
    })
    .from(libros)
    .innerJoin(disciplinas, eq(libros.disciplinaId, disciplinas.id))
    .where(eq(libros.id, libroId))
    .limit(1);

  const row = rows[0];
  if (!row || (!options?.incluirInactivos && !row.activo)) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'La obra solicitada no existe.');
  }
  if (
    options?.usuarioId !== undefined &&
    row.creadoPorId !== options.usuarioId
  ) {
    throw new ApiError(
      403,
      'SIN_PERMISO',
      'Esta obra pertenece a otra biblioteca privada.'
    );
  }

  return row;
}

/**
 * Obtener capítulos, subtítulos e índice jerárquico de una obra.
 */
export async function obtenerContenidoLibro(
  libroId: number,
  options?: { usuarioId?: number }
): Promise<LibroContenidoDTO> {
  await ensureAppSchema();

  // Ejecutar consulta de metadatos del libro y renglones en PARALELO (ahorra 1 round-trip completo)
  const [libro, rows] = await Promise.all([
    obtenerLibroPorId(libroId, {
      usuarioId: options?.usuarioId,
    }),
    db
      .select({
        capituloIndex: capitulosRenglones.capituloIndex,
        capituloTitulo: capitulosRenglones.capituloTitulo,
        renglonIndex: capitulosRenglones.renglonIndex,
        texto: capitulosRenglones.texto,
        tipo: capitulosRenglones.tipo,
        bloque: capitulosRenglones.bloque,
        etiqueta: capitulosRenglones.etiqueta,
      })
      .from(capitulosRenglones)
      .where(eq(capitulosRenglones.libroId, libroId))
      .orderBy(
        asc(capitulosRenglones.capituloIndex),
        asc(capitulosRenglones.renglonIndex)
      ),
  ]);

  const chapterMap = new Map<number, CapituloContenidoDTO>();
  for (const r of rows) {
    let ch = chapterMap.get(r.capituloIndex);
    if (!ch) {
      ch = {
        capituloIndex: r.capituloIndex,
        capituloTitulo: r.capituloTitulo,
        renglones: [],
      };
      chapterMap.set(r.capituloIndex, ch);
    }
    ch.renglones.push({
      renglonIndex: r.renglonIndex,
      texto: r.texto,
      tipo: (r.tipo ?? 'parrafo') as TipoBloque,
      bloque: r.bloque ?? r.renglonIndex,
      etiqueta: r.etiqueta ?? null,
    });
  }

  const capitulos = Array.from(chapterMap.values()).sort(
    (a, b) => a.capituloIndex - b.capituloIndex
  );

  const indice: IndiceItemDTO[] = [];
  for (const ch of capitulos) {
    indice.push({
      nivel: 1,
      titulo: ch.capituloTitulo,
      capituloIndex: ch.capituloIndex,
      renglonIndex: 0,
    });
    ch.renglones.forEach((r, idx) => {
      if (r.tipo === 'subtitulo') {
        indice.push({
          nivel: 2,
          titulo: r.texto,
          capituloIndex: ch.capituloIndex,
          renglonIndex: idx,
        });
      }
    });
  }

  return {
    libro,
    capitulos,
    indice,
    totalRenglones: rows.length,
  };
}

/**
 * Editar metadatos o dar de baja lógica una obra propia.
 */
export async function actualizarLibro(
  actor: AuthUser,
  libroId: number,
  input: unknown
): Promise<LibroDTO> {
  await ensureAppSchema();
  const parsed = updateLibroSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const [existing] = await db
    .select()
    .from(libros)
    .where(eq(libros.id, libroId))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Obra no encontrada.');
  }
  if (existing.creadoPorId !== actor.id) {
    throw new ApiError(
      403,
      'SIN_PERMISO',
      'No tenés permiso para modificar una obra de otra biblioteca.'
    );
  }

  if (parsed.data.disciplinaId !== undefined) {
    const [disc] = await db
      .select({ id: disciplinas.id, usuarioId: disciplinas.usuarioId })
      .from(disciplinas)
      .where(eq(disciplinas.id, parsed.data.disciplinaId))
      .limit(1);
    if (!disc || disc.usuarioId !== actor.id) {
      throw new ApiError(422, 'VALIDACION', 'La disciplina seleccionada no pertenece a tu biblioteca.', [
        { campo: 'disciplinaId', mensaje: 'Disciplina inválida.' },
      ]);
    }
  }

  const updates: Partial<typeof libros.$inferInsert> = {};
  if (parsed.data.titulo !== undefined) updates.titulo = normalizeText(parsed.data.titulo);
  if (parsed.data.autor !== undefined) updates.autor = normalizeText(parsed.data.autor);
  if (parsed.data.subtitulo !== undefined) updates.subtitulo = normalizeText(parsed.data.subtitulo);
  if (parsed.data.disciplinaId !== undefined) updates.disciplinaId = parsed.data.disciplinaId;
  if (parsed.data.pielPredeterminada !== undefined) updates.pielPredeterminada = parsed.data.pielPredeterminada;
  if (parsed.data.activo !== undefined) updates.activo = parsed.data.activo;

  await db.update(libros).set(updates).where(eq(libros.id, libroId));

  return obtenerLibroPorId(libroId, {
    usuarioId: actor.id,
    incluirInactivos: true,
  });
}

/**
 * Contador de lecturas auditable sobre una obra propia.
 */
export async function registrarLectura(
  actor: AuthUser,
  libroId: number
): Promise<{ libroId: number; lecturas: number }> {
  if (!actor || !actor.activo) {
    throw new ApiError(401, 'NO_AUTENTICADO', 'Sesión inválida.');
  }

  const [updated] = await db
    .update(libros)
    .set({ lecturas: sql`${libros.lecturas} + 1` })
    .where(
      and(
        eq(libros.id, libroId),
        eq(libros.activo, true),
        eq(libros.creadoPorId, actor.id)
      )
    )
    .returning({ id: libros.id, lecturas: libros.lecturas });

  if (!updated) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Obra no encontrada.');
  }

  return { libroId: updated.id, lecturas: updated.lecturas };
}
