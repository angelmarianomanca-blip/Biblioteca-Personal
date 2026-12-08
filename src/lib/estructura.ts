import type { TipoBloque } from '@/db/schema';

/**
 * Utilidades compartidas (cliente y servidor) de la Plantilla Editorial.
 */

export const TIPOS_BLOQUE: TipoBloque[] = [
  'titulo',
  'subtitulo',
  'parrafo',
  'cita',
  'ejemplo',
  'practica',
  'comentario',
  'nota',
  'definicion',
  'lista',
  'oracion',
];

export const TIPO_LABELS: Record<TipoBloque, string> = {
  titulo: 'Título',
  subtitulo: 'Subtítulo',
  parrafo: 'Párrafo',
  cita: 'Texto clave',
  ejemplo: 'En la vida real · Ejemplo',
  practica: 'Desafío práctico',
  comentario: 'Reflexión destacada',
  nota: 'Nota editorial',
  definicion: 'Definición · Glosario',
  lista: 'Lista',
  oracion: 'Oración',
};

/** Tipos que se renderizan dentro de un bloque editorial diferenciado. */
export const BOXED_TIPOS: ReadonlySet<TipoBloque> = new Set<TipoBloque>([
  'cita',
  'ejemplo',
  'practica',
  'comentario',
  'nota',
  'definicion',
  'oracion',
]);

export interface FilaEstructurada {
  texto: string;
  tipo?: TipoBloque | null;
  bloque?: number | null;
  etiqueta?: string | null;
}

export interface GrupoRenglones<T> {
  tipo: TipoBloque;
  etiqueta: string | null;
  items: Array<{ row: T; idx: number }>;
}

/**
 * Agrupa renglones consecutivos en bloques visuales:
 * - Recuadros (ejemplo, práctica, cita, comentario, nota, definición, oración) se unen
 *   mientras pertenezcan al mismo tipo y no inicien una nueva tarjeta con etiqueta propia.
 * - Listas consecutivas se unen.
 * - Párrafos se unen por número de bloque.
 * - Subtítulos siempre van solos.
 */
export function agruparRenglones<T extends FilaEstructurada>(
  rows: T[]
): GrupoRenglones<T>[] {
  const out: GrupoRenglones<T>[] = [];
  rows.forEach((row, idx) => {
    const tipo = (row.tipo ?? 'parrafo') as TipoBloque;
    const bloque = row.bloque ?? idx;
    const last = out[out.length - 1];
    const lastRow = last?.items[last.items.length - 1]?.row;
    const lastBloque = lastRow ? lastRow.bloque ?? -1 : -1;

    let merge = false;
    if (last && tipo !== 'subtitulo' && last.tipo === tipo) {
      if (BOXED_TIPOS.has(tipo)) {
        merge = !(row.etiqueta && bloque !== lastBloque);
      } else if (tipo === 'lista') {
        merge = true;
      } else {
        merge = bloque === lastBloque;
      }
    }

    if (merge && last) {
      last.items.push({ row, idx });
    } else {
      out.push({ tipo, etiqueta: row.etiqueta ?? null, items: [{ row, idx }] });
    }
  });
  return out;
}

export function esListaNumerada(texto: string): boolean {
  return /^(\d{1,2}|[a-zA-Z])[).]\s/.test(texto.trim()) || /^\d{2}\s+[A-ZÁÉÍÓÚÑ¿¡]/.test(texto.trim());
}

/**
 * Extrae el número/prefijo y cuerpo de un ítem de lista numerada para renderizarlo
 * con sangría editorial limpia (ej. "01", "02", "a.").
 */
export function parseListaItem(texto: string): {
  marcador: string | null;
  cuerpo: string;
} {
  const trimmed = texto.trim();
  const numZero = trimmed.match(/^(\d{2})\s+(.+)$/);
  if (numZero) {
    return { marcador: numZero[1], cuerpo: numZero[2].trim() };
  }
  const numDot = trimmed.match(/^(\d{1,2})[).]\s+(.+)$/);
  if (numDot) {
    return {
      marcador: numDot[1].padStart(2, '0'),
      cuerpo: numDot[2].trim(),
    };
  }
  const letterDot = trimmed.match(/^([a-zA-Z])[).]\s+(.+)$/);
  if (letterDot) {
    return {
      marcador: `${letterDot[1].toLowerCase()}.`,
      cuerpo: letterDot[2].trim(),
    };
  }
  return { marcador: null, cuerpo: trimmed };
}

/**
 * Verifica si un párrafo es apto para llevar letra capitular editorial:
 * debe comenzar con letra mayúscula seguida de letra minúscula (jamás números,
 * corchetes, paréntesis, comillas abiertas ni fragmentos en minúscula) y tener
 * longitud suficiente para envolver al menos dos líneas.
 */
export function esAptoParaCapitular(texto: string): boolean {
  const t = texto.trim();
  if (t.length < 75) return false;
  return /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(t);
}

/**
 * Determina si un bloque de tipo "comentario" debe lucir como frase destacada
 * centrada entre filetes dorados (pull-quote estilo editorial) en lugar de tarjeta.
 */
export function esPullQuoteEditorial(
  tipo: TipoBloque,
  texto: string,
  etiqueta: string | null
): boolean {
  if (tipo !== 'comentario') return false;
  const t = texto.trim();
  if (t.length < 35 || t.length > 260) return false;
  if (etiqueta && /respuesta|objeci|evaluaci|an[áa]lisis|comentario\s+\d/i.test(etiqueta)) {
    return false;
  }
  return true;
}

/**
 * Formatea un título de capítulo en "Title Case" elegante cuando viene todo en
 * MAYÚSCULAS, preservando números romanos y siglas frecuentes.
 */
export function formatearTituloEditorial(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Capítulo';

  // Si ya mezcla mayúsculas y minúsculas, respetar la capitalización del autor
  const hasLower = /[a-záéíóúñ]/.test(clean);
  if (hasLower) return clean;

  const lowerWords = new Set([
    'a', 'al', 'ante', 'bajo', 'con', 'contra', 'de', 'del', 'desde',
    'e', 'el', 'en', 'entre', 'hacia', 'hasta', 'la', 'las', 'lo', 'los',
    'o', 'para', 'por', 'que', 'se', 'sin', 'sobre', 'su', 'sus', 'u',
    'un', 'una', 'unas', 'unos', 'y',
  ]);
  const romanRegex = /^[IVXLCDM]{1,6}\.?$/;

  const words = clean.split(' ');
  return words
    .map((w, idx) => {
      if (romanRegex.test(w)) return w;
      const lower = w.toLowerCase();
      const prev = idx > 0 ? words[idx - 1] : '';
      const afterBoundary =
        idx === 0 ||
        romanRegex.test(prev) ||
        /[·:\-–—.]$/.test(prev);
      if (!afterBoundary && lowerWords.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

/**
 * Extrae una cita o frase breve destacada del contenido para enriquecer la portada.
 */
export function extraerEpigrafeDePortada(
  capitulos: Array<{ renglones: Array<{ texto: string; tipo?: TipoBloque | null }> }>
): string | null {
  const transitionStart =
    /^(Sin embargo|Por tanto|Por lo tanto|Además|Ademas|Así que|Asi que|Pero|Entonces|También|Tambien|No obstante|Por eso|Asimismo|En consecuencia|Es decir|Sin duda)\b/i;

  const isGoodQuote = (t: string): boolean => {
    if (t.length < 50 || t.length > 210) return false;
    if (transitionStart.test(t)) return false;
    if (!/^[A-ZÁÉÍÓÚÑ«"“]/.test(t)) return false;
    if (!/[.!?»"”]$/.test(t)) return false;
    if (/(?:\.\s*){4,}/.test(t)) return false;
    return true;
  };

  for (const ch of capitulos) {
    for (const r of ch.renglones) {
      if (r.tipo === 'cita' || r.tipo === 'comentario') {
        const t = r.texto.trim();
        if (isGoodQuote(t)) return t;
      }
    }
  }
  for (const ch of capitulos) {
    for (const r of ch.renglones) {
      if (r.tipo === 'parrafo') {
        const t = r.texto.trim();
        if (isGoodQuote(t)) return t;
      }
    }
  }
  return null;
}
