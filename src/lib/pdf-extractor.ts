import { ApiError } from './errors';

export interface ExtractedChapter {
  capituloIndex: number;
  capituloTitulo: string;
  renglones: string[];
}

export interface PdfExtractionResult {
  paginas: number;
  capitulos: ExtractedChapter[];
  totalRenglones: number;
}

/**
 * Limpia saltos de línea rotos, encabezados repetitivos de página y espacios extras.
 * Mitigación RI1 / RF-I2.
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
      !/^(cap[ií]tulo|chapter|parte|secci[oó]n|pr[oó]logo|ep[ií]logo|introducci[oó]n|carta|tema|unidad)/i.test(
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
 * (ej. "Índice", "Contenido", líneas tipo "Capítulo I ...... 5" o "1. Título ... 12")
 * y devuelve los títulos normalizados para respetarlos al segmentar la obra.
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
    // Línea típica de índice: "Capítulo I · El espacio ....... 12" o "1. Introducción 3"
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

/**
 * Tokeniza texto limpio en capítulos (respetando el índice del PDF leído)
 * y oraciones editoriales independientes listas para el Foco Óptico.
 */
export function tokenizeEditorialText(
  rawText: string,
  fallbackChapterTitle = 'CAPÍTULO I · EDICIÓN DIGITAL'
): ExtractedChapter[] {
  const cleaned = cleanRawText(rawText);
  if (!cleaned || cleaned.replace(/\s+/g, '').length < 15) {
    return [];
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

  const chapterHeadingRegex =
    /^(CAP[IÍ]TULO\s+[IVXLCDM\d]+.*|CHAPTER\s+[IVXLCDM\d]+.*|PR[OÓ]LOGO.*|EP[IÍ]LOGO.*|INTRODUCCI[OÓ]N.*|CONCLUSI[OÓ]N.*|CARTA\s+[IVXLCDM\d]+.*|PARTE\s+[IVXLCDM\d]+.*|SECCI[OÓ]N\s+[IVXLCDM\d]+.*|TEMA\s+\d+.*|UNIDAD\s+\d+.*|[IVXLCDM]{1,5}\.\s+[A-ZÁÉÍÓÚÑ].{2,80}|\d{1,2}\.\s+[A-ZÁÉÍÓÚÑ].{2,80})$/i;

  const isHeadingLine = (line: string): boolean => {
    if (!line || line.length > 110) return false;
    if (chapterHeadingRegex.test(line)) return true;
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

  const blocks = cleaned.split(/\n\n+/);
  const chapters: ExtractedChapter[] = [];
  let currentTitle = fallbackChapterTitle;
  let currentBuffer: string[] = [];

  const flushChapter = () => {
    const joined = currentBuffer.join(' ').replace(/\s+/g, ' ').trim();
    if (!joined) return;

    const rawSentences = joined
      .split(/(?<=[.!?»])\s+(?=[A-ZÁÉÍÓÚÑ«"¿¡0-9])/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 6);

    const renglones: string[] = [];
    for (const s of rawSentences) {
      if (s.length <= 280) {
        renglones.push(s);
      } else {
        const parts = s.split(/(?<=[;:])\s+/);
        for (const p of parts) {
          if (p.trim().length >= 6) renglones.push(p.trim());
        }
      }
    }

    if (renglones.length > 0) {
      chapters.push({
        capituloIndex: chapters.length,
        capituloTitulo: currentTitle.toUpperCase().slice(0, 120),
        renglones,
      });
    }
    currentBuffer = [];
  };

  for (const block of blocks) {
    const blockLines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const firstLine = blockLines[0] || '';

    // Saltar el bloque literal del índice original para no duplicarlo como texto de capítulo
    if (/^(índice|indice|tabla de contenidos|contenido|sumario|contents)$/i.test(firstLine)) {
      continue;
    }

    if (isHeadingLine(firstLine)) {
      flushChapter();
      currentTitle = firstLine;
      const rest = blockLines.slice(1).join(' ').trim();
      if (rest) currentBuffer.push(rest);
    } else {
      currentBuffer.push(blockLines.join(' ').trim());
    }
  }
  flushChapter();

  const capped: ExtractedChapter[] = [];
  let total = 0;
  for (const ch of chapters) {
    if (total >= 1500) break;
    const remaining = 1500 - total;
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
  return capped;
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
  return matches.join(' ');
}

export async function extractPdfToEditorialContent(
  buffer: Buffer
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

  const capitulos = tokenizeEditorialText(rawText);
  if (capitulos.length === 0) {
    throw new ApiError(
      422,
      'PDF_SIN_TEXTO_EXTRAIBLE',
      'El PDF no contiene una capa de texto legible o está dañado (OCR sobre escaneos puros está fuera de alcance en v1.0).'
    );
  }

  const totalRenglones = capitulos.reduce((acc, c) => acc + c.renglones.length, 0);
  return {
    paginas,
    capitulos,
    totalRenglones,
  };
}
