import crypto from 'crypto';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { asc, eq } from 'drizzle-orm';
import {
  bloquesSubidaPdf,
  capitulosRenglones,
  client,
  db,
  disciplinas,
  libros,
  sesionesSubidaPdf,
  type PielLiteraria,
} from '@/db';
import { ensureAppSchema } from '@/db/ensure-schema';
import type { AuthUser } from '@/lib/auth';
import { ApiError, zodToApiError } from '@/lib/errors';
import { finalizarIngestaSchema, iniciarIngestaSchema } from '@/lib/schemas';
import { formatDurationFromLines, normalizeText, nowIso } from '@/lib/format';
import {
  extractPdfToEditorialContent,
  structureEditorialText,
  type ExtractedChapter,
} from '@/lib/pdf-extractor';
import {
  obtenerContenidoLibro,
  obtenerLibroPorId,
  type LibroDTO,
} from './libros.service';

const MAX_BYTES = 500 * 1024 * 1024; // 500 MB

const COVER_STYLES: Record<PielLiteraria, { lomo: string; acento: string; escena: number }> = {
  marfil: {
    lomo: 'from-[#231C15] via-[#17120E] to-[#0E0B08]',
    acento: '#E5A962',
    escena: 0,
  },
  sepia: {
    lomo: 'from-[#2C2016] via-[#1C140E] to-[#100B08]',
    acento: '#E2B070',
    escena: 2,
  },
  nocturna: {
    lomo: 'from-[#1D1B18] via-[#13110F] to-[#0B0908]',
    acento: '#D86928',
    escena: 1,
  },
  bosque: {
    lomo: 'from-[#16221B] via-[#101813] to-[#090E0B]',
    acento: '#D6AE58',
    escena: 3,
  },
};

function getStorageRoot(): string {
  if (process.env.VERCEL === '1') {
    return path.join(os.tmpdir(), 'biblioteca-pdfs');
  }
  const dir = process.env.STORAGE_DIR || './storage/pdfs';
  return path.resolve(process.cwd(), dir);
}

/**
 * Iniciar sesión de subida fraccionada en 20 bloques (hasta 500 MB) para cualquier usuario autenticado.
 */
export async function iniciarIngestaPdf(
  actor: AuthUser,
  input: unknown
): Promise<{ token: string; totalBloques: number; expiraEn: string }> {
  await ensureAppSchema();

  const parsed = iniciarIngestaSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    if (
      first &&
      (first.path.includes('nombreArchivo') || first.path.includes('tamanoBytes'))
    ) {
      throw new ApiError(422, 'ARCHIVO_NO_VALIDO', first.message, [
        { campo: first.path.join('.'), mensaje: first.message },
      ]);
    }
    throw zodToApiError(parsed.error);
  }

  if (parsed.data.tamanoBytes > MAX_BYTES) {
    throw new ApiError(
      422,
      'ARCHIVO_NO_VALIDO',
      'El archivo excede el límite máximo permitido de 500 MB.'
    );
  }

  const token = crypto.randomUUID();
  const now = nowIso();
  const expiraEn = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

  await db.insert(sesionesSubidaPdf).values({
    token,
    usuarioId: actor.id,
    nombreArchivo: parsed.data.nombreArchivo,
    tamanoBytes: parsed.data.tamanoBytes,
    totalBloques: parsed.data.totalBloques,
    bloquesRecibidosJson: '[]',
    estado: 'en_curso',
    expiraEn,
    creadoEn: now,
  });

  return { token, totalBloques: parsed.data.totalBloques, expiraEn };
}

/**
 * Recibir y persistir un bloque en DB compartida (SQLite / Turso).
 */
export async function recibirBloquePdf(
  actor: AuthUser,
  token: string,
  indice: number,
  chunkBuffer: Buffer
): Promise<{
  indice: number;
  recibidos: number;
  totalBloques: number;
  porcentaje: number;
}> {
  await ensureAppSchema();

  const [session] = await db
    .select()
    .from(sesionesSubidaPdf)
    .where(eq(sesionesSubidaPdf.token, token))
    .limit(1);

  if (!session) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Sesión de ingesta no encontrada.');
  }
  if (session.usuarioId !== actor.id) {
    throw new ApiError(403, 'SIN_PERMISO', 'Esta sesión de subida pertenece a otra cuenta.');
  }
  if (session.estado === 'publicado') {
    throw new ApiError(409, 'BLOQUES_INCOMPLETOS', 'Esta sesión de ingesta ya fue publicada.');
  }
  if (!Number.isInteger(indice) || indice < 0 || indice >= session.totalBloques) {
    throw new ApiError(422, 'VALIDACION', 'Índice de bloque fuera de rango.', [
      {
        campo: 'indice',
        mensaje: `Debe estar entre 0 y ${session.totalBloques - 1}.`,
      },
    ]);
  }
  if (!chunkBuffer || chunkBuffer.length === 0) {
    throw new ApiError(422, 'ARCHIVO_NO_VALIDO', 'El bloque recibido está vacío.');
  }

  const base64Data = chunkBuffer.toString('base64');
  const now = nowIso();
  await client.execute({
    sql: `INSERT OR REPLACE INTO bloques_subida_pdf (session_token, indice, datos_base64, creado_en)
          VALUES (?, ?, ?, ?)`,
    args: [token, indice, base64Data, now],
  });

  const countRows = await db
    .select({ indice: bloquesSubidaPdf.indice })
    .from(bloquesSubidaPdf)
    .where(eq(bloquesSubidaPdf.sessionToken, token))
    .orderBy(asc(bloquesSubidaPdf.indice));

  const sorted = countRows.map((r) => r.indice);
  await db
    .update(sesionesSubidaPdf)
    .set({ bloquesRecibidosJson: JSON.stringify(sorted) })
    .where(eq(sesionesSubidaPdf.id, session.id));

  const porcentaje = Math.round((sorted.length / session.totalBloques) * 100);
  return {
    indice,
    recibidos: sorted.length,
    totalBloques: session.totalBloques,
    porcentaje,
  };
}

/**
 * Verificar 20/20 bloques, ensamblar PDF, aplicar Plantilla Editorial (+ IA opcional)
 * y publicar libro en la biblioteca personal del usuario autenticado.
 */
export async function finalizarIngestaPdf(
  actor: AuthUser,
  token: string,
  input: unknown
): Promise<LibroDTO> {
  await ensureAppSchema();

  const parsed = finalizarIngestaSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const [session] = await db
    .select()
    .from(sesionesSubidaPdf)
    .where(eq(sesionesSubidaPdf.token, token))
    .limit(1);

  if (!session) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Sesión de ingesta no encontrada.');
  }
  if (session.usuarioId !== actor.id) {
    throw new ApiError(403, 'SIN_PERMISO', 'No tenés permiso para finalizar esta sesión.');
  }

  const [disc] = await db
    .select()
    .from(disciplinas)
    .where(eq(disciplinas.id, parsed.data.disciplinaId))
    .limit(1);

  if (!disc || disc.usuarioId !== actor.id) {
    throw new ApiError(422, 'VALIDACION', 'La disciplina seleccionada no pertenece a tu biblioteca.', [
      { campo: 'disciplinaId', mensaje: 'Seleccioná una disciplina válida.' },
    ]);
  }

  const storedChunks = await db
    .select({
      indice: bloquesSubidaPdf.indice,
      datosBase64: bloquesSubidaPdf.datosBase64,
    })
    .from(bloquesSubidaPdf)
    .where(eq(bloquesSubidaPdf.sessionToken, token))
    .orderBy(asc(bloquesSubidaPdf.indice));

  const chunkMap = new Map<number, string>();
  for (const row of storedChunks) {
    chunkMap.set(row.indice, row.datosBase64);
  }
  for (let i = 0; i < session.totalBloques; i++) {
    if (!chunkMap.has(i)) {
      throw new ApiError(
        409,
        'BLOQUES_INCOMPLETOS',
        `Faltan bloques por recibir (${chunkMap.size}/${session.totalBloques}).`
      );
    }
  }

  const buffers: Buffer[] = [];
  for (let i = 0; i < session.totalBloques; i++) {
    buffers.push(Buffer.from(chunkMap.get(i)!, 'base64'));
  }

  const assembled = Buffer.concat(buffers);

  let extracted;
  try {
    extracted = await extractPdfToEditorialContent(assembled, {
      usarIA: parsed.data.usarIA,
    });
  } catch (err) {
    await db
      .update(sesionesSubidaPdf)
      .set({ estado: 'fallido' })
      .where(eq(sesionesSubidaPdf.id, session.id));
    throw err;
  }

  let finalFileName: string | null = null;
  if (process.env.VERCEL !== '1') {
    const storageRoot = getStorageRoot();
    await fs.mkdir(storageRoot, { recursive: true });
    finalFileName = `${Date.now()}-${token.slice(0, 8)}.pdf`;
    const finalPath = path.join(storageRoot, finalFileName);
    await fs.writeFile(finalPath, assembled);
  }

  const tamanoMb = Math.max(
    0.1,
    Number((assembled.length / (1024 * 1024)).toFixed(2))
  );
  const duracionTexto = formatDurationFromLines(
    extracted.totalRenglones,
    extracted.paginas
  );
  const style = COVER_STYLES[parsed.data.pielPredeterminada];
  const now = nowIso();
  const subtituloClean =
    normalizeText(parsed.data.subtitulo) ||
    `Edición digital maquetada desde PDF (${tamanoMb} MB · ${extracted.paginas} págs.)`;

  const createdBookId = await db.transaction(async (tx) => {
    const [newBook] = await tx
      .insert(libros)
      .values({
        titulo: normalizeText(parsed.data.titulo),
        autor: normalizeText(parsed.data.autor),
        subtitulo: subtituloClean,
        disciplinaId: parsed.data.disciplinaId,
        paginas: extracted.paginas,
        tamanoMb,
        duracionTexto,
        lecturas: 0,
        pielPredeterminada: parsed.data.pielPredeterminada,
        escenaIndex: style.escena,
        colorLomo: style.lomo,
        colorAcento: style.acento,
        archivoRuta: finalFileName,
        activo: true,
        creadoPorId: actor.id,
        creadoEn: now,
      })
      .returning({ id: libros.id });

    const rowsToInsert: Array<typeof capitulosRenglones.$inferInsert> = [];
    for (const ch of extracted.capitulos) {
      ch.renglones.forEach((line, idx) => {
        rowsToInsert.push({
          libroId: newBook.id,
          capituloIndex: ch.capituloIndex,
          capituloTitulo: ch.capituloTitulo,
          renglonIndex: idx,
          texto: line.texto,
          tipo: line.tipo,
          bloque: line.bloque,
          etiqueta: line.etiqueta,
          creadoEn: now,
        });
      });
    }

    const BATCH_SIZE = 100;
    for (let i = 0; i < rowsToInsert.length; i += BATCH_SIZE) {
      await tx.insert(capitulosRenglones).values(rowsToInsert.slice(i, i + BATCH_SIZE));
    }

    await tx
      .update(sesionesSubidaPdf)
      .set({ estado: 'publicado' })
      .where(eq(sesionesSubidaPdf.id, session.id));

    return newBook.id;
  });

  await db
    .delete(bloquesSubidaPdf)
    .where(eq(bloquesSubidaPdf.sessionToken, token))
    .catch(() => {});

  return obtenerLibroPorId(createdBookId, { usuarioId: actor.id });
}

/**
 * Helper para el Seed y creación controlada con capítulos completos en transacción.
 */
export async function crearLibroEditorialConCapitulos(
  actor: AuthUser,
  data: {
    titulo: string;
    autor: string;
    subtitulo: string;
    disciplinaId: number;
    paginas: number;
    tamanoMb: number;
    duracionTexto: string;
    lecturas: number;
    pielPredeterminada: PielLiteraria;
    escenaIndex: number;
    colorLomo: string;
    colorAcento: string;
    capitulos: Array<{ capituloTitulo: string; renglones: string[] }>;
  }
): Promise<LibroDTO> {
  await ensureAppSchema();
  const now = nowIso();

  const createdBookId = await db.transaction(async (tx) => {
    const [newBook] = await tx
      .insert(libros)
      .values({
        titulo: data.titulo,
        autor: data.autor,
        subtitulo: data.subtitulo,
        disciplinaId: data.disciplinaId,
        paginas: data.paginas,
        tamanoMb: data.tamanoMb,
        duracionTexto: data.duracionTexto,
        lecturas: data.lecturas,
        pielPredeterminada: data.pielPredeterminada,
        escenaIndex: data.escenaIndex,
        colorLomo: data.colorLomo,
        colorAcento: data.colorAcento,
        archivoRuta: null,
        activo: true,
        creadoPorId: actor.id,
        creadoEn: now,
      })
      .returning({ id: libros.id });

    const rows: Array<typeof capitulosRenglones.$inferInsert> = [];
    data.capitulos.forEach((ch, chIdx) => {
      ch.renglones.forEach((texto, rIdx) => {
        rows.push({
          libroId: newBook.id,
          capituloIndex: chIdx,
          capituloTitulo: ch.capituloTitulo,
          renglonIndex: rIdx,
          texto,
          tipo: 'parrafo',
          bloque: rIdx,
          etiqueta: null,
          creadoEn: now,
        });
      });
    });

    if (rows.length > 0) {
      await tx.insert(capitulosRenglones).values(rows);
    }

    return newBook.id;
  });

  return obtenerLibroPorId(createdBookId, { usuarioId: actor.id });
}

/**
 * Re-aplica la Plantilla Editorial (+ IA opcional) sobre un libro propio.
 */
export async function remaquetarLibroConPlantilla(
  actor: AuthUser,
  libroId: number,
  options?: { usarIA?: boolean }
): Promise<{
  libroId: number;
  capitulos: number;
  totalRenglones: number;
  iaAplicada: boolean;
  iaProveedor: string | null;
}> {
  await ensureAppSchema();

  const [book] = await db
    .select()
    .from(libros)
    .where(eq(libros.id, libroId))
    .limit(1);

  if (!book) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'La obra solicitada no existe.');
  }
  if (book.creadoPorId !== actor.id) {
    throw new ApiError(
      403,
      'SIN_PERMISO',
      'No tenés permiso para re-maquetar una obra de otra biblioteca.'
    );
  }

  let extractedCapitulos: ExtractedChapter[] | undefined;
  let totalRenglones = 0;
  let iaAplicada = false;
  let iaProveedor: string | null = null;

  if (book.archivoRuta && process.env.VERCEL !== '1') {
    const filePath = path.join(getStorageRoot(), path.basename(book.archivoRuta));
    const buf = await fs.readFile(filePath).catch(() => null);
    if (buf) {
      const res = await extractPdfToEditorialContent(buf, {
        usarIA: options?.usarIA !== false,
      });
      extractedCapitulos = res.capitulos;
      totalRenglones = res.totalRenglones;
      iaAplicada = res.iaAplicada;
      iaProveedor = res.iaProveedor;
    }
  }

  if (!extractedCapitulos) {
    const current = await obtenerContenidoLibro(libroId, { usuarioId: actor.id });
    const reconstructed = current.capitulos
      .map((ch) => {
        // Re-agrupar renglones por bloque para reconstruir párrafos completos y no oraciones sueltas
        const byBlock: Array<{ bloque: number; tipo: string; texts: string[] }> = [];
        for (const r of ch.renglones) {
          const last = byBlock[byBlock.length - 1];
          if (last && last.bloque === r.bloque && last.tipo === r.tipo && r.tipo !== 'subtitulo' && r.tipo !== 'lista') {
            last.texts.push(r.texto);
          } else {
            byBlock.push({ bloque: r.bloque, tipo: r.tipo, texts: [r.texto] });
          }
        }
        const body = byBlock.map((b) => b.texts.join(' ')).join('\n\n');
        const isSynthetic = /^CAP[IÍ]TULO\s+I\s*·\s*(EDICI[ÓO]N\s+DIGITAL|LECTURA\s+PRINCIPAL)$/i.test(
          ch.capituloTitulo.trim()
        );
        return isSynthetic ? body : `${ch.capituloTitulo}\n\n${body}`;
      })
      .join('\n\n');
    const res = await structureEditorialText(reconstructed, {
      usarIA: options?.usarIA !== false,
    });
    extractedCapitulos = res.capitulos;
    totalRenglones = res.totalRenglones;
    iaAplicada = res.iaAplicada;
    iaProveedor = res.iaProveedor;
  }

  if (!extractedCapitulos || extractedCapitulos.length === 0) {
    throw new ApiError(
      422,
      'PDF_SIN_TEXTO_EXTRAIBLE',
      'No se pudo re-estructurar el texto de esta obra.'
    );
  }

  const now = nowIso();
  await db.transaction(async (tx) => {
    await tx
      .delete(capitulosRenglones)
      .where(eq(capitulosRenglones.libroId, libroId));

    const rows: Array<typeof capitulosRenglones.$inferInsert> = [];
    for (const ch of extractedCapitulos) {
      ch.renglones.forEach((line, idx) => {
        rows.push({
          libroId,
          capituloIndex: ch.capituloIndex,
          capituloTitulo: ch.capituloTitulo,
          renglonIndex: idx,
          texto: line.texto,
          tipo: line.tipo,
          bloque: line.bloque,
          etiqueta: line.etiqueta,
          creadoEn: now,
        });
      });
    }

    const BATCH_SIZE = 100;
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      await tx.insert(capitulosRenglones).values(rows.slice(i, i + BATCH_SIZE));
    }
  });

  return {
    libroId,
    capitulos: extractedCapitulos.length,
    totalRenglones,
    iaAplicada,
    iaProveedor,
  };
}
