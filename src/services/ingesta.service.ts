import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { eq } from 'drizzle-orm';
import {
  capitulosRenglones,
  db,
  disciplinas,
  libros,
  sesionesSubidaPdf,
  type PielLiteraria,
} from '@/db';
import { requireAdmin, type AuthUser } from '@/lib/auth';
import { ApiError, zodToApiError } from '@/lib/errors';
import {
  finalizarIngestaSchema,
  iniciarIngestaSchema,
  simularIngestaSchema,
} from '@/lib/schemas';
import { formatDurationFromLines, normalizeText, nowIso } from '@/lib/format';
import { extractPdfToEditorialContent } from '@/lib/pdf-extractor';
import { obtenerLibroPorId, type LibroDTO } from './libros.service';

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
  const dir = process.env.STORAGE_DIR || './storage/pdfs';
  return path.resolve(process.cwd(), dir);
}

function getChunksDir(token: string): string {
  // Sanitizar token UUID para prevenir traversal
  const safeToken = token.replace(/[^a-zA-Z0-9-]/g, '');
  return path.join(getStorageRoot(), '_chunks', safeToken);
}

/**
 * RF-I1 / Regla 2 y 4: Iniciar sesión de subida fraccionada en 20 bloques (hasta 500 MB).
 */
export async function iniciarIngestaPdf(
  actor: AuthUser,
  input: unknown
): Promise<{ token: string; totalBloques: number; expiraEn: string }> {
  requireAdmin(actor);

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
  const expiraEn = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(); // 2h

  await fs.mkdir(getChunksDir(token), { recursive: true });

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
 * RF-I1 / Regla 2 y 4: Recibir y persistir un bloque (idempotente para reintentos automáticos RI5).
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
  requireAdmin(actor);

  const [session] = await db
    .select()
    .from(sesionesSubidaPdf)
    .where(eq(sesionesSubidaPdf.token, token))
    .limit(1);

  if (!session) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Sesión de ingesta no encontrada.');
  }
  if (session.usuarioId !== actor.id) {
    throw new ApiError(403, 'SIN_PERMISO', 'Esta sesión de subida pertenece a otro administrador.');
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

  const chunkDir = getChunksDir(token);
  await fs.mkdir(chunkDir, { recursive: true });
  const chunkPath = path.join(chunkDir, `chunk-${String(indice).padStart(4, '0')}.part`);
  await fs.writeFile(chunkPath, chunkBuffer);

  // Leer los bloques presentes en disco evita race conditions (lost updates)
  // cuando el cliente transmite múltiples bloques en paralelo (RF-I1 / RI5).
  const files = await fs.readdir(chunkDir);
  const recibidosSet = new Set<number>();
  for (const f of files) {
    const match = f.match(/^chunk-(\d{4})\.part$/);
    if (match) {
      const idx = Number(match[1]);
      if (idx >= 0 && idx < session.totalBloques) {
        recibidosSet.add(idx);
      }
    }
  }

  const sorted = Array.from(recibidosSet).sort((a, b) => a - b);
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
 * RF-I2, RF-I3 / Regla 4 y 5: Verificar 20/20 bloques, ensamblar PDF, extraer texto/capítulos
 * y publicar libro + renglones + cerrar sesión en UNA ÚNICA TRANSACCIÓN ATÓMICA.
 */
export async function finalizarIngestaPdf(
  actor: AuthUser,
  token: string,
  input: unknown
): Promise<LibroDTO> {
  requireAdmin(actor);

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

  if (!disc) {
    throw new ApiError(422, 'VALIDACION', 'La disciplina seleccionada no existe.', [
      { campo: 'disciplinaId', mensaje: 'Seleccioná una disciplina válida.' },
    ]);
  }

  // Regla 4: Verificar contra el almacenamiento real que estén recibidos TODOS los bloques 0..N-1
  const chunkDir = getChunksDir(token);
  const diskFiles = await fs.readdir(chunkDir).catch(() => [] as string[]);
  const set = new Set<number>();
  for (const f of diskFiles) {
    const match = f.match(/^chunk-(\d{4})\.part$/);
    if (match) set.add(Number(match[1]));
  }
  for (let i = 0; i < session.totalBloques; i++) {
    if (!set.has(i)) {
      throw new ApiError(
        409,
        'BLOQUES_INCOMPLETOS',
        `Faltan bloques por recibir (${set.size}/${session.totalBloques}).`
      );
    }
  }

  // Ensamblar binario desde chunks
  const buffers: Buffer[] = [];
  for (let i = 0; i < session.totalBloques; i++) {
    const chunkPath = path.join(chunkDir, `chunk-${String(i).padStart(4, '0')}.part`);
    try {
      const part = await fs.readFile(chunkPath);
      buffers.push(part);
    } catch {
      throw new ApiError(
        409,
        'BLOQUES_INCOMPLETOS',
        `El bloque ${i} no se encuentra en almacenamiento temporal.`
      );
    }
  }

  const assembled = Buffer.concat(buffers);

  // Extraer capítulos y renglones editoriales reales (RF-I2 / RI1)
  let extracted;
  try {
    extracted = await extractPdfToEditorialContent(assembled);
  } catch (err) {
    await db
      .update(sesionesSubidaPdf)
      .set({ estado: 'fallido' })
      .where(eq(sesionesSubidaPdf.id, session.id));
    throw err;
  }

  // Persistir PDF ensamblado
  const storageRoot = getStorageRoot();
  await fs.mkdir(storageRoot, { recursive: true });
  const finalFileName = `${Date.now()}-${token.slice(0, 8)}.pdf`;
  const finalPath = path.join(storageRoot, finalFileName);
  await fs.writeFile(finalPath, assembled);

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

  // Regla 5: Publicación atómica en una única transacción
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
      ch.renglones.forEach((texto, idx) => {
        rowsToInsert.push({
          libroId: newBook.id,
          capituloIndex: ch.capituloIndex,
          capituloTitulo: ch.capituloTitulo,
          renglonIndex: idx,
          texto,
          creadoEn: now,
        });
      });
    }

    // Insertar en lotes para compatibilidad con límite de parámetros SQLite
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

  // Limpiar chunks temporales (best effort)
  await fs.rm(chunkDir, { recursive: true, force: true }).catch(() => {});

  return obtenerLibroPorId(createdBookId);
}

/**
 * RF-I2 (Demo 285 MB): Publicación atómica de volumen ilustrado de demostración.
 */
export async function simularIngestaDemo(
  actor: AuthUser,
  input: unknown
): Promise<LibroDTO> {
  requireAdmin(actor);

  const parsed = simularIngestaSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const [disc] = await db
    .select()
    .from(disciplinas)
    .where(eq(disciplinas.id, parsed.data.disciplinaId))
    .limit(1);

  if (!disc) {
    throw new ApiError(422, 'VALIDACION', 'La disciplina seleccionada no existe.', [
      { campo: 'disciplinaId', mensaje: 'Seleccioná una disciplina válida.' },
    ]);
  }

  const tituloClean = normalizeText(parsed.data.titulo);
  const autorClean = normalizeText(parsed.data.autor);
  const style = COVER_STYLES[parsed.data.pielPredeterminada];
  const now = nowIso();

  const sampleChapters = [
    {
      capituloIndex: 0,
      capituloTitulo: 'CAPÍTULO I · EDICIÓN RECIÉN INCORPORADA',
      renglones: [
        `Esta edición de «${tituloClean}» ha sido procesada por fragmentos desde su archivo ilustrado de ${parsed.data.tamanoMb} MB sin tiempos de espera.`,
        'Cada oración fue calibrada con márgenes editoriales y letra capitular para preservar el reposo visual de un libro impreso.',
        'Al activar el motor de audiolibro inferior, la luz cálida acompaña la lectura renglón por renglón mientras el resto descansa.',
        'Podés alternar entre cualquiera de las cuatro pieles literarias en vivo desde la barra superior y guardar notas exportables en Markdown.',
      ],
    },
    {
      capituloIndex: 1,
      capituloTitulo: 'CAPÍTULO II · ARQUITECTURA DE LA LUZ',
      renglones: [
        'Cuando el sol oblicuo atraviesa las celosías de piedra caliza, la página en papel de algodón revela su grano tibio sin deslumbrar.',
        'La ingeniería invisible de Biblioteca respeta esa misma proporción áurea para que leer un tratado extenso sea siempre un refugio.',
        'Cada pausa de la voz narradora coincide con la respiración natural de la puntuación clásica.',
      ],
    },
  ];

  const createdBookId = await db.transaction(async (tx) => {
    const [newBook] = await tx
      .insert(libros)
      .values({
        titulo: tituloClean,
        autor: autorClean,
        subtitulo:
          normalizeText(parsed.data.subtitulo) ||
          `Edición digital recién maquetada a partir de volumen PDF de ${parsed.data.tamanoMb} MB`,
        disciplinaId: parsed.data.disciplinaId,
        paginas: 364,
        tamanoMb: parsed.data.tamanoMb,
        duracionTexto: '7h 50m',
        lecturas: 0,
        pielPredeterminada: parsed.data.pielPredeterminada,
        escenaIndex: style.escena,
        colorLomo: style.lomo,
        colorAcento: style.acento,
        archivoRuta: null,
        activo: true,
        creadoPorId: actor.id,
        creadoEn: now,
      })
      .returning({ id: libros.id });

    const rowsToInsert: Array<typeof capitulosRenglones.$inferInsert> = [];
    for (const ch of sampleChapters) {
      ch.renglones.forEach((texto, idx) => {
        rowsToInsert.push({
          libroId: newBook.id,
          capituloIndex: ch.capituloIndex,
          capituloTitulo: ch.capituloTitulo,
          renglonIndex: idx,
          texto,
          creadoEn: now,
        });
      });
    }
    await tx.insert(capitulosRenglones).values(rowsToInsert);
    return newBook.id;
  });

  return obtenerLibroPorId(createdBookId);
}

/**
 * Helper exclusivo para el Seed y creación controlada con capítulos completos en transacción.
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
  requireAdmin(actor);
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
          creadoEn: now,
        });
      });
    });

    if (rows.length > 0) {
      await tx.insert(capitulosRenglones).values(rows);
    }

    return newBook.id;
  });

  return obtenerLibroPorId(createdBookId);
}
