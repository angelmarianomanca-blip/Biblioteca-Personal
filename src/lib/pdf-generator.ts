import {
  PDFArray,
  PDFDocument,
  PDFName,
  PDFPage,
  PDFFont,
  StandardFonts,
  rgb,
} from 'pdf-lib';
import type { PielLiteraria } from '@/db/schema';
import type {
  LibroContenidoDTO,
  RenglonContenidoDTO,
} from '@/services/libros.service';
import {
  agruparRenglones,
  BOXED_TIPOS,
  esListaNumerada,
  TIPO_LABELS,
} from './estructura';
import { SKIN_LABELS, slugify } from './format';

interface SkinPalette {
  outer: [number, number, number];
  sheet: [number, number, number];
  calloutBg: [number, number, number];
  ink: [number, number, number];
  muted: [number, number, number];
  border: [number, number, number];
  accent: [number, number, number];
}

const SKIN_PALETTES: Record<PielLiteraria, SkinPalette> = {
  marfil: {
    outer: [0.929, 0.902, 0.847],
    sheet: [0.980, 0.965, 0.933],
    calloutBg: [0.955, 0.925, 0.880],
    ink: [0.114, 0.098, 0.082],
    muted: [0.424, 0.388, 0.345],
    border: [0.875, 0.835, 0.765],
    accent: [0.722, 0.337, 0.125],
  },
  sepia: {
    outer: [0.894, 0.835, 0.737],
    sheet: [0.945, 0.898, 0.808],
    calloutBg: [0.910, 0.850, 0.745],
    ink: [0.180, 0.129, 0.082],
    muted: [0.451, 0.365, 0.275],
    border: [0.831, 0.753, 0.627],
    accent: [0.604, 0.322, 0.125],
  },
  nocturna: {
    outer: [0.063, 0.051, 0.039],
    sheet: [0.098, 0.082, 0.067],
    calloutBg: [0.135, 0.110, 0.086],
    ink: [0.937, 0.914, 0.875],
    muted: [0.604, 0.561, 0.510],
    border: [0.220, 0.188, 0.157],
    accent: [0.898, 0.573, 0.337],
  },
  bosque: {
    outer: [0.055, 0.086, 0.071],
    sheet: [0.078, 0.125, 0.102],
    calloutBg: [0.106, 0.165, 0.135],
    ink: [0.910, 0.941, 0.922],
    muted: [0.549, 0.639, 0.588],
    border: [0.184, 0.275, 0.220],
    accent: [0.839, 0.682, 0.345],
  },
};

const toRgb = (c: [number, number, number]) => rgb(c[0], c[1], c[2]);

function safeWinAnsi(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/\u00B7/g, ' · ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const clean = safeWinAnsi(text).replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

const PAGE_W = 595.28; // A4
const PAGE_H = 841.89;
const FRAME_PAD = 26;
const MARGIN_X = 68;
const MARGIN_TOP = 84;
const MARGIN_BOTTOM = 72;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

function paintEditorialFrame(
  page: PDFPage,
  palette: SkinPalette,
  options?: {
    runningLeft?: string;
    runningRight?: string;
    pageNumber?: number;
    sans?: PDFFont;
  }
) {
  page.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_W,
    height: PAGE_H,
    color: toRgb(palette.outer),
  });
  page.drawRectangle({
    x: FRAME_PAD,
    y: FRAME_PAD,
    width: PAGE_W - FRAME_PAD * 2,
    height: PAGE_H - FRAME_PAD * 2,
    color: toRgb(palette.sheet),
    borderColor: toRgb(palette.border),
    borderWidth: 0.9,
  });

  if (options?.runningLeft && options.sans) {
    page.drawText(safeWinAnsi(options.runningLeft).slice(0, 48), {
      x: MARGIN_X,
      y: PAGE_H - 52,
      size: 7.5,
      font: options.sans,
      color: toRgb(palette.muted),
    });
  }
  if (options?.runningRight && options.sans) {
    const txt = safeWinAnsi(options.runningRight).slice(0, 44);
    const w = options.sans.widthOfTextAtSize(txt, 7.5);
    page.drawText(txt, {
      x: PAGE_W - MARGIN_X - w,
      y: PAGE_H - 52,
      size: 7.5,
      font: options.sans,
      color: toRgb(palette.accent),
    });
  }
  if (options?.runningLeft || options?.runningRight) {
    page.drawLine({
      start: { x: MARGIN_X, y: PAGE_H - 60 },
      end: { x: PAGE_W - MARGIN_X, y: PAGE_H - 60 },
      thickness: 0.5,
      color: toRgb(palette.border),
    });
  }

  if (options?.pageNumber && options.sans) {
    page.drawLine({
      start: { x: MARGIN_X, y: 56 },
      end: { x: PAGE_W - MARGIN_X, y: 56 },
      thickness: 0.5,
      color: toRgb(palette.border),
    });
    page.drawText('BIBLIOTECA · EDICIÓN EDITORIAL', {
      x: MARGIN_X,
      y: 42,
      size: 7,
      font: options.sans,
      color: toRgb(palette.muted),
    });
    const numLabel = `Página ${options.pageNumber}`;
    const nw = options.sans.widthOfTextAtSize(numLabel, 7.5);
    page.drawText(numLabel, {
      x: PAGE_W - MARGIN_X - nw,
      y: 42,
      size: 7.5,
      font: options.sans,
      color: toRgb(palette.muted),
    });
  }
}

function addGoToLinkAnnotation(
  doc: PDFDocument,
  sourcePage: PDFPage,
  targetPage: PDFPage,
  rect: [number, number, number, number]
) {
  const linkAnnot = doc.context.obj({
    Type: 'Annot',
    Subtype: 'Link',
    Rect: rect,
    Border: [0, 0, 0],
    Dest: [targetPage.ref, 'XYZ', null, PAGE_H, null],
  });
  const annotRef = doc.context.register(linkAnnot);
  const existing = sourcePage.node.lookup(PDFName.of('Annots'));
  if (existing instanceof PDFArray) {
    existing.push(annotRef);
  } else {
    sourcePage.node.set(PDFName.of('Annots'), doc.context.obj([annotRef]));
  }
}

interface TocLocation {
  nivel: 1 | 2;
  numero?: number;
  titulo: string;
  pageNumber: number;
  targetPage: PDFPage;
}

/**
 * Genera el PDF descargable aplicando la Plantilla Editorial completa:
 * - Portada ceremonial en la piel literaria elegida
 * - Índice jerárquico interactivo (Títulos + Subtítulos del PDF leído) con enlaces clickeables
 * - Pliegos con capitular, subtítulos, recuadros diferenciados (ejemplos, prácticas,
 *   comentarios, citas, notas, definiciones, oraciones) y listas.
 */
export async function generateStyledEditorialPdf(
  contenido: LibroContenidoDTO,
  piel?: PielLiteraria
): Promise<{ bytes: Uint8Array; filename: string }> {
  const activeSkin: PielLiteraria = piel ?? contenido.libro.pielPredeterminada;
  const palette = SKIN_PALETTES[activeSkin] ?? SKIN_PALETTES.marfil;
  const { libro, capitulos, indice } = contenido;

  const doc = await PDFDocument.create();
  doc.setTitle(safeWinAnsi(libro.titulo));
  doc.setAuthor(safeWinAnsi(libro.autor));
  doc.setSubject(safeWinAnsi(`${libro.disciplinaNombre} · Biblioteca`));
  doc.setCreator('Biblioteca — Santuario Editorial');

  const serif = await doc.embedFont(StandardFonts.TimesRoman);
  const serifBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const serifItalic = await doc.embedFont(StandardFonts.TimesRomanItalic);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold);

  // =========================================================================
  // PÁGINA 1: PORTADA EDITORIAL
  // =========================================================================
  const coverPage = doc.addPage([PAGE_W, PAGE_H]);
  paintEditorialFrame(coverPage, palette);

  coverPage.drawRectangle({
    x: FRAME_PAD + 10,
    y: FRAME_PAD + 10,
    width: PAGE_W - (FRAME_PAD + 10) * 2,
    height: PAGE_H - (FRAME_PAD + 10) * 2,
    borderColor: toRgb(palette.accent),
    borderWidth: 0.6,
  });

  coverPage.drawCircle({
    x: PAGE_W / 2,
    y: PAGE_H - 125,
    size: 16,
    borderColor: toRgb(palette.accent),
    borderWidth: 1.2,
  });
  coverPage.drawCircle({
    x: PAGE_W / 2,
    y: PAGE_H - 125,
    size: 6,
    borderColor: toRgb(palette.accent),
    borderWidth: 1,
  });

  const brandTop = 'BIBLIOTECA  ·  EDICIÓN EDITORIAL';
  const brandTopW = sansBold.widthOfTextAtSize(brandTop, 8.5);
  coverPage.drawText(brandTop, {
    x: (PAGE_W - brandTopW) / 2,
    y: PAGE_H - 166,
    size: 8.5,
    font: sansBold,
    color: toRgb(palette.muted),
  });

  const discLabel = safeWinAnsi(libro.disciplinaNombre.toUpperCase());
  const discW = sansBold.widthOfTextAtSize(discLabel, 9.5);
  coverPage.drawText(discLabel, {
    x: (PAGE_W - discW) / 2,
    y: PAGE_H - 220,
    size: 9.5,
    font: sansBold,
    color: toRgb(palette.accent),
  });

  coverPage.drawLine({
    start: { x: PAGE_W / 2 - 42, y: PAGE_H - 238 },
    end: { x: PAGE_W / 2 + 42, y: PAGE_H - 238 },
    thickness: 1.1,
    color: toRgb(palette.accent),
  });

  const titleLines = wrapText(libro.titulo, serifBold, 34, CONTENT_W - 24);
  let titleY = PAGE_H - 295;
  for (const line of titleLines) {
    const lw = serifBold.widthOfTextAtSize(line, 34);
    coverPage.drawText(line, {
      x: (PAGE_W - lw) / 2,
      y: titleY,
      size: 34,
      font: serifBold,
      color: toRgb(palette.ink),
    });
    titleY -= 42;
  }

  const authorText = safeWinAnsi(libro.autor);
  const authorW = serifItalic.widthOfTextAtSize(authorText, 18);
  coverPage.drawText(authorText, {
    x: (PAGE_W - authorW) / 2,
    y: titleY - 12,
    size: 18,
    font: serifItalic,
    color: toRgb(palette.muted),
  });

  if (libro.subtitulo) {
    const subLines = wrapText(libro.subtitulo, serif, 12.5, CONTENT_W - 80);
    let subY = titleY - 62;
    for (const sl of subLines.slice(0, 4)) {
      const sw = serif.widthOfTextAtSize(sl, 12.5);
      coverPage.drawText(sl, {
        x: (PAGE_W - sw) / 2,
        y: subY,
        size: 12.5,
        font: serif,
        color: toRgb(palette.muted),
      });
      subY -= 19;
    }
  }

  const colophon1 = `Piel Literaria: ${safeWinAnsi(SKIN_LABELS[activeSkin])}  ·  ${indice.length} ${
    indice.length === 1 ? 'entrada' : 'entradas'
  } en índice`;
  const c1W = sans.widthOfTextAtSize(colophon1, 8.5);
  coverPage.drawText(colophon1, {
    x: (PAGE_W - c1W) / 2,
    y: 112,
    size: 8.5,
    font: sans,
    color: toRgb(palette.muted),
  });

  const colophon2 = `Duración estimada de audiolibro: ${safeWinAnsi(libro.duracionTexto)}`;
  const c2W = sans.widthOfTextAtSize(colophon2, 8);
  coverPage.drawText(colophon2, {
    x: (PAGE_W - c2W) / 2,
    y: 94,
    size: 8,
    font: sans,
    color: toRgb(palette.accent),
  });

  // =========================================================================
  // PÁGINA(S) RESERVADAS PARA EL ÍNDICE JERÁRQUICO (TÍTULOS + SUBTÍTULOS)
  // =========================================================================
  const TOC_ENTRIES_PER_PAGE = 24;
  const totalTocEntries = Math.max(capitulos.length, indice.length);
  const tocPageCount = Math.max(
    1,
    Math.ceil(totalTocEntries / TOC_ENTRIES_PER_PAGE)
  );
  const tocPages: PDFPage[] = [];
  for (let i = 0; i < tocPageCount; i++) {
    tocPages.push(doc.addPage([PAGE_W, PAGE_H]));
  }

  // =========================================================================
  // CUERPO EDITORIAL CON PLANTILLA DE BLOQUES
  // =========================================================================
  const tocLocations: TocLocation[] = [];

  const BODY_FONT_SIZE = 11.8;
  const LINE_HEIGHT = 18.5;
  const PARA_GAP = 10;

  let currentPageNumber = 1 + tocPageCount;

  for (let cIdx = 0; cIdx < capitulos.length; cIdx++) {
    const ch = capitulos[cIdx];
    currentPageNumber++;
    let page = doc.addPage([PAGE_W, PAGE_H]);
    paintEditorialFrame(page, palette, {
      runningLeft: libro.titulo,
      runningRight: ch.capituloTitulo,
      pageNumber: currentPageNumber,
      sans,
    });

    tocLocations.push({
      nivel: 1,
      numero: cIdx + 1,
      titulo: ch.capituloTitulo,
      pageNumber: currentPageNumber,
      targetPage: page,
    });

    let cursorY = PAGE_H - MARGIN_TOP - 14;

    const ensureSpace = (needed: number) => {
      if (cursorY - needed < MARGIN_BOTTOM) {
        currentPageNumber++;
        page = doc.addPage([PAGE_W, PAGE_H]);
        paintEditorialFrame(page, palette, {
          runningLeft: libro.titulo,
          runningRight: ch.capituloTitulo,
          pageNumber: currentPageNumber,
          sans,
        });
        cursorY = PAGE_H - MARGIN_TOP;
      }
    };

    // Encabezado de capítulo
    const chNumLabel = `SECCIÓN ${String(cIdx + 1).padStart(2, '0')}`;
    page.drawText(chNumLabel, {
      x: MARGIN_X,
      y: cursorY,
      size: 8,
      font: sansBold,
      color: toRgb(palette.accent),
    });
    cursorY -= 20;

    const chTitleLines = wrapText(ch.capituloTitulo, serifBold, 19, CONTENT_W);
    for (const tl of chTitleLines) {
      page.drawText(tl, {
        x: MARGIN_X,
        y: cursorY,
        size: 19,
        font: serifBold,
        color: toRgb(palette.ink),
      });
      cursorY -= 24;
    }

    page.drawLine({
      start: { x: MARGIN_X, y: cursorY + 6 },
      end: { x: MARGIN_X + 64, y: cursorY + 6 },
      thickness: 1.2,
      color: toRgb(palette.accent),
    });
    cursorY -= 22;

    const groups = agruparRenglones<RenglonContenidoDTO>(ch.renglones);
    let renderedDropcap = false;

    for (const group of groups) {
      // 1. Subtítulo -> anclado en el índice como nivel 2
      if (group.tipo === 'subtitulo') {
        const subText = group.items.map((x) => x.row.texto).join(' ');
        const subLines = wrapText(subText, serifBold, 14.5, CONTENT_W);
        ensureSpace(subLines.length * 20 + 22);

        cursorY -= 8;
        tocLocations.push({
          nivel: 2,
          titulo: subText,
          pageNumber: currentPageNumber,
          targetPage: page,
        });

        for (const sl of subLines) {
          page.drawText(sl, {
            x: MARGIN_X,
            y: cursorY,
            size: 14.5,
            font: serifBold,
            color: toRgb(palette.ink),
          });
          cursorY -= 19;
        }
        page.drawLine({
          start: { x: MARGIN_X, y: cursorY + 6 },
          end: { x: MARGIN_X + 36, y: cursorY + 6 },
          thickness: 0.9,
          color: toRgb(palette.accent),
        });
        cursorY -= 12;
        continue;
      }

      // 2. Bloques especiales en recuadro editorial (Ejemplo, Práctica, Comentario, Cita, Nota, Definición, Oración)
      if (BOXED_TIPOS.has(group.tipo)) {
        const badge = safeWinAnsi(
          (group.etiqueta || TIPO_LABELS[group.tipo] || 'DESTACADO').toUpperCase()
        );
        const boxFont =
          group.tipo === 'cita' || group.tipo === 'oracion' ? serifItalic : serif;
        const innerPadX = 16;
        const innerPadY = 12;
        const boxW = CONTENT_W;
        const innerW = boxW - innerPadX * 2;
        const fullText = group.items.map((x) => x.row.texto).join(' ');
        const wrapped = wrapText(fullText, boxFont, 11.2, innerW);

        const boxH = innerPadY * 2 + 16 + wrapped.length * 17;

        // Si cabe entero en una página, lo dibujamos como tarjeta unificada
        if (boxH <= PAGE_H - MARGIN_TOP - MARGIN_BOTTOM - 20) {
          ensureSpace(boxH + 14);
          cursorY -= 4;
          const boxBottomY = cursorY - boxH;

          page.drawRectangle({
            x: MARGIN_X,
            y: boxBottomY,
            width: boxW,
            height: boxH,
            color: toRgb(palette.calloutBg),
            borderColor: toRgb(palette.border),
            borderWidth: 0.6,
          });
          // Franja vertical acento izquierda
          page.drawRectangle({
            x: MARGIN_X,
            y: boxBottomY,
            width: 3.5,
            height: boxH,
            color: toRgb(palette.accent),
          });

          let textY = cursorY - innerPadY - 6;
          page.drawText(badge, {
            x: MARGIN_X + innerPadX,
            y: textY,
            size: 7.5,
            font: sansBold,
            color: toRgb(palette.accent),
          });
          textY -= 16;

          for (const wl of wrapped) {
            page.drawText(wl, {
              x: MARGIN_X + innerPadX,
              y: textY,
              size: 11.2,
              font: boxFont,
              color: toRgb(palette.ink),
            });
            textY -= 17;
          }

          cursorY = boxBottomY - 12;
        } else {
          // Bloque muy largo: flujo multipágina con encabezado y línea guía izquierda
          ensureSpace(36);
          page.drawText(badge, {
            x: MARGIN_X + 12,
            y: cursorY,
            size: 7.5,
            font: sansBold,
            color: toRgb(palette.accent),
          });
          cursorY -= 16;
          for (const wl of wrapped) {
            ensureSpace(20);
            page.drawLine({
              start: { x: MARGIN_X + 2, y: cursorY + 11 },
              end: { x: MARGIN_X + 2, y: cursorY - 5 },
              thickness: 2.2,
              color: toRgb(palette.accent),
            });
            page.drawText(wl, {
              x: MARGIN_X + 12,
              y: cursorY,
              size: 11.2,
              font: boxFont,
              color: toRgb(palette.ink),
            });
            cursorY -= 17;
          }
          cursorY -= 10;
        }
        continue;
      }

      // 3. Listas
      if (group.tipo === 'lista') {
        for (const { row } of group.items) {
          const numbered = esListaNumerada(row.texto);
          const itemLines = wrapText(row.texto, serif, BODY_FONT_SIZE, CONTENT_W - 18);
          ensureSpace(LINE_HEIGHT + 6);

          itemLines.forEach((il, iIdx) => {
            if (iIdx > 0) ensureSpace(LINE_HEIGHT);
            if (iIdx === 0 && !numbered) {
              page.drawText('•', {
                x: MARGIN_X + 4,
                y: cursorY,
                size: BODY_FONT_SIZE,
                font: sansBold,
                color: toRgb(palette.accent),
              });
            }
            page.drawText(il, {
              x: MARGIN_X + (numbered ? 10 : 18),
              y: cursorY,
              size: BODY_FONT_SIZE,
              font: serif,
              color: toRgb(palette.ink),
            });
            cursorY -= LINE_HEIGHT;
          });
          cursorY -= 4;
        }
        cursorY -= 6;
        continue;
      }

      // 4. Párrafo editorial (con capitular en el primer párrafo del capítulo)
      const paraText = safeWinAnsi(
        group.items.map((x) => x.row.texto).join(' ')
      ).trim();
      if (!paraText) continue;

      if (!renderedDropcap && paraText.length > 1) {
        renderedDropcap = true;
        const firstChar = paraText[0];
        const rest = paraText.slice(1);
        const dropSize = 26;
        const dropW = serifBold.widthOfTextAtSize(firstChar, dropSize) + 4;

        const firstLineRest = wrapText(
          rest,
          serif,
          BODY_FONT_SIZE,
          CONTENT_W - dropW
        );
        const firstLineText = firstLineRest[0] || '';
        const remainingWords = rest.slice(firstLineText.length).trim();
        const extraLines = remainingWords
          ? wrapText(remainingWords, serif, BODY_FONT_SIZE, CONTENT_W)
          : [];

        ensureSpace(LINE_HEIGHT + 8);
        page.drawText(firstChar, {
          x: MARGIN_X,
          y: cursorY - 4,
          size: dropSize,
          font: serifBold,
          color: toRgb(palette.accent),
        });
        page.drawText(firstLineText, {
          x: MARGIN_X + dropW,
          y: cursorY,
          size: BODY_FONT_SIZE,
          font: serif,
          color: toRgb(palette.ink),
        });
        cursorY -= LINE_HEIGHT;

        for (const el of extraLines) {
          ensureSpace(LINE_HEIGHT);
          page.drawText(el, {
            x: MARGIN_X,
            y: cursorY,
            size: BODY_FONT_SIZE,
            font: serif,
            color: toRgb(palette.ink),
          });
          cursorY -= LINE_HEIGHT;
        }
        cursorY -= PARA_GAP;
      } else {
        const wrapped = wrapText(paraText, serif, BODY_FONT_SIZE, CONTENT_W);
        for (const wl of wrapped) {
          ensureSpace(LINE_HEIGHT);
          page.drawText(wl, {
            x: MARGIN_X,
            y: cursorY,
            size: BODY_FONT_SIZE,
            font: serif,
            color: toRgb(palette.ink),
          });
          cursorY -= LINE_HEIGHT;
        }
        cursorY -= PARA_GAP;
      }
    }
  }

  // =========================================================================
  // RELLENAR EL ÍNDICE CON TÍTULOS Y SUBTÍTULOS + NÚMEROS DE PÁGINA REALES
  // =========================================================================
  for (let p = 0; p < tocPages.length; p++) {
    const tocPage = tocPages[p];
    const tocPageNum = 2 + p;
    paintEditorialFrame(tocPage, palette, {
      runningLeft: libro.titulo,
      runningRight: 'ÍNDICE DE CONTENIDOS',
      pageNumber: tocPageNum,
      sans,
    });

    let y = PAGE_H - MARGIN_TOP - 10;

    if (p === 0) {
      tocPage.drawText('TABLA DE CONTENIDOS DEL VOLUMEN', {
        x: MARGIN_X,
        y,
        size: 8.5,
        font: sansBold,
        color: toRgb(palette.accent),
      });
      y -= 24;

      tocPage.drawText('Índice', {
        x: MARGIN_X,
        y,
        size: 28,
        font: serifBold,
        color: toRgb(palette.ink),
      });
      y -= 14;

      tocPage.drawLine({
        start: { x: MARGIN_X, y },
        end: { x: PAGE_W - MARGIN_X, y },
        thickness: 0.8,
        color: toRgb(palette.border),
      });
      y -= 26;
    }

    const slice = tocLocations.slice(
      p * TOC_ENTRIES_PER_PAGE,
      (p + 1) * TOC_ENTRIES_PER_PAGE
    );

    for (const entry of slice) {
      const isTitle = entry.nivel === 1;
      const titleClean = safeWinAnsi(entry.titulo).slice(0, isTitle ? 58 : 54);
      const pageNumStr = String(entry.pageNumber);
      const fontUsed = isTitle ? serifBold : serif;
      const fontSize = isTitle ? 11.2 : 10.2;

      let titleX = MARGIN_X;
      if (isTitle) {
        const idxText = String(entry.numero ?? 1).padStart(2, '0');
        tocPage.drawText(idxText, {
          x: MARGIN_X,
          y,
          size: 9,
          font: sansBold,
          color: toRgb(palette.accent),
        });
        titleX = MARGIN_X + 24;
      } else {
        tocPage.drawText('·', {
          x: MARGIN_X + 26,
          y,
          size: 10,
          font: sansBold,
          color: toRgb(palette.muted),
        });
        titleX = MARGIN_X + 38;
      }

      tocPage.drawText(titleClean, {
        x: titleX,
        y,
        size: fontSize,
        font: fontUsed,
        color: toRgb(isTitle ? palette.ink : palette.muted),
      });

      const pageNumW = sansBold.widthOfTextAtSize(pageNumStr, 9.5);
      const pageNumX = PAGE_W - MARGIN_X - pageNumW;
      tocPage.drawText(pageNumStr, {
        x: pageNumX,
        y,
        size: 9.5,
        font: isTitle ? sansBold : sans,
        color: toRgb(isTitle ? palette.ink : palette.muted),
      });

      const titleW = fontUsed.widthOfTextAtSize(titleClean, fontSize);
      const dotsStart = titleX + titleW + 8;
      const dotsEnd = pageNumX - 8;
      if (dotsEnd > dotsStart + 12) {
        const dotUnitW = serif.widthOfTextAtSize('. ', 9.5);
        const count = Math.floor((dotsEnd - dotsStart) / Math.max(dotUnitW, 4));
        const dots = '. '.repeat(Math.max(1, count));
        tocPage.drawText(dots, {
          x: dotsStart,
          y,
          size: 9.5,
          font: serif,
          color: toRgb(palette.muted),
        });
      }

      addGoToLinkAnnotation(doc, tocPage, entry.targetPage, [
        MARGIN_X,
        y - 4,
        PAGE_W - MARGIN_X,
        y + 13,
      ]);

      y -= isTitle ? 24 : 20;
    }
  }

  const bytes = await doc.save();
  const filename = `${slugify(libro.titulo)}-${activeSkin}-biblioteca.pdf`;
  return { bytes, filename };
}
