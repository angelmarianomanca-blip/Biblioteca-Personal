import type { TipoBloque } from '@/db/schema';
import { ApiError } from './errors';
import {
  classifyBlockHeuristic,
  refineBlocksWithAi,
  type RawEditorialBlock,
} from './editorial-ai';

export interface ExtractedLine {
  texto: string;
  tipo: TipoBloque;
  bloque: number;
  etiqueta: string | null;
}

export interface ExtractedChapter {
  capituloIndex: number;
  capituloTitulo: string;
  renglones: ExtractedLine[];
}

export interface PdfExtractionResult {
  paginas: number;
  capitulos: ExtractedChapter[];
  totalRenglones: number;
  iaAplicada: boolean;
  iaProveedor: string | null;
}

/**
 * Limpia encabezados repetitivos de página, números de página sueltos y cortes de palabra,
 * preservando saltos estructurales entre títulos, subtítulos, listas y bloques.
 */
function cleanRawText(raw: string): string {
  const lines = raw
    .replace(/\r\n/g, '\n')
    .replace(/\f/g, '\n\n')
    .split('\n')
    .map((l) => l.trim());

  const freq = new Map<string, number>();
  for (const l of lines) {
    if (l.length > 0 && l.length < 75) {
      freq.set(l, (freq.get(l) || 0) + 1);
    }
  }

  const cleaned: string[] = [];
  for (const l of lines) {
    if (!l) {
      cleaned.push('');
      continue;
    }
    if (/^(pág\.?\s*)?\d{1,4}$/i.test(l)) continue;
    if (
      (freq.get(l) || 0) >= 4 &&
      !/^(cap[ií]tulo|chapter|parte|secci[oó]n|pr[oó]logo|ep[ií]logo|introducci[oó]n|carta|tema|unidad|d[ií]a\s+\d+)/i.test(
        l
      )
    ) {
      continue;
    }
    cleaned.push(l);
  }

  return cleaned
    .join('\n')
    .replace(/([a-zA-ZáéíóúñÁÉÍÓÚÑ,])-\n([a-zA-ZáéíóúñÁÉÍÓÚÑ])/g, '$1$2')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Detecta un bloque de Índice / Tabla de Contenidos al comienzo del PDF
 * y devuelve los títulos para respetarlos como capítulos reales.
 */
function extractTocTitles(cleanedText: string): string[] {
  const lines = cleanedText.split('\n').map((l) => l.trim());
  const tocStart = lines.findIndex((l) =>
    /^(índice|indice|tabla de contenidos|contenido|sumario|contents)$/i.test(l)
  );
  if (tocStart === -1 || tocStart > 80) return [];

  const titles: string[] = [];
  for (let i = tocStart + 1; i < Math.min(lines.length, tocStart + 65); i++) {
    const line = lines[i];
    if (!line) {
      if (titles.length >= 2) break;
      continue;
    }
    const m = line.match(/^(.{3,95}?)\s*(?:\.{2,}|…|\s{2,})\s*\d{1,4}$/);
    if (m) {
      const title = m[1].replace(/[.\s]+$/, '').trim();
      if (title.length >= 3) titles.push(title);
    } else if (titles.length >= 2 && line.length > 90) {
      break;
    }
  }
  return titles;
}

const CHAPTER_HEADING_REGEX =
  /^(CAP[IÍ]TULO\s+[IVXLCDM\d]+.*|CHAPTER\s+[IVXLCDM\d]+.*|D[IÍ]A\s+\d+.*|LECCI[OÓ]N\s+\d+.*|M[OÓ]DULO\s+[IVXLCDM\d]+.*|PR[OÓ]LOGO.*|EP[IÍ]LOGO.*|INTRODUCCI[OÓ]N.*|CONCLUSI[OÓ]N.*|CARTA\s+[IVXLCDM\d]+.*|PARTE\s+[IVXLCDM\d]+.*|SECCI[OÓ]N\s+[IVXLCDM\d]+.*|TEMA\s+\d+.*|UNIDAD\s+\d+.*|[IVXLCDM]{1,5}\.\s+[A-ZÁÉÍÓÚÑ].{2,80})$/i;

const SPECIAL_LINE_START_REGEX =
  /^(pr[áa]ctica|ejercicio|actividad|desaf[ií]o|aplicaci[oó]n|para\s+practicar|tarea|taller|ejemplo|caso\s+pr[áa]ctico|caso\s+de\s+estudio|ilustraci[oó]n|comentario|reflexi[oó]n|an[áa]lisis|meditaci[oó]n|para\s+reflexionar|oraci[oó]n|plegaria|nota|importante|atenci[oó]n|advertencia|recuerda|recordatorio|consejo|tip|dato\s+clave|observaci[oó]n|definici[oó]n|concepto|glosario|cita|vers[ií]culo|lectura\s+b[ií]blica|ep[ií]grafe)\b/i;

const LIST_LINE_REGEX = /^([•●▪▸‣\-–—*]\s+|\d{1,2}[).]\s+|[a-zA-Z][).]\s+)/;
const SUBHEADING_NUM_REGEX = /^\d{1,2}\.\d{1,2}(\.\d{1,2})?\s+.{2,95}$/;

/**
 * Divide un bloque crudo en sub-bloques lógicos cuando el PDF no usó doble salto
 * entre un encabezado, una lista o un recuadro de ejemplo/práctica.
 */
function splitRawParagraphToUnits(block: string): string[] {
  const lines = block
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length <= 1) return lines;

  const units: string[] = [];
  let acc: string[] = [];

  const flush = () => {
    if (acc.length > 0) {
      units.push(acc.join(' ').trim());
      acc = [];
    }
  };

  for (const line of lines) {
    const isStandaloneHeading =
      CHAPTER_HEADING_REGEX.test(line) ||
      SUBHEADING_NUM_REGEX.test(line) ||
      (line.length >= 4 &&
        line.length <= 80 &&
        !/[.;,!?]$/.test(line) &&
        line.split(/\s+/).length <= 9 &&
        (line === line.toUpperCase() || /^[A-ZÁÉÍÓÚÑ]/.test(line)));

    const startsSpecial =
      SPECIAL_LINE_START_REGEX.test(line) && /[:.\-—–]/.test(line.slice(0, 42));
    const isList = LIST_LINE_REGEX.test(line);

    if (isStandaloneHeading) {
      flush();
      units.push(line);
    } else if (isList) {
      flush();
      units.push(line);
    } else if (startsSpecial) {
      flush();
      acc.push(line);
    } else {
      acc.push(line);
    }
  }
  flush();
  return units;
}

/**
 * Divide un bloque de texto en oraciones para el Foco Óptico conservando
 * su mismo tipo semántico, etiqueta e índice de bloque para re-agruparlo visualmente.
 */
function splitBlockIntoSentences(
  text: string,
  tipo: TipoBloque
): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  // Títulos, subtítulos e ítems de lista no se trocean por oración
  if (tipo === 'titulo' || tipo === 'subtitulo' || tipo === 'lista') {
    return [clean];
  }

  const rawSentences = clean
    .split(/(?<=[.!?»])\s+(?=[A-ZÁÉÍÓÚÑ«"“¿¡0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);

  if (rawSentences.length === 0) return [clean];

  const out: string[] = [];
  for (const s of rawSentences) {
    if (s.length <= 280) {
      out.push(s);
    } else {
      const parts = s.split(/(?<=[;:])\s+/);
      for (const p of parts) {
        if (p.trim().length >= 4) out.push(p.trim());
      }
    }
  }
  return out.length > 0 ? out : [clean];
}

/**
 * Aplica la Plantilla Editorial completa (detección de índice, títulos, subtítulos,
 * ejemplos, prácticas, comentarios, citas, notas, definiciones, listas y oraciones)
 * con refinamiento opcional por IA (Gemini / OpenAI).
 */
export async function structureEditorialText(
  rawText: string,
  options?: {
    fallbackChapterTitle?: string;
    usarIA?: boolean;
  }
): Promise<{
  capitulos: ExtractedChapter[];
  totalRenglones: number;
  iaAplicada: boolean;
  iaProveedor: string | null;
}> {
  const fallbackChapterTitle =
    options?.fallbackChapterTitle ?? 'CAPÍTULO I · EDICIÓN DIGITAL';
  const cleaned = cleanRawText(rawText);
  if (!cleaned || cleaned.replace(/\s+/g, '').length < 15) {
    return { capitulos: [], totalRenglones: 0, iaAplicada: false, iaProveedor: null };
  }

  const tocTitles = extractTocTitles(cleaned);
  const tocNormalized = new Set(
    tocTitles.map((t) =>
      t
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim()
    )
  );

  const isChapterHeading = (line: string): boolean => {
    if (!line || line.length > 115) return false;
    if (CHAPTER_HEADING_REGEX.test(line)) return true;
    if (tocNormalized.size > 0) {
      const norm = line
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
      if (tocNormalized.has(norm)) return true;
    }
    return false;
  };

  // 1. Extraer unidades crudas y pre-clasificar con heurística
  const rawParagraphs = cleaned.split(/\n\n+/);
  const preBlocks: RawEditorialBlock[] = [];

  for (const para of rawParagraphs) {
    const firstLine = para.split('\n')[0]?.trim() || '';
    if (
      /^(índice|indice|tabla de contenidos|contenido|sumario|contents)$/i.test(
        firstLine
      )
    ) {
      continue;
    }

    const units = splitRawParagraphToUnits(para);
    for (const unit of units) {
      if (!unit) continue;
      if (isChapterHeading(unit)) {
        preBlocks.push({ tipo: 'titulo', etiqueta: null, texto: unit });
      } else {
        preBlocks.push(classifyBlockHeuristic(unit));
      }
    }
  }

  // 2. Refinar con IA si hay API key configurada y usarIA !== false
  const refined = await refineBlocksWithAi(preBlocks, options?.usarIA !== false);

  // 3. Agrupar en capítulos por cada bloque tipo "titulo" y tokenizar oraciones
  const chapters: ExtractedChapter[] = [];
  let currentTitle = fallbackChapterTitle;
  let currentLines: ExtractedLine[] = [];
  let blockCounter = 0;

  const flushChapter = () => {
    if (currentLines.length > 0) {
      chapters.push({
        capituloIndex: chapters.length,
        capituloTitulo: currentTitle.toUpperCase().slice(0, 120),
        renglones: currentLines,
      });
      currentLines = [];
      blockCounter = 0;
    }
  };

  for (const blk of refined.blocks) {
    if (blk.tipo === 'titulo') {
      flushChapter();
      currentTitle = blk.texto;
      continue;
    }

    const sentences = splitBlockIntoSentences(blk.texto, blk.tipo);
    const thisBlockId = blockCounter++;
    sentences.forEach((sentence, sIdx) => {
      currentLines.push({
        texto: sentence,
        tipo: blk.tipo,
        bloque: thisBlockId,
        // Guardar la etiqueta solo en el primer renglón del bloque
        etiqueta: sIdx === 0 ? blk.etiqueta : null,
      });
    });
  }
  flushChapter();

  // Tope de seguridad de 1800 renglones para mantener apertura < 1s
  const capped: ExtractedChapter[] = [];
  let total = 0;
  for (const ch of chapters) {
    if (total >= 1800) break;
    const remaining = 1800 - total;
    const sliced = ch.renglones.slice(0, remaining);
    if (sliced.length > 0) {
      capped.push({
        capituloIndex: capped.length,
        capituloTitulo: ch.capituloTitulo,
        renglones: sliced,
      });
      total += sliced.length;
    }
  }

  return {
    capitulos: capped,
    totalRenglones: total,
    iaAplicada: refined.aiApplied,
    iaProveedor: refined.provider,
  };
}

function fallbackExtractPdfLiteralText(buffer: Buffer): string {
  const latin1 = buffer.toString('latin1');
  const matches: string[] = [];
  const tjRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g;
  let m: RegExpExecArray | null;
  while ((m = tjRegex.exec(latin1)) !== null) {
    const decoded = m[1]
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\n')
      .replace(/\\t/g, ' ')
      .replace(/\\\(/g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\');
    if (decoded.trim()) matches.push(decoded);
  }
  return matches.join('\n\n');
}

export async function extractPdfToEditorialContent(
  buffer: Buffer,
  options?: { usarIA?: boolean }
): Promise<PdfExtractionResult> {
  const header = buffer.subarray(0, 8).toString('ascii');
  if (!header.includes('%PDF-')) {
    throw new ApiError(
      422,
      'ARCHIVO_NO_VALIDO',
      'El archivo ensamblado no tiene una cabecera PDF válida (%PDF-).'
    );
  }

  let rawText = '';
  let paginas = 1;

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse/lib/pdf-parse.js') as (
      dataBuffer: Buffer
    ) => Promise<{ text: string; numpages: number }>;
    const parsed = await pdfParse(buffer);
    rawText = parsed.text || '';
    paginas = Math.max(1, parsed.numpages || 1);
  } catch {
    rawText = fallbackExtractPdfLiteralText(buffer);
    paginas = 1;
  }

  if (!rawText || rawText.trim().length < 15) {
    const fb = fallbackExtractPdfLiteralText(buffer);
    if (fb && fb.trim().length >= 15) {
      rawText = fb;
    }
  }

  const structured = await structureEditorialText(rawText, {
    usarIA: options?.usarIA !== false,
  });

  if (structured.capitulos.length === 0) {
    throw new ApiError(
      422,
      'PDF_SIN_TEXTO_EXTRAIBLE',
      'El PDF no contiene una capa de texto legible o está dañado (OCR sobre escaneos puros está fuera de alcance en v1.0).'
    );
  }

  return {
    paginas,
    capitulos: structured.capitulos,
    totalRenglones: structured.totalRenglones,
    iaAplicada: structured.iaAplicada,
    iaProveedor: structured.iaProveedor,
  };
}
