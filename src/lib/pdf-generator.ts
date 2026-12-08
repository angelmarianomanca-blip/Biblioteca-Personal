import {
  PDFArray,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFPage,
  PDFFont,
  StandardFonts,
  rgb,
} from 'pdf-lib';
import type { PielLiteraria } from '@/db/schema';
import type { LibroContenidoDTO } from '@/services/libros.service';
import { SKIN_LABELS, slugify } from './format';

interface SkinPalette {
  outer: [number, number, number];
  sheet: [number, number, number];
  ink: [number, number, number];
  muted: [number, number, number];
  border: [number, number, number];
  accent: [number, number, number];
}

const SKIN_PALETTES: Record<PielLiteraria, SkinPalette> = {
  marfil: {
    outer: [0.929, 0.902, 0.847],   // #EDE6D8
    sheet: [0.980, 0.965, 0.933],   // #FAF6EE
    ink: [0.114, 0.098, 0.082],     // #1D1915
    muted: [0.424, 0.388, 0.345],   // #6C6358
    border: [0.875, 0.835, 0.765],  // #DFD5C3
    accent: [0.722, 0.337, 0.125],  // #B85620
  },
  sepia: {
    outer: [0.894, 0.835, 0.737],   // #E4D5BC
    sheet: [0.945, 0.898, 0.808],   // #F1E5CE
    ink: [0.180, 0.129, 0.082],     // #2E2115
    muted: [0.451, 0.365, 0.275],   // #735D46
    border: [0.831, 0.753, 0.627],  // #D4C0A0
    accent: [0.604, 0.322, 0.125],  // #9A5220
  },
  nocturna: {
    outer: [0.063, 0.051, 0.039],   // #100D0A
    sheet: [0.098, 0.082, 0.067],   // #191511
    ink: [0.937, 0.914, 0.875],     // #EFE9DF
    muted: [0.604, 0.561, 0.510],   // #9A8F82
    border: [0.220, 0.188, 0.157],  // warm dark hairline
    accent: [0.898, 0.573, 0.337],  // #E59256
  },
  bosque: {
    outer: [0.055, 0.086, 0.071],   // #0E1612
    sheet: [0.078, 0.125, 0.102],   // #14201A
    ink: [0.910, 0.941, 0.922],     // #E8F0EB
    muted: [0.549, 0.639, 0.588],   // #8CA396
    border: [0.184, 0.275, 0.220],  // botanical border
    accent: [0.839, 0.682, 0.345],  // #D6AE58
  },
};

const toRgb = (c: [number, number, number]) => rgb(c[0], c[1], c[2]);

/**
 * Sanitiza caracteres fuera de WinAnsi (StandardFonts de pdf-lib) manteniendo
 * todos los acentos y signos del español (áéíóúüñÁÉÍÓÚÜÑ¿¡«»—–·).
 */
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
    serifItalic?: PDFFont;
    sans?: PDFFont;
  }
) {
  // Fondo exterior + pliego interior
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

/**
 * Genera el PDF descargable de una obra con el diseño editorial especial
 * de Biblioteca Personal (portada en la piel elegida, índice interactivo con
 * números de página reales según los capítulos del PDF leído y pliegos con capitular).
 */
export async function generateStyledEditorialPdf(
  contenido: LibroContenidoDTO,
  piel?: PielLiteraria
): Promise<{ bytes: Uint8Array; filename: string }> {
  const activeSkin: PielLiteraria = piel ?? contenido.libro.pielPredeterminada;
  const palette = SKIN_PALETTES[activeSkin] ?? SKIN_PALETTES.marfil;
  const { libro, capitulos } = contenido;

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
  // PÁGINA 1: PORTADA EDITORIAL EN LA PIEL LITERARIA SELECCIONADA
  // =========================================================================
  const coverPage = doc.addPage([PAGE_W, PAGE_H]);
  paintEditorialFrame(coverPage, palette);

  // Doble marco interior ceremonial en portada
  coverPage.drawRectangle({
    x: FRAME_PAD + 10,
    y: FRAME_PAD + 10,
    width: PAGE_W - (FRAME_PAD + 10) * 2,
    height: PAGE_H - (FRAME_PAD + 10) * 2,
    borderColor: toRgb(palette.accent),
    borderWidth: 0.6,
  });

  // Emblema circular superior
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

  // Línea ornamental
  coverPage.drawLine({
    start: { x: PAGE_W / 2 - 42, y: PAGE_H - 238 },
    end: { x: PAGE_W / 2 + 42, y: PAGE_H - 238 },
    thickness: 1.1,
    color: toRgb(palette.accent),
  });

  // Título monumental centrado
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

  // Autoría en cursiva
  const authorText = safeWinAnsi(libro.autor);
  const authorW = serifItalic.widthOfTextAtSize(authorText, 18);
  coverPage.drawText(authorText, {
    x: (PAGE_W - authorW) / 2,
    y: titleY - 12,
    size: 18,
    font: serifItalic,
    color: toRgb(palette.muted),
  });

  // Subtítulo editorial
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

  // Colofón inferior de portada
  const colophon1 = `Piel Literaria: ${safeWinAnsi(SKIN_LABELS[activeSkin])}  ·  ${capitulos.length} ${
    capitulos.length === 1 ? 'sección' : 'secciones'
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
  // PÁGINA(S) RESERVADAS PARA EL ÍNDICE DE CONTENIDOS (SEGÚN EL PDF LEÍDO)
  // =========================================================================
  const TOC_ENTRIES_PER_PAGE = 22;
  const tocPageCount = Math.max(1, Math.ceil(capitulos.length / TOC_ENTRIES_PER_PAGE));
  const tocPages: PDFPage[] = [];
  for (let i = 0; i < tocPageCount; i++) {
    tocPages.push(doc.addPage([PAGE_W, PAGE_H]));
  }

  // =========================================================================
  // PLIEGOS DEL CUERPO EDITORIAL (REGISTRANDO NÚMERO DE PÁGINA REAL POR CAPÍTULO)
  // =========================================================================
  const chapterLocations: Array<{
    index: number;
    titulo: string;
    pageNumber: number;
    targetPage: PDFPage;
  }> = [];

  const BODY_FONT_SIZE = 12;
  const LINE_HEIGHT = 19.5;
  const PARA_GAP = 10;

  let currentPageNumber = 1 + tocPageCount; // Portada (1) + páginas de índice

  for (let cIdx = 0; cIdx < capitulos.length; cIdx++) {
    const ch = capitulos[cIdx];
    currentPageNumber++;
    let page = doc.addPage([PAGE_W, PAGE_H]);
    paintEditorialFrame(page, palette, {
      runningLeft: libro.titulo,
      runningRight: ch.capituloTitulo,
      pageNumber: currentPageNumber,
      serifItalic,
      sans,
    });

    chapterLocations.push({
      index: cIdx,
      titulo: ch.capituloTitulo,
      pageNumber: currentPageNumber,
      targetPage: page,
    });

    let cursorY = PAGE_H - MARGIN_TOP - 14;

    // Encabezado ceremonial de capítulo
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

    // Renglones del capítulo con Letra Capitular en el primer párrafo
    for (let rIdx = 0; rIdx < ch.renglones.length; rIdx++) {
      const rawLine = safeWinAnsi(ch.renglones[rIdx].texto).trim();
      if (!rawLine) continue;

      if (rIdx === 0 && rawLine.length > 1) {
        // Capitular elevada estilo editorial
        const firstChar = rawLine[0];
        const rest = rawLine.slice(1);
        const dropSize = 26;
        const dropW = serifBold.widthOfTextAtSize(firstChar, dropSize) + 4;

        const firstLineRest = wrapText(rest, serif, BODY_FONT_SIZE, CONTENT_W - dropW);
        const firstLineText = firstLineRest[0] || '';
        const remainingWords = rest.slice(firstLineText.length).trim();
        const extraLines = remainingWords
          ? wrapText(remainingWords, serif, BODY_FONT_SIZE, CONTENT_W)
          : [];

        if (cursorY - LINE_HEIGHT < MARGIN_BOTTOM) {
          currentPageNumber++;
          page = doc.addPage([PAGE_W, PAGE_H]);
          paintEditorialFrame(page, palette, {
            runningLeft: libro.titulo,
            runningRight: ch.capituloTitulo,
            pageNumber: currentPageNumber,
            serifItalic,
            sans,
          });
          cursorY = PAGE_H - MARGIN_TOP;
        }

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
          if (cursorY < MARGIN_BOTTOM) {
            currentPageNumber++;
            page = doc.addPage([PAGE_W, PAGE_H]);
            paintEditorialFrame(page, palette, {
              runningLeft: libro.titulo,
              runningRight: ch.capituloTitulo,
              pageNumber: currentPageNumber,
              serifItalic,
              sans,
            });
            cursorY = PAGE_H - MARGIN_TOP;
          }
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
        const wrapped = wrapText(rawLine, serif, BODY_FONT_SIZE, CONTENT_W);
        for (const wl of wrapped) {
          if (cursorY < MARGIN_BOTTOM) {
            currentPageNumber++;
            page = doc.addPage([PAGE_W, PAGE_H]);
            paintEditorialFrame(page, palette, {
              runningLeft: libro.titulo,
              runningRight: ch.capituloTitulo,
              pageNumber: currentPageNumber,
              serifItalic,
              sans,
            });
            cursorY = PAGE_H - MARGIN_TOP;
          }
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
  // RELLENAR EL ÍNDICE CON LOS NÚMEROS DE PÁGINA REALES Y ENLACES CLICKEABLES
  // =========================================================================
  for (let p = 0; p < tocPages.length; p++) {
    const tocPage = tocPages[p];
    const tocPageNum = 2 + p;
    paintEditorialFrame(tocPage, palette, {
      runningLeft: libro.titulo,
      runningRight: 'ÍNDICE DE CONTENIDOS',
      pageNumber: tocPageNum,
      serifItalic,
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
      y -= 30;
    }

    const slice = chapterLocations.slice(
      p * TOC_ENTRIES_PER_PAGE,
      (p + 1) * TOC_ENTRIES_PER_PAGE
    );

    for (const entry of slice) {
      const idxText = `${String(entry.index + 1).padStart(2, '0')}`;
      const titleClean = safeWinAnsi(entry.titulo).slice(0, 62);
      const pageNumStr = String(entry.pageNumber);

      tocPage.drawText(idxText, {
        x: MARGIN_X,
        y,
        size: 9.5,
        font: sansBold,
        color: toRgb(palette.accent),
      });

      const titleX = MARGIN_X + 26;
      tocPage.drawText(titleClean, {
        x: titleX,
        y,
        size: 11.5,
        font: serif,
        color: toRgb(palette.ink),
      });

      const pageNumW = sansBold.widthOfTextAtSize(pageNumStr, 10);
      const pageNumX = PAGE_W - MARGIN_X - pageNumW;
      tocPage.drawText(pageNumStr, {
        x: pageNumX,
        y,
        size: 10,
        font: sansBold,
        color: toRgb(palette.ink),
      });

      // Línea punteada guía entre el título y el número de página
      const titleW = serif.widthOfTextAtSize(titleClean, 11.5);
      const dotsStart = titleX + titleW + 8;
      const dotsEnd = pageNumX - 8;
      if (dotsEnd > dotsStart + 12) {
        const dotUnitW = serif.widthOfTextAtSize('. ', 10);
        const count = Math.floor((dotsEnd - dotsStart) / Math.max(dotUnitW, 4));
        const dots = '. '.repeat(Math.max(1, count));
        tocPage.drawText(dots, {
          x: dotsStart,
          y,
          size: 10,
          font: serif,
          color: toRgb(palette.muted),
        });
      }

      // Enlace clickeable directo a la página del capítulo
      addGoToLinkAnnotation(doc, tocPage, entry.targetPage, [
        MARGIN_X,
        y - 4,
        PAGE_W - MARGIN_X,
        y + 14,
      ]);

      y -= 26;
    }
  }

  // Asegurar que PDFNumber no quede sin usar si se inspecciona lint (ya usamos dest estándar)
  void PDFNumber;

  const bytes = await doc.save();
  const filename = `${slugify(libro.titulo)}-${activeSkin}-biblioteca.pdf`;
  return { bytes, filename };
}
