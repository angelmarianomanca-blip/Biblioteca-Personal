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
  cita: 'Cita',
  ejemplo: 'Ejemplo',
  practica: 'Práctica',
  comentario: 'Comentario',
  nota: 'Nota',
  definicion: 'Definición',
  lista: 'Lista',
  oracion: 'Oración',
};

/** Tipos que se renderizan dentro de un recuadro editorial con etiqueta. */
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
 * - Recuadros (ejemplo, práctica, nota...) se unen mientras no aparezca una nueva etiqueta.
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
  return /^(\d{1,2}|[a-zA-Z])[).]\s/.test(texto.trim());
}
