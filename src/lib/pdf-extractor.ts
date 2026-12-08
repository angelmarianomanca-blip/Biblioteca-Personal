import type { TipoBloque } from '@/db/schema';
import { ApiError } from './errors';
import {
  classifyBlockHeuristic,
  isValidEditorialSubtitle,
  refineBlocksWithAi,
  type RawEditorialBlock,
} from './editorial-ai';
import { formatearTituloEditorial } from './estructura';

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

const DANGLING_END_WORD =
  /\b(a|al|ante|bajo|con|contra|de|del|desde|e|el|en|entre|es|esta|este|fue|ha|hacia|hasta|la|las|lo|los|ni|o|para|pero|por|que|se|sin|sobre|son|su|sus|u|un|una|unas|unos|y)$/i;

// Números romanos reales de capítulos (I..XXXIX), jamás C., D., L., M. que son incisos alfabéticos
const TRUE_ROMAN_CHAPTER_PREFIX = /^(?:X{1,3}(?:IX|IV|V?I{0,3})|IX|IV|V?I{1,3})\.\s+/;

/**
 * Detecta si una línea es un título real de capítulo/sección principal.
 * CUIDADO: los números romanos se validan estrictamente en I..XXXIX mayúscula para jamás
 * confundir "c. Conecta...", "C. Estilo Diferente", "D. Doctrinas...", ni "capítulo de Efesios".
 */
function isTrueChapterHeading(
  rawLine: string,
  options?: { allowRomanChapters?: boolean }
): boolean {
  const line = rawLine.replace(/\s+/g, ' ').trim();
  if (!line || line.length < 3 || line.length > 96) return false;
  if (DANGLING_END_WORD.test(line)) return false;
  if (!/^[A-ZÁÉÍÓÚÑ0-9]/.test(line)) return false;

  // Descartar encabezados pegados sin espacio de exportación anterior (ej. "Día 27 · ...HECHOS 4:22-31")
  if (/[a-záéíóúñ][A-ZÁÉÍÓÚÑ]{2,}/.test(line)) return false;

  // 1. CAPÍTULO / CHAPTER / DÍA / LECCIÓN / MÓDULO / PARTE / UNIDAD / TEMA / SECCIÓN / CARTA
  const kwMatch = line.match(
    /^(CAP[IÍ]TULO|CHAPTER|D[IÍ]A|LECCI[OÓ]N|M[OÓ]DULO|PARTE|UNIDAD|TEMA|SECCI[OÓ]N|CARTA)\s+(.+)$/i
  );
  if (kwMatch) {
    const rest = kwMatch[2].trim();
    if (/^(\d{1,3}(?::\d+(?:-\d+(?::\d+)?)?)?|(?:X{1,3}(?:IX|IV|V?I{0,3})|IX|IV|V?I{1,3}))(?:\s*[:.\-–—·]|\s*$|\s+[A-ZÁÉÍÓÚÑ])/.test(rest)) {
      if (/\(\d+\s+de\s+\d+\)\s*\d*$/i.test(line)) return false;
      return true;
    }
    return false;
  }

  // 2. Secciones front/back matter conocidas en línea independiente
  if (
    /^(INTRODUCCI[OÓ]N|PR[OÓ]LOGO|PREFACIO|EP[IÍ]LOGO|CONCLUSI[OÓ]N|AP[ÉE]NDICE|BIBLIOGRAF[IÍ]A|BIT[ÁA]CORA\s+DE\s+LA\s+.+|PETICIONES\s+Y\s+RESPUESTAS.+)$/i.test(
      line
    ) &&
    line.length <= 72
  ) {
    return true;
  }

  // 3. Numeración romana real (I..XXXIX) seguida de título en MAYÚSCULAS o Title Case
  if (options?.allowRomanChapters !== false && TRUE_ROMAN_CHAPTER_PREFIX.test(line)) {
    const afterRoman = line.replace(TRUE_ROMAN_CHAPTER_PREFIX, '').trim();
    const isAllCaps = afterRoman === afterRoman.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{3,}/.test(afterRoman);
    const isCleanTitle =
      afterRoman.length >= 4 &&
      afterRoman.length <= 78 &&
      !/[.!?]$/.test(afterRoman) &&
      afterRoman.split(/\s+/).length <= 10;
    if (isAllCaps || isCleanTitle) return true;
  }

  return false;
}

/**
 * Detecta encabezados de bloques temáticos que gobiernan los párrafos siguientes
 * (estilo editorial Devocional_Dias o guías de estudio).
 */
function detectSectionContextTrigger(line: string): {
  tipo: TipoBloque;
  etiqueta: string;
} | null {
  const clean = line.replace(/\s+/g, ' ').trim();
  if (clean.length > 90) return null;

  if (/^TEXTO\s+BASE(?:\s|[A-ZÁÉÍÓÚÑ])/i.test(clean)) {
    const rest = clean.replace(/^TEXTO\s+BASE\s*[:·\-–—]?\s*/i, '').trim();
    return {
      tipo: 'cita',
      etiqueta: rest ? `Texto base · ${rest}` : 'Texto base',
    };
  }
  if (/^EN\s+LA\s+VIDA\s+REAL\b|^EJEMPLO\s+APLICABLE\b/i.test(clean)) {
    return { tipo: 'ejemplo', etiqueta: 'En la vida real · Ejemplo aplicable' };
  }
  if (/^DESAF[IÍ]O\s+PR[ÁA]CTICO\b|^PR[ÁA]CTICA\s+DIARIA\b/i.test(clean)) {
    return { tipo: 'practica', etiqueta: 'Desafío práctico para hoy' };
  }
  if (/^ORACI[OÓ]N\s+(FINAL|DEL\s+D[IÍ]A|DE\s+CIERRE(?:\s+DE\s+ETAPA)?)$/i.test(clean)) {
    return { tipo: 'oracion', etiqueta: formatearTituloEditorial(clean) };
  }
  return null;
}

const SPECIAL_LINE_START_REGEX =
  /^(pr[áa]ctica|ejercicio|actividad|desaf[ií]o|aplicaci[oó]n|para\s+practicar|tarea|taller|ejemplo|en\s+la\s+vida\s+real|caso\s+pr[áa]ctico|caso\s+de\s+estudio|ilustraci[oó]n|comentario|reflexi[oó]n|an[áa]lisis|meditaci[oó]n|para\s+reflexionar|oraci[oó]n|plegaria|nota|importante|atenci[oó]n|advertencia|recuerda|recordatorio|consejo|tip|dato\s+clave|observaci[oó]n|definici[oó]n|concepto|glosario|cita|texto\s+base|vers[ií]culo|lectura\s+b[ií]blica|ep[ií]grafe|respuesta|evaluaci[oó]n|objeci[oó]n)\b/i;

const LIST_LINE_REGEX =
  /^([•●▪▸‣\-–—*]\s+|\d{1,2}[).]\s+|[a-z][).]\s+|\d{2}\s+[¿¡A-ZÁÉÍÓÚÑ])/;

/**
 * Limpieza profunda de texto crudo extraído de PDF:
 * - Elimina marcadores de página en línea ([p 12], [P 18], [p. 45]), pies de página y encabezados repetidos
 * - Reconstruye palabras partidas por guion al final de línea y capitulares partidas (R\nCONTEXTO\necordemos)
 * - Repara separaciones espurias de OCR en consonantes mayúsculas (L uminosa -> Luminosa)
 */
function cleanRawText(raw: string): string {
  // 1. Normalizar espacios no separables y saltos
  let text = raw
    .replace(/\u00A0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\f/g, '\n\n')
    // Quitar marcadores de paginación embebidos tipo "[p 12]", "[P 18]", "[p. 45]"
    .replace(/\[\s*p\.?\s*\d{1,4}\s*\]/gi, ' ')
    // Separar año pegado a píldora temática ("2026VALENTÍA" -> "2026")
    .replace(/(\b20\d{2})([A-ZÁÉÍÓÚÑ]{4,})\b/g, '$1')
    // Separar preguntas numeradas pegadas ("01¿Cómo..." -> "\n01 ¿Cómo...")
    .replace(/(^|\s)(0[1-9])(?=[¿¡A-ZÁÉÍÓÚÑ])/g, '\n$2 ')
    // Quitar comillas angulares sueltas que solo eran marcas de agua en PDFs diseñados
    .replace(/^\s*«\s*$/gm, '');

  // 2. Reparar capitulares partidas de PDFs ya maquetados:
  //    Caso A: "L\nCONTEXTO BÍBLICO\na primera..." o "R\nCONTEXTO BÍBLICO\necordemos..."
  text = text.replace(
    /(^|\n)([A-ZÁÉÍÓÚÑ])\n([A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ\s·\-]{3,45})\n([a-záéíóúñ]{1,})/g,
    '$1$3\n$2$4'
  );
  //    Caso B: "U\nna repugnante..." -> "Una repugnante..."
  text = text.replace(
    /(^|\n)([A-ZÁÉÍÓÚÑ])\n([a-záéíóúñ]{1,})/g,
    '$1$2$3'
  );

  const lines = text.split('\n').map((l) => l.replace(/\s+/g, ' ').trim());

  // 3. Detectar encabezados/pies repetidos (frecuencia >= 3)
  const freq = new Map<string, number>();
  for (const l of lines) {
    if (l.length > 0 && l.length < 110) {
      freq.set(l, (freq.get(l) || 0) + 1);
    }
  }

  const cleaned: string[] = [];
  for (const l of lines) {
    if (!l) {
      cleaned.push('');
      continue;
    }
    // Números de página sueltos o pies de página tipo "Página 2", "pág. 14", "12"
    if (/^(p[áa]gina|p[áa]g\.?|page|pp\.?)\s*\d{1,4}(\s*[–\-]\s*\d{1,4})?$/i.test(l)) {
      continue;
    }
    if (/^\d{1,4}$/.test(l)) continue;
    // Descartar líneas con puntos guía de índices impresos (". . . . . . . .")
    if (/(?:\.\s*){6,}/.test(l)) continue;
    // Pies de página tipo "5/12/2026 · Valentía (3 de 3) 5" o "Día 27 · Oración ante la persecución (1 de 3) 3"
    if (/\(\d+\s+de\s+\d+\)\s*\d*$/i.test(l)) continue;
    if (/^\d{1,2}\/\d{1,2}\/\d{4}\s*·/.test(l)) continue;
    // Encabezados corridos pegados por pdf-parse (ej. "DÍA 27 · ORACIÓN...HECHOS 4:22–31", "...APLICACIÓN Y ORACIÓN", "LibroCAPÍTULO 2")
    if (
      /[a-záéíóúñ][A-ZÁÉÍÓÚÑ]{3,}/.test(l) &&
      !/^TEXTO\s+BASE/i.test(l) &&
      l.length < 130
    ) {
      continue;
    }
    if (
      /^D[IÍ]A\s+\d+\s*·.*(?:APLICACI[ÓO]N\s+Y\s+ORACI[ÓO]N|BIT[ÁA]CORA\s+DE\s+LIBERACI[ÓO]N|(?:HECHOS|JUAN|EFESIOS|ROMANOS|SALMOS|MATEO|LUCAS|CORINTIOS)\s+\d+:\d+)/i.test(
        l
      )
    ) {
      continue;
    }
    // Encabezados repetitivos de nuestra propia exportación o de otros PDFs
    if (/^BIBLIOTECA\s*·\s*EDICI[ÓO]N\s+EDITORIAL/i.test(l)) continue;
    if (/^TABLA\s+DE\s+CONTENIDOS\s+DEL\s+VOLUMEN$/i.test(l)) continue;
    if (/^SECCI[ÓO]N\s+\d{1,2}$/i.test(l)) continue;
    if (
      (freq.get(l) || 0) >= 3 &&
      !isTrueChapterHeading(l) &&
      !detectSectionContextTrigger(l) &&
      !/^(CONTEXTO(\s+B[ÍI]BLICO)?|REFLEXIONEMOS|PARA\s+MEDITAR(\s+Y\s+ESCRIBIR)?|ORACI[ÓO]N\s+FINAL|DESAF[IÍ]O\s+PR[ÁA]CTICO.*)$/i.test(
        l
      )
    ) {
      continue;
    }

    // Reparar OCR/kerning roto en consonantes iniciales sueltas ("L uminosa" -> "Luminosa", "G loriosa" -> "Gloriosa")
    const fixedLine = l
      .replace(/\b([B-DF-HJ-NP-TV-ZÑ])\s+([a-záéíóúñ]{3,})\b/g, '$1$2')
      .replace(/([a-zA-ZáéíóúñÁÉÍÓÚÑ])\s+([,.;:!?])/g, '$1$2');

    cleaned.push(fixedLine);
  }

  return cleaned
    .join('\n')
    // Unir palabras partidas con guion al final de línea ("pe-\ncados" -> "pecados")
    .replace(/([a-zA-ZáéíóúñÁÉÍÓÚÑ])-\s*\n\s*([a-záéíóúñ])/g, '$1$2')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Quita un bloque inicial de Índice / Tabla de Contenidos del propio PDF original
 * (aunque ocupe varias páginas) para no generar capítulos vacíos ni duplicados.
 */
function stripFrontMatterToc(paragraphs: string[]): {
  bodyParagraphs: string[];
  tocHints: Set<string>;
} {
  const tocHints = new Set<string>();
  const normalize = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();

  const tocIdx = paragraphs.findIndex((p, idx) => {
    if (idx > 25) return false;
    const first = p.split('\n')[0]?.trim() || '';
    return /^(índice|indice|tabla de contenidos|contenido|sumario|contents|mapa de lectura.*)$/i.test(
      first
    );
  });

  if (tocIdx === -1) {
    return { bodyParagraphs: paragraphs, tocHints };
  }

  // Avanzar saltando entradas del índice (líneas cortas, puntos suspensivos, rangos "pp. 3–5", o encabezados sin prosa)
  let resumeIdx = tocIdx + 1;
  let skipped = 0;
  while (resumeIdx < paragraphs.length && skipped < 90) {
    const p = paragraphs[resumeIdx].trim();
    const flat = p.replace(/\s+/g, ' ').trim();
    const lines = p.split('\n').map((l) => l.trim()).filter(Boolean);

    // Extraer posibles títulos del TOC original como pistas
    for (const ln of lines) {
      const m = ln.match(/^(.{4,85}?)\s*(?:\.{2,}|…|\s{2,}|pp?\.\s*)\d{1,4}/i);
      if (m) {
        const cleanTitle = m[1].replace(/[.\s]+$/, '').trim();
        if (cleanTitle.length >= 4) tocHints.add(normalize(cleanTitle));
      }
    }

    // ¿Ya llegamos a prosa real (un párrafo narrativo >= 170 chars con varias oraciones)?
    const looksLikeRealProse =
      flat.length >= 170 &&
      !/(\.{3,}|pp\.\s*\d+|p[áa]ginas?\s+\d+)/i.test(flat) &&
      (flat.match(/[.!?]\s+[A-ZÁÉÍÓÚÑ]/g) || []).length >= 1;

    if (looksLikeRealProse) {
      // Si el párrafo inmediatamente anterior era un encabezado de capítulo, incluirlo también
      if (resumeIdx > tocIdx + 1) {
        const prev = paragraphs[resumeIdx - 1].replace(/\s+/g, ' ').trim();
        if (isTrueChapterHeading(prev)) {
          resumeIdx -= 1;
        }
      }
      break;
    }

    // Si este bloque es un capítulo Y el siguiente bloque es prosa real, ¡aquí empieza el libro!
    if (isTrueChapterHeading(flat) && resumeIdx + 1 < paragraphs.length) {
      const nextFlat = paragraphs[resumeIdx + 1].replace(/\s+/g, ' ').trim();
      if (nextFlat.length >= 140 && !isTrueChapterHeading(nextFlat)) {
        break;
      }
    }

    resumeIdx++;
    skipped++;
  }

  // Conservar lo que estaba antes del TOC solo si contenía prosa real (no portada suelta)
  const before = paragraphs.slice(0, tocIdx).filter((p) => {
    const flat = p.replace(/\s+/g, ' ').trim();
    return flat.length >= 160;
  });

  return {
    bodyParagraphs: [...before, ...paragraphs.slice(resumeIdx)],
    tocHints,
  };
}

/**
 * Une líneas envueltas dentro de un párrafo y separa ÚNICAMENTE cuando detecta
 * un límite estructural real (capítulo, subtítulo válido, lista o disparador editorial).
 * Esto elimina la explosión de falsos subtítulos en PDFs densos.
 */
function splitRawParagraphToUnits(block: string): Array<{
  text: string;
  isStandaloneLine: boolean;
}> {
  const lines = block
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  if (lines.length === 1) {
    return [{ text: lines[0], isStandaloneLine: true }];
  }

  const units: Array<{ text: string; isStandaloneLine: boolean }> = [];
  let acc: string[] = [];

  const flush = () => {
    if (acc.length > 0) {
      units.push({
        text: acc.join(' ').replace(/\s+/g, ' ').trim(),
        isStandaloneLine: acc.length === 1,
      });
      acc = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prevEndedSentence =
      acc.length === 0 || /[.!?»":]$/.test(acc[acc.length - 1]);

    const isChapter = isTrueChapterHeading(line);
    const isContextTrigger = detectSectionContextTrigger(line) !== null;
    const isList = LIST_LINE_REGEX.test(line);
    const startsSpecial =
      SPECIAL_LINE_START_REGEX.test(line) && /[:.\-—–]/.test(line.slice(0, 44));

    // Solo considerar subtítulo dentro de un bloque multilínea si la línea anterior
    // cerró oración (o no había acumulador) Y la línea actual es un subtítulo inequívoco
    const isExplicitSubheading =
      prevEndedSentence &&
      (/^\d{1,2}\.\d{1,2}(\.\d{1,2})?\s+[A-ZÁÉÍÓÚÑ]/.test(line) ||
        /^(CONTEXTO(\s+B[ÍI]BLICO)?|REFLEXIONEMOS|PARA\s+MEDITAR(\s+Y\s+ESCRIBIR)?|RESUMEN\s+DEL\s+CAP[ÍI]TULO.*|BOSQUEJO.*)$/i.test(
          line
        ) ||
        (line === line.toUpperCase() && isValidEditorialSubtitle(line)));

    if (isChapter || isContextTrigger || isExplicitSubheading) {
      flush();
      units.push({ text: line, isStandaloneLine: true });
    } else if (isList) {
      flush();
      // Si el ítem de lista continúa en líneas siguientes que no inician otro ítem ni título, unirlas
      let itemAcc = line;
      while (i + 1 < lines.length) {
        const next = lines[i + 1];
        if (
          LIST_LINE_REGEX.test(next) ||
          isTrueChapterHeading(next) ||
          detectSectionContextTrigger(next) !== null ||
          (next === next.toUpperCase() && isValidEditorialSubtitle(next))
        ) {
          break;
        }
        itemAcc += ' ' + next;
        i++;
      }
      units.push({ text: itemAcc.replace(/\s+/g, ' ').trim(), isStandaloneLine: true });
    } else if (startsSpecial && prevEndedSentence) {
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
function splitBlockIntoSentences(text: string, tipo: TipoBloque): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  // Títulos, subtítulos, definiciones e ítems de lista no se trocean por oración
  if (
    tipo === 'titulo' ||
    tipo === 'subtitulo' ||
    tipo === 'lista' ||
    tipo === 'definicion'
  ) {
    return [clean];
  }

  // Respetar abreviaturas comunes (Ef., Col., Jn., cf., pp., p., vv., St., Dr., Sr., caps.)
  const rawSentences = clean
    .split(
      /(?<!\b(?:Ef|Col|Fil|Gal|Rom|Cor|Tes|Tim|Heb|Stg|Ped|Jn|Mt|Mc|Lc|Hch|Ap|Gn|Ex|Lv|Nm|Dt|Sal|Pr|Is|Jer|Ez|Dn|cf|cp|pp|vv|vs|cap|caps|pág|págs|Dr|Sr|Sra|Prof|Rev|etc|ej|p|v))\.(?=\s+[A-ZÁÉÍÓÚÑ«"“¿¡])|(?<=[!?»])\s+(?=[A-ZÁÉÍÓÚÑ«"“¿¡0-9])/
    )
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);

  if (rawSentences.length <= 1) return [clean];

  // Reponer el punto cuando el split se hizo en el punto
  const restored = rawSentences.map((s, idx) => {
    if (idx < rawSentences.length - 1 && !/[.!?»"”]$/.test(s)) {
      return `${s}.`;
    }
    return s;
  });

  const out: string[] = [];
  for (const s of restored) {
    if (s.length <= 320) {
      out.push(s);
    } else {
      const parts = s.split(/(?<=[;])\s+/);
      for (const p of parts) {
        if (p.trim().length >= 4) out.push(p.trim());
      }
    }
  }
  return out.length > 0 ? out : [clean];
}

/**
 * Aplica la Plantilla Editorial completa (limpieza profunda, supresión de índices/basura,
 * títulos, subtítulos limpios, citas, ejemplos, prácticas, comentarios, notas,
 * definiciones, listas y oraciones) con refinamiento opcional por IA (Gemini / OpenAI).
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
    options?.fallbackChapterTitle ?? 'CAPÍTULO I · LECTURA PRINCIPAL';
  const cleaned = cleanRawText(rawText);
  if (!cleaned || cleaned.replace(/\s+/g, '').length < 15) {
    return { capitulos: [], totalRenglones: 0, iaAplicada: false, iaProveedor: null };
  }

  const rawParagraphs = cleaned.split(/\n\n+/).filter((p) => p.trim().length > 0);
  const { bodyParagraphs } = stripFrontMatterToc(rawParagraphs);

  // Detectar si la obra es un devocional organizado por DÍAS ("DÍA 27", "DÍA 28"...)
  const dayMatches = cleaned.match(/^D[IÍ]A\s+\d+\b/gim) || [];
  const isDevotionalByDays = dayMatches.length >= 2;
  const allowRomanChapters = !isDevotionalByDays;

  // 1. Extraer unidades limpias y pre-clasificar con contexto de sección (estilo Devocional_Dias)
  const preBlocks: RawEditorialBlock[] = [];
  let activeContext: { tipo: TipoBloque; etiqueta: string; remaining: number } | null = null;
  let lastOpenedDayNum: string | null = null;

  for (const para of bodyParagraphs) {
    const units = splitRawParagraphToUnits(para);
    for (let uIdx = 0; uIdx < units.length; uIdx++) {
      const { text: rawUnit, isStandaloneLine } = units[uIdx];
      const unit = rawUnit.replace(/(\d{4})([A-ZÁÉÍÓÚÑ]{4,})$/, '$1').trim();
      if (!unit) continue;

      // Descartar líneas basura residuales (solo números, solo símbolos, referencias aisladas)
      if (/^[\d\s:;.,\-–—/()[\]·•]+$/.test(unit)) continue;
      if (unit.length < 3) continue;

      // En obras por DÍAS, si reaparece el mismo "DÍA 27..." como encabezado de página 2 o 3, ignorarlo
      const dayNumMatch = unit.match(/^D[IÍ]A\s+(\d{1,3})\b/i);
      if (dayNumMatch && isDevotionalByDays) {
        if (lastOpenedDayNum === dayNumMatch[1]) {
          continue;
        }
        // Si la siguiente unidad en este bloque es el título propio del día (en Title Case, jamás un ALL-CAPS como CONTEXTO BÍBLICO), combinarlos
        let combinedTitle = formatearTituloEditorial(unit);
        const nextUnit = units[uIdx + 1]?.text?.trim();
        if (
          nextUnit &&
          nextUnit.length >= 6 &&
          nextUnit.length <= 75 &&
          /[a-záéíóúñ]/.test(nextUnit) &&
          !/[.!?]$/.test(nextUnit) &&
          !detectSectionContextTrigger(nextUnit) &&
          !isTrueChapterHeading(nextUnit, { allowRomanChapters })
        ) {
          combinedTitle = `Día ${dayNumMatch[1]} · ${nextUnit}`;
          uIdx++; // consumimos el título ya fusionado
        }
        lastOpenedDayNum = dayNumMatch[1];
        activeContext = null;
        preBlocks.push({
          tipo: 'titulo',
          etiqueta: null,
          texto: combinedTitle,
        });
        continue;
      }

      // ¿Es título de capítulo principal?
      if (isTrueChapterHeading(unit, { allowRomanChapters })) {
        activeContext = null;
        // Si el capítulo terminó en una línea corta envuelta (ej. "I. UN LIBRO MUY APROPIADO PARA NUESTRA" + "ÉPOCA")
        let fullHeading = unit;
        const nextUnit = units[uIdx + 1]?.text?.trim();
        if (
          nextUnit &&
          nextUnit.length <= 28 &&
          nextUnit === nextUnit.toUpperCase() &&
          !/[.!?]$/.test(fullHeading) &&
          !isTrueChapterHeading(nextUnit, { allowRomanChapters })
        ) {
          fullHeading = `${fullHeading} ${nextUnit}`;
          uIdx++;
        }
        preBlocks.push({
          tipo: 'titulo',
          etiqueta: null,
          texto: formatearTituloEditorial(fullHeading),
        });
        continue;
      }

      // ¿Es un disparador de bloque contextual (ej. "TEXTO BASE Hechos 4:22-31", "EN LA VIDA REAL · EJEMPLO APLICABLE", "DESAFÍO PRÁCTICO PARA HOY", "ORACIÓN FINAL")?
      const ctxTrigger = detectSectionContextTrigger(unit);
      if (ctxTrigger) {
        activeContext = {
          tipo: ctxTrigger.tipo,
          etiqueta: ctxTrigger.etiqueta,
          remaining: ctxTrigger.tipo === 'cita' ? 5 : ctxTrigger.tipo === 'ejemplo' ? 3 : 2,
        };
        continue;
      }

      // Si estamos dentro de un bloque contextual recién abierto (ej. debajo de "ORACIÓN FINAL" o "DESAFÍO PRÁCTICO")
      if (activeContext && activeContext.remaining > 0) {
        const isNextSection =
          isStandaloneLine &&
          (/^(CONTEXTO(\s+B[ÍI]BLICO)?|REFLEXIONEMOS|PARA\s+MEDITAR.*)$/i.test(unit) ||
            (unit === unit.toUpperCase() && isValidEditorialSubtitle(unit)));
        if (isNextSection) {
          activeContext = null;
        } else {
          const isFirst =
            (activeContext.tipo === 'cita' && activeContext.remaining === 5) ||
            (activeContext.tipo === 'ejemplo' && activeContext.remaining === 3) ||
            (activeContext.tipo !== 'cita' &&
              activeContext.tipo !== 'ejemplo' &&
              activeContext.remaining === 2);

          // En "EN LA VIDA REAL", si la primera línea es un subtítulo breve del ejemplo, incorporarlo como etiqueta enriquecida
          if (
            activeContext.tipo === 'ejemplo' &&
            isFirst &&
            unit.length <= 75 &&
            !/[.!?]$/.test(unit)
          ) {
            activeContext.etiqueta = `En la vida real · ${unit}`;
            continue;
          }

          preBlocks.push({
            tipo: activeContext.tipo,
            etiqueta: isFirst ? activeContext.etiqueta : null,
            texto: unit,
          });
          activeContext.remaining -= 1;
          if (activeContext.remaining <= 0) activeContext = null;
          continue;
        }
      }

      // Clasificación heurística estándar (solo permitir subtítulos en líneas independientes reales)
      const classified = classifyBlockHeuristic(unit, {
        allowSubtitle: isStandaloneLine,
      });

      // Si un bloque empieza en minúscula y viene justo después de un párrafo normal (corte de página del PDF), unirlo al párrafo anterior
      const prev = preBlocks[preBlocks.length - 1];
      if (
        prev &&
        prev.tipo === 'parrafo' &&
        classified.tipo === 'parrafo' &&
        /^[a-záéíóúñ]/.test(classified.texto) &&
        !/[.!?»"”]$/.test(prev.texto)
      ) {
        prev.texto = `${prev.texto} ${classified.texto}`;
        continue;
      }

      preBlocks.push(classified);
    }
  }

  // 2. Refinar con IA si hay API key configurada y usarIA !== false
  const refined = await refineBlocksWithAi(preBlocks, options?.usarIA !== false);

  // 3. Agrupar en capítulos, descartando capítulos vacíos o "fantasmas" del índice original
  interface RawChapterBucket {
    titulo: string;
    blocks: RawEditorialBlock[];
  }
  const buckets: RawChapterBucket[] = [];
  let currentBucket: RawChapterBucket = {
    titulo: fallbackChapterTitle,
    blocks: [],
  };

  for (const blk of refined.blocks) {
    if (blk.tipo === 'titulo') {
      if (currentBucket.blocks.length > 0) {
        buckets.push(currentBucket);
      }
      currentBucket = { titulo: blk.texto, blocks: [] };
      continue;
    }
    currentBucket.blocks.push(blk);
  }
  if (currentBucket.blocks.length > 0) {
    buckets.push(currentBucket);
  }

  // Filtrar capítulos vacíos/stub (sin prosa sustantiva: ej. páginas de índice residuales)
  const validBuckets = buckets.filter((b) => {
    const bodyChars = b.blocks
      .filter((blk) => blk.tipo !== 'subtitulo')
      .reduce((sum, blk) => sum + blk.texto.length, 0);
    return bodyChars >= 80 || b.blocks.length >= 3;
  });

  const effectiveBuckets = validBuckets.length > 0 ? validBuckets : buckets;

  // 4. Tokenizar en oraciones conservando bloques y etiquetas + limitar densidad de subtítulos
  const chapters: ExtractedChapter[] = [];
  for (const bucket of effectiveBuckets) {
    const lines: ExtractedLine[] = [];
    let blockCounter = 0;
    let subtitleCount = 0;

    for (const blk of bucket.blocks) {
      let effectiveTipo = blk.tipo;
      let effectiveEtiqueta = blk.etiqueta;

      // Proteger la limpieza del índice: si un capítulo intenta meter > 12 subtítulos, degradar excedentes cortos
      if (effectiveTipo === 'subtitulo') {
        if (!isValidEditorialSubtitle(blk.texto) || subtitleCount >= 12) {
          effectiveTipo = 'parrafo';
          effectiveEtiqueta = null;
        } else {
          subtitleCount++;
        }
      }

      const sentences = splitBlockIntoSentences(blk.texto, effectiveTipo);
      const thisBlockId = blockCounter++;
      sentences.forEach((sentence, sIdx) => {
        lines.push({
          texto: sentence,
          tipo: effectiveTipo,
          bloque: thisBlockId,
          etiqueta: sIdx === 0 ? effectiveEtiqueta : null,
        });
      });
    }

    if (lines.length > 0) {
      chapters.push({
        capituloIndex: chapters.length,
        capituloTitulo: formatearTituloEditorial(bucket.titulo).slice(0, 110),
        renglones: lines,
      });
    }
  }

  // Tope equilibrado de 2200 renglones para mantener apertura ágil (< 1s) y buena cobertura
  const MAX_LINES = 2200;
  const capped: ExtractedChapter[] = [];
  let total = 0;
  for (const ch of chapters) {
    if (total >= MAX_LINES) break;
    const remaining = MAX_LINES - total;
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
