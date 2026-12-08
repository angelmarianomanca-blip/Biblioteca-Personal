import {
  PDFArray,
  PDFDocument,
  PDFName,
  PDFPage,
  PDFFont,
  StandardFonts,
  rgb,
  type RGB,
} from 'pdf-lib';
import type { PielLiteraria } from '@/db/schema';
import type {
  LibroContenidoDTO,
  RenglonContenidoDTO,
} from '@/services/libros.service';
import {
  agruparRenglones,
  BOXED_TIPOS,
  esAptoParaCapitular,
  esPullQuoteEditorial,
  extraerEpigrafeDePortada,
  parseListaItem,
  TIPO_LABELS,
} from './estructura';
import { SKIN_LABELS, slugify } from './format';

type RGBTuple = [number, number, number];

interface EditorialPalette {
  pageBg: RGBTuple;
  coverFrameOuter: RGBTuple;
  coverFrameInner: RGBTuple;
  ink: RGBTuple;
  muted: RGBTuple;
  subtle: RGBTuple;
  hairline: RGBTuple;
  accent: RGBTuple;
  gold: RGBTuple;
  watermark: RGBTuple;
  cardBg: RGBTuple;
  cardBorder: RGBTuple;
  sageBg: RGBTuple;
  sageBorder: RGBTuple;
  sageAccent: RGBTuple;
  amberBg: RGBTuple;
  amberBorder: RGBTuple;
  amberAccent: RGBTuple;
  pillBg: RGBTuple;
  pillText: RGBTuple;
}

const SKIN_PALETTES: Record<PielLiteraria, EditorialPalette> = {
  marfil: {
    pageBg: [0.988, 0.976, 0.957], // #FCF9F4 alabastro cálido luminoso
    coverFrameOuter: [0.76, 0.67, 0.51],
    coverFrameInner: [0.85, 0.78, 0.66],
    ink: [0.133, 0.11, 0.09], // #221C17
    muted: [0.42, 0.376, 0.333], // #6B6055
    subtle: [0.62, 0.57, 0.51],
    hairline: [0.875, 0.835, 0.77],
    accent: [0.58, 0.23, 0.16], // #943B29 borgoña/terracota editorial
    gold: [0.725, 0.565, 0.29], // #B9904A oro viejo
    watermark: [0.87, 0.82, 0.74],
    cardBg: [0.965, 0.941, 0.902], // #F6F0E6 pergamino suave
    cardBorder: [0.895, 0.85, 0.78],
    sageBg: [0.937, 0.953, 0.933], // #EFF3EE salvia botánico
    sageBorder: [0.82, 0.865, 0.82],
    sageAccent: [0.245, 0.365, 0.295], // #3F5D4B verde salvia oscuro
    amberBg: [0.98, 0.957, 0.906], // #FAF4E7 ámbar cremoso
    amberBorder: [0.895, 0.825, 0.685],
    amberAccent: [0.69, 0.47, 0.16], // #B07829 ocre dorado
    pillBg: [0.935, 0.922, 0.895],
    pillText: [0.36, 0.34, 0.3],
  },
  sepia: {
    pageBg: [0.949, 0.906, 0.824],
    coverFrameOuter: [0.66, 0.53, 0.36],
    coverFrameInner: [0.78, 0.68, 0.52],
    ink: [0.185, 0.133, 0.086],
    muted: [0.44, 0.355, 0.265],
    subtle: [0.58, 0.49, 0.39],
    hairline: [0.815, 0.735, 0.61],
    accent: [0.58, 0.26, 0.13],
    gold: [0.67, 0.48, 0.22],
    watermark: [0.835, 0.76, 0.64],
    cardBg: [0.918, 0.863, 0.768],
    cardBorder: [0.815, 0.735, 0.61],
    sageBg: [0.89, 0.885, 0.81],
    sageBorder: [0.76, 0.75, 0.65],
    sageAccent: [0.28, 0.37, 0.26],
    amberBg: [0.935, 0.882, 0.775],
    amberBorder: [0.82, 0.71, 0.53],
    amberAccent: [0.63, 0.4, 0.14],
    pillBg: [0.885, 0.825, 0.725],
    pillText: [0.36, 0.28, 0.2],
  },
  nocturna: {
    pageBg: [0.09, 0.075, 0.062],
    coverFrameOuter: [0.54, 0.39, 0.25],
    coverFrameInner: [0.32, 0.25, 0.19],
    ink: [0.94, 0.915, 0.875],
    muted: [0.63, 0.58, 0.52],
    subtle: [0.46, 0.42, 0.37],
    hairline: [0.23, 0.195, 0.165],
    accent: [0.89, 0.55, 0.33],
    gold: [0.84, 0.66, 0.38],
    watermark: [0.22, 0.185, 0.15],
    cardBg: [0.13, 0.108, 0.088],
    cardBorder: [0.24, 0.2, 0.165],
    sageBg: [0.11, 0.145, 0.125],
    sageBorder: [0.21, 0.29, 0.24],
    sageAccent: [0.55, 0.76, 0.62],
    amberBg: [0.15, 0.125, 0.09],
    amberBorder: [0.34, 0.26, 0.16],
    amberAccent: [0.9, 0.71, 0.38],
    pillBg: [0.18, 0.15, 0.12],
    pillText: [0.82, 0.76, 0.68],
  },
  bosque: {
    pageBg: [0.075, 0.118, 0.096],
    coverFrameOuter: [0.62, 0.51, 0.28],
    coverFrameInner: [0.28, 0.36, 0.3],
    ink: [0.915, 0.945, 0.925],
    muted: [0.57, 0.66, 0.61],
    subtle: [0.41, 0.5, 0.45],
    hairline: [0.195, 0.285, 0.235],
    accent: [0.84, 0.68, 0.34],
    gold: [0.84, 0.68, 0.34],
    watermark: [0.18, 0.26, 0.215],
    cardBg: [0.105, 0.16, 0.132],
    cardBorder: [0.21, 0.305, 0.25],
    sageBg: [0.12, 0.19, 0.155],
    sageBorder: [0.25, 0.36, 0.3],
    sageAccent: [0.64, 0.84, 0.72],
    amberBg: [0.145, 0.175, 0.12],
    amberBorder: [0.36, 0.33, 0.2],
    amberAccent: [0.88, 0.73, 0.38],
    pillBg: [0.145, 0.215, 0.175],
    pillText: [0.78, 0.86, 0.81],
  },
};

const toRgb = (c: RGBTuple): RGB => rgb(c[0], c[1], c[2]);

const PAGE_W = 595.28; // A4
const PAGE_H = 841.89;
const MARGIN_X = 56;
const MARGIN_TOP = 76;
const MARGIN_BOTTOM = 68;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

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

function truncateToWidth(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string {
  const clean = safeWinAnsi(text).replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (font.widthOfTextAtSize(clean, fontSize) <= maxWidth) return clean;
  let end = clean.length - 1;
  while (end > 4) {
    const candidate = `${clean.slice(0, end).trimEnd()}...`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      return candidate;
    }
    end--;
  }
  return `${clean.slice(0, 4)}...`;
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
      // Si una sola palabra supera maxWidth, aceptarla entera sin loop infinito
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Envuelve texto con sangría especial en las primeras N líneas (ideal para capitular de 2 líneas
 * sin jamás duplicar ni omitir una sola letra).
 */
function wrapWithFirstLinesIndent(
  text: string,
  font: PDFFont,
  fontSize: number,
  firstLinesWidth: number,
  fullWidth: number,
  indentedLineCount = 2
): string[] {
  const clean = safeWinAnsi(text).replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let idx = 0;

  while (idx < words.length) {
    const maxW = lines.length < indentedLineCount ? firstLinesWidth : fullWidth;
    let current = words[idx++];
    while (idx < words.length) {
      const candidate = `${current} ${words[idx]}`;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxW) {
        current = candidate;
        idx++;
      } else {
        break;
      }
    }
    lines.push(current);
  }
  return lines;
}

/**
 * Dibuja texto con tracking (espaciado entre letras) — firma tipográfica editorial.
 */
function measureTrackedWidth(
  text: string,
  font: PDFFont,
  size: number,
  tracking: number
): number {
  const clean = safeWinAnsi(text);
  if (!clean) return 0;
  return (
    font.widthOfTextAtSize(clean, size) +
    Math.max(0, clean.length - 1) * tracking
  );
}

function drawTrackedText(
  page: PDFPage,
  text: string,
  opts: {
    x: number;
    y: number;
    size: number;
    font: PDFFont;
    color: RGB;
    tracking?: number;
    align?: 'left' | 'center' | 'right';
  }
) {
  const clean = safeWinAnsi(text);
  if (!clean) return;
  const tracking = opts.tracking ?? 1.2;
  const totalW = measureTrackedWidth(clean, opts.font, opts.size, tracking);
  let cursorX = opts.x;
  if (opts.align === 'center') cursorX = opts.x - totalW / 2;
  else if (opts.align === 'right') cursorX = opts.x - totalW;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    page.drawText(ch, {
      x: cursorX,
      y: opts.y,
      size: opts.size,
      font: opts.font,
      color: opts.color,
    });
    cursorX += opts.font.widthOfTextAtSize(ch, opts.size) + tracking;
  }
}

/**
 * Rectángulo con esquinas redondeadas usando SVG path nativo de pdf-lib.
 * Nota: en pdf-lib drawSvgPath, el origen (x, y) corresponde al borde superior-izquierdo
 * y el eje Y del path crece hacia ABAJO.
 */
function drawRoundedRect(
  page: PDFPage,
  x: number,
  bottomY: number,
  width: number,
  height: number,
  radius: number,
  opts: {
    fill?: RGB;
    border?: RGB;
    borderWidth?: number;
  }
) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const topY = bottomY + height;
  const d = [
    `M ${r} 0`,
    `L ${width - r} 0`,
    `Q ${width} 0 ${width} ${r}`,
    `L ${width} ${height - r}`,
    `Q ${width} ${height} ${width - r} ${height}`,
    `L ${r} ${height}`,
    `Q 0 ${height} 0 ${height - r}`,
    `L 0 ${r}`,
    `Q 0 0 ${r} 0`,
    'Z',
  ].join(' ');

  page.drawSvgPath(d, {
    x,
    y: topY,
    color: opts.fill,
    borderColor: opts.border,
    borderWidth: opts.border ? opts.borderWidth ?? 0.7 : undefined,
  });
}

/**
 * Filete horizontal con rombo editorial centrado (────── ◆ ──────).
 */
function drawDiamondDivider(
  page: PDFPage,
  leftX: number,
  rightX: number,
  y: number,
  lineColor: RGB,
  diamondColor: RGB,
  diamondSize = 3.2
) {
  const cx = (leftX + rightX) / 2;
  const gap = diamondSize + 9;
  if (cx - gap > leftX) {
    page.drawLine({
      start: { x: leftX, y },
      end: { x: cx - gap, y },
      thickness: 0.65,
      color: lineColor,
    });
  }
  if (rightX > cx + gap) {
    page.drawLine({
      start: { x: cx + gap, y },
      end: { x: rightX, y },
      thickness: 0.65,
      color: lineColor,
    });
  }
  const s = diamondSize;
  page.drawSvgPath(`M 0 ${-s} L ${s} 0 L 0 ${s} L ${-s} 0 Z`, {
    x: cx,
    y,
    color: diamondColor,
  });
}

/**
 * Ornamento delicado para tarjetas de Oración / Meditación (─── ◊ ───).
 */
function drawPrayerOrnament(
  page: PDFPage,
  cx: number,
  y: number,
  lineColor: RGB,
  accentColor: RGB
) {
  page.drawLine({
    start: { x: cx - 34, y },
    end: { x: cx - 7, y },
    thickness: 0.65,
    color: lineColor,
  });
  page.drawLine({
    start: { x: cx + 7, y },
    end: { x: cx + 34, y },
    thickness: 0.65,
    color: lineColor,
  });
  page.drawSvgPath('M 0 -5 L 3.4 0 L 0 5 L -3.4 0 Z', {
    x: cx,
    y,
    borderColor: accentColor,
    borderWidth: 0.9,
  });
}

/**
 * Pequeño icono vectorial de casilla verificada (para Prácticas / Desafíos).
 */
function drawCheckboxIcon(page: PDFPage, x: number, y: number, color: RGB) {
  drawRoundedRect(page, x, y - 1.5, 8.5, 8.5, 1.8, {
    border: color,
    borderWidth: 0.9,
  });
  page.drawSvgPath('M 1.8 4.4 L 3.6 6.2 L 6.8 2.4', {
    x,
    y: y + 7,
    borderColor: color,
    borderWidth: 1.0,
  });
}

/**
 * Pequeño icono vectorial de brújula/círculo (para En la vida real / Ejemplos).
 */
function drawCompassIcon(page: PDFPage, x: number, y: number, color: RGB) {
  page.drawCircle({
    x: x + 4.2,
    y: y + 2.8,
    size: 4.3,
    borderColor: color,
    borderWidth: 0.9,
  });
  page.drawSvgPath('M 2.5 5.6 L 5.9 2.2', {
    x: x,
    y: y + 6.8,
    borderColor: color,
    borderWidth: 0.95,
  });
}

/**
 * Emblema arquitectónico editorial para la portada (arco doble + rayos de luz +
 * libro abierto central + hojas botánicas laterales, inspirado y elevado sobre Devocional_Dias).
 */
function drawCoverArchEmblem(
  page: PDFPage,
  cx: number,
  baseY: number,
  palette: EditorialPalette
) {
  const gold = toRgb(palette.gold);
  const accent = toRgb(palette.accent);
  const sage = toRgb(palette.sageAccent);
  const card = toRgb(palette.cardBg);
  const frameInner = toRgb(palette.coverFrameInner);

  // Línea base arquitectónica
  page.drawLine({
    start: { x: cx - 96, y: baseY },
    end: { x: cx + 96, y: baseY },
    thickness: 0.75,
    color: gold,
  });

  // Arco exterior (132w x 120h)
  const w1 = 132;
  const h1 = 114;
  page.drawSvgPath(
    `M 0 ${h1} L 0 66 A 66 66 0 0 1 ${w1} 66 L ${w1} ${h1}`,
    {
      x: cx - w1 / 2,
      y: baseY + h1,
      borderColor: gold,
      borderWidth: 0.85,
    }
  );

  // Arco interior sutil
  const w2 = 118;
  const h2 = 107;
  page.drawSvgPath(
    `M 0 ${h2} L 0 59 A 59 59 0 0 1 ${w2} 59 L ${w2} ${h2}`,
    {
      x: cx - w2 / 2,
      y: baseY + h2,
      borderColor: frameInner,
      borderWidth: 0.55,
    }
  );

  // Hornacina central rellena crema cálida
  const w3 = 56;
  const h3 = 72;
  page.drawSvgPath(
    `M 0 ${h3} L 0 28 A 28 28 0 0 1 ${w3} 28 L ${w3} ${h3} Z`,
    {
      x: cx - w3 / 2,
      y: baseY + h3,
      color: card,
      borderColor: gold,
      borderWidth: 0.65,
    }
  );

  // Medallón luminoso superior dentro de la hornacina
  page.drawCircle({
    x: cx,
    y: baseY + 47,
    size: 15,
    color: toRgb(palette.pageBg),
    borderColor: frameInner,
    borderWidth: 0.5,
  });

  // Motivo central: estrella/cruz editorial estilizada
  page.drawLine({
    start: { x: cx, y: baseY + 35 },
    end: { x: cx, y: baseY + 59 },
    thickness: 1.35,
    color: accent,
  });
  page.drawLine({
    start: { x: cx - 9, y: baseY + 50 },
    end: { x: cx + 9, y: baseY + 50 },
    thickness: 1.2,
    color: accent,
  });

  // Libro abierto minimalista en la base de la hornacina
  page.drawSvgPath('M -15 0 Q -7 -4 0 0 Q 7 -4 15 0', {
    x: cx,
    y: baseY + 19,
    borderColor: accent,
    borderWidth: 1.0,
  });
  page.drawSvgPath('M -15 4 Q -7 0 0 4 Q 7 0 15 4', {
    x: cx,
    y: baseY + 19,
    borderColor: gold,
    borderWidth: 0.75,
  });

  // Rayos radiales dorados alrededor del arco interior
  const rays = [
    [-36, 52, -45, 55],
    [-28, 72, -35, 79],
    [0, 81, 0, 91],
    [28, 72, 35, 79],
    [36, 52, 45, 55],
  ];
  for (const [x1, y1, x2, y2] of rays) {
    page.drawLine({
      start: { x: cx + x1, y: baseY + y1 },
      end: { x: cx + x2, y: baseY + y2 },
      thickness: 0.65,
      color: gold,
    });
  }

  // Ramitas botánicas salvia a izquierda y derecha
  page.drawSvgPath('M 0 0 Q -14 -14 -20 -34', {
    x: cx - 32,
    y: baseY + 2,
    borderColor: sage,
    borderWidth: 0.85,
  });
  page.drawSvgPath('M 0 0 Q 14 -14 20 -34', {
    x: cx + 32,
    y: baseY + 2,
    borderColor: sage,
    borderWidth: 0.85,
  });

  const leftLeaves = [
    [-39, 10],
    [-44, 19],
    [-49, 28],
    [-35, 16],
    [-41, 25],
  ];
  for (const [lx, ly] of leftLeaves) {
    page.drawCircle({ x: cx + lx, y: baseY + ly, size: 2.0, color: sage });
  }
  const rightLeaves = [
    [39, 10],
    [44, 19],
    [49, 28],
    [35, 16],
    [41, 25],
  ];
  for (const [rx, ry] of rightLeaves) {
    page.drawCircle({ x: cx + rx, y: baseY + ry, size: 2.0, color: sage });
  }
}

/**
 * Pinta el fondo limpio y los encabezados/pies corridos de una página de contenido o índice
 * (sin cajas asfixiantes, estilo editorial impreso contemporáneo).
 */
function paintCleanEditorialPage(
  page: PDFPage,
  palette: EditorialPalette,
  options: {
    runningLeft: string;
    runningRight: string;
    footerLeft?: string;
    pageNumber?: number;
    sans: PDFFont;
    serif: PDFFont;
  }
) {
  // Fondo de papel cálido a sangre completa
  page.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_W,
    height: PAGE_H,
    color: toRgb(palette.pageBg),
  });

  // Running Header (con truncado por ancho real para jamás cortar palabras a mitad)
  const headerY = PAGE_H - 42;
  const leftHeader = truncateToWidth(
    options.runningLeft.toUpperCase(),
    options.sans,
    7.2,
    245
  );
  const rightHeader = truncateToWidth(
    options.runningRight.toUpperCase(),
    options.sans,
    7.2,
    180
  );
  drawTrackedText(page, leftHeader, {
    x: MARGIN_X,
    y: headerY,
    size: 7.2,
    font: options.sans,
    color: toRgb(palette.muted),
    tracking: 0.75,
    align: 'left',
  });
  drawTrackedText(page, rightHeader, {
    x: PAGE_W - MARGIN_X,
    y: headerY,
    size: 7.2,
    font: options.sans,
    color: toRgb(palette.muted),
    tracking: 0.75,
    align: 'right',
  });
  page.drawLine({
    start: { x: MARGIN_X, y: headerY - 9 },
    end: { x: PAGE_W - MARGIN_X, y: headerY - 9 },
    thickness: 0.5,
    color: toRgb(palette.hairline),
  });

  // Running Footer
  if (options.pageNumber !== undefined) {
    const footerRuleY = 50;
    page.drawLine({
      start: { x: MARGIN_X, y: footerRuleY },
      end: { x: PAGE_W - MARGIN_X, y: footerRuleY },
      thickness: 0.5,
      color: toRgb(palette.hairline),
    });

    if (options.footerLeft) {
      page.drawText(safeWinAnsi(options.footerLeft).slice(0, 62), {
        x: MARGIN_X,
        y: 35,
        size: 7.8,
        font: options.sans,
        color: toRgb(palette.subtle),
      });
    }

    const numStr = String(options.pageNumber);
    const numW = options.serif.widthOfTextAtSize(numStr, 10.5);
    page.drawText(numStr, {
      x: PAGE_W - MARGIN_X - numW,
      y: 34,
      size: 10.5,
      font: options.serif,
      color: toRgb(palette.accent),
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

interface ChapterTocMeta {
  numero: number;
  titulo: string;
  preview: string;
  subCount: number;
  startPage: number;
  endPage: number;
  targetPage: PDFPage;
  subtitulos: Array<{
    titulo: string;
    pageNumber: number;
    targetPage: PDFPage;
  }>;
}

/**
 * Divide un título largo en 2 segmentos para portada bicolor (tinta oscura + cursiva acento).
 */
function splitCoverTitleTwoTone(
  title: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): { darkLines: string[]; accentLines: string[] } {
  const allLines = wrapText(title, font, fontSize, maxWidth);
  if (allLines.length <= 1) {
    // Si cabe en 1 línea pero tiene coma o dos puntos, separar para efecto bicolor
    const sepMatch = title.match(/^(.+?[,:])\s+(.+)$/);
    if (sepMatch) {
      return {
        darkLines: [safeWinAnsi(sepMatch[1])],
        accentLines: [safeWinAnsi(sepMatch[2])],
      };
    }
    const words = safeWinAnsi(title).split(/\s+/);
    if (words.length >= 4) {
      const mid = Math.ceil(words.length / 2);
      return {
        darkLines: [words.slice(0, mid).join(' ')],
        accentLines: [words.slice(mid).join(' ')],
      };
    }
    return { darkLines: allLines, accentLines: [] };
  }
  const splitAt = Math.ceil(allLines.length / 2);
  return {
    darkLines: allLines.slice(0, splitAt),
    accentLines: allLines.slice(splitAt),
  };
}

/**
 * Genera el PDF editorial de colección inspirado y elevado sobre el estándar de
 * edición impresa contemporánea (Devocional_Dias):
 * - Portada arquitectónica con marco doble dorado, emblema vectorial y título bicolor
 * - Guía de lectura + "Mapa de lectura" en tarjetas redondeadas con insignias circulares,
 *   rangos de páginas reales y enlaces clickeables
 * - Aperturas de capítulo con número marca de agua, píldora de disciplina y filete con rombo
 * - Capitular hundida real de 2 líneas (cero duplicación), citas en pergamino con « marca de agua,
 *   ejemplos en tarjeta salvia botánica, prácticas en tarjeta ocre con casilla, pull-quotes
 *   centrados entre filetes dorados y oraciones con ornamento central.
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
  doc.setCreator('Biblioteca — Edición Editorial');

  const serif = await doc.embedFont(StandardFonts.TimesRoman);
  const serifBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const serifItalic = await doc.embedFont(StandardFonts.TimesRomanItalic);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold);

  // =========================================================================
  // PÁGINA 1: PORTADA EDITORIAL DE LUJO
  // =========================================================================
  const coverPage = doc.addPage([PAGE_W, PAGE_H]);
  coverPage.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_W,
    height: PAGE_H,
    color: toRgb(palette.pageBg),
  });

  // Marco doble arquitectónico en oro antiguo
  const f1 = 28;
  const f2 = 38;
  coverPage.drawRectangle({
    x: f1,
    y: f1,
    width: PAGE_W - f1 * 2,
    height: PAGE_H - f1 * 2,
    borderColor: toRgb(palette.coverFrameOuter),
    borderWidth: 0.9,
  });
  coverPage.drawRectangle({
    x: f2,
    y: f2,
    width: PAGE_W - f2 * 2,
    height: PAGE_H - f2 * 2,
    borderColor: toRgb(palette.coverFrameInner),
    borderWidth: 0.55,
  });

  // Encabezado superior con tracking
  drawTrackedText(coverPage, 'BIBLIOTECA  ·  EDICIÓN EDITORIAL', {
    x: PAGE_W / 2,
    y: PAGE_H - 96,
    size: 8.5,
    font: sansBold,
    color: toRgb(palette.accent),
    tracking: 2.0,
    align: 'center',
  });
  drawTrackedText(
    coverPage,
    `${libro.disciplinaNombre.toUpperCase()}  ·  ${SKIN_LABELS[activeSkin].toUpperCase()}`,
    {
      x: PAGE_W / 2,
      y: PAGE_H - 116,
      size: 7.8,
      font: sans,
      color: toRgb(palette.muted),
      tracking: 1.6,
      align: 'center',
    }
  );

  // Emblema arquitectónico vectorial centrado
  drawCoverArchEmblem(coverPage, PAGE_W / 2, PAGE_H - 336, palette);

  // Título editorial bicolor (tinta oscura + cursiva borgoña/acento)
  const titleSize = libro.titulo.length > 42 ? 28 : 33;
  const titleLineH = titleSize + 7;
  const { darkLines, accentLines } = splitCoverTitleTwoTone(
    libro.titulo,
    serifBold,
    titleSize,
    CONTENT_W - 44
  );

  let coverY = PAGE_H - 388;
  for (const dl of darkLines.slice(0, 3)) {
    const lw = serifBold.widthOfTextAtSize(dl, titleSize);
    coverPage.drawText(dl, {
      x: (PAGE_W - lw) / 2,
      y: coverY,
      size: titleSize,
      font: serifBold,
      color: toRgb(palette.ink),
    });
    coverY -= titleLineH;
  }
  for (const al of accentLines.slice(0, 2)) {
    const lw = serifItalic.widthOfTextAtSize(al, titleSize);
    coverPage.drawText(al, {
      x: (PAGE_W - lw) / 2,
      y: coverY,
      size: titleSize,
      font: serifItalic,
      color: toRgb(palette.accent),
    });
    coverY -= titleLineH;
  }

  // Filete con rombo editorial
  coverY -= 8;
  drawDiamondDivider(
    coverPage,
    PAGE_W / 2 - 86,
    PAGE_W / 2 + 86,
    coverY,
    toRgb(palette.gold),
    toRgb(palette.accent),
    3.5
  );
  coverY -= 26;

  // Autor y reseña breve
  const authorClean = safeWinAnsi(libro.autor);
  const authorW = serifItalic.widthOfTextAtSize(authorClean, 16);
  coverPage.drawText(authorClean, {
    x: (PAGE_W - authorW) / 2,
    y: coverY,
    size: 16,
    font: serifItalic,
    color: toRgb(palette.ink),
  });
  coverY -= 24;

  const isGenericSub = /^Edici[óo]n digital maquetada desde PDF/i.test(
    libro.subtitulo || ''
  );
  if (libro.subtitulo && !isGenericSub) {
    const subLines = wrapText(libro.subtitulo, serif, 11.5, CONTENT_W - 88);
    for (const sl of subLines.slice(0, 3)) {
      const sw = serif.widthOfTextAtSize(sl, 11.5);
      coverPage.drawText(sl, {
        x: (PAGE_W - sw) / 2,
        y: coverY,
        size: 11.5,
        font: serif,
        color: toRgb(palette.muted),
      });
      coverY -= 16;
    }
  }

  // Cinta de metadatos enmarcada por doble línea dorada
  const ribbonY = Math.min(coverY - 18, 250);
  const ribbonText = `${capitulos.length} ${
    capitulos.length === 1 ? 'SECCIÓN' : 'SECCIONES'
  }  ·  ${libro.duracionTexto.toUpperCase()}`;
  const ribbonW = Math.max(
    185,
    measureTrackedWidth(ribbonText, sansBold, 7.6, 1.4) + 34
  );
  coverPage.drawLine({
    start: { x: (PAGE_W - ribbonW) / 2, y: ribbonY + 13 },
    end: { x: (PAGE_W + ribbonW) / 2, y: ribbonY + 13 },
    thickness: 0.9,
    color: toRgb(palette.gold),
  });
  drawTrackedText(coverPage, ribbonText, {
    x: PAGE_W / 2,
    y: ribbonY,
    size: 7.6,
    font: sansBold,
    color: toRgb(palette.ink),
    tracking: 1.4,
    align: 'center',
  });
  coverPage.drawLine({
    start: { x: (PAGE_W - ribbonW) / 2, y: ribbonY - 9 },
    end: { x: (PAGE_W + ribbonW) / 2, y: ribbonY - 9 },
    thickness: 0.9,
    color: toRgb(palette.gold),
  });

  // Epígrafe de cierre en la parte inferior de la portada
  const epigraph = extraerEpigrafeDePortada(capitulos);
  if (epigraph) {
    const quoted = epigraph.startsWith('«') ? epigraph : `«${epigraph}»`;
    const epLines = wrapText(quoted, serifItalic, 10.8, CONTENT_W - 92).slice(0, 4);
    let epY = 148;
    for (const el of epLines) {
      const ew = serifItalic.widthOfTextAtSize(el, 10.8);
      coverPage.drawText(el, {
        x: (PAGE_W - ew) / 2,
        y: epY,
        size: 10.8,
        font: serifItalic,
        color: toRgb(palette.muted),
      });
      epY -= 15.5;
    }
    drawTrackedText(coverPage, libro.autor.toUpperCase().slice(0, 36), {
      x: PAGE_W / 2,
      y: epY - 6,
      size: 7.4,
      font: sansBold,
      color: toRgb(palette.accent),
      tracking: 1.8,
      align: 'center',
    });
  } else {
    drawTrackedText(coverPage, 'BIBLIOTECA  ·  EDICIÓN DIGITAL DE COLECCIÓN', {
      x: PAGE_W / 2,
      y: 86,
      size: 7.4,
      font: sans,
      color: toRgb(palette.subtle),
      tracking: 1.6,
      align: 'center',
    });
  }

  // =========================================================================
  // PRE-CÁLCULO EXACTO DE PÁGINAS PARA "MAPA DE LECTURA" (ÍNDICE VISUAL)
  // =========================================================================
  const showGuideGridOnToc = capitulos.length <= 12;
  const TOC_FIRST_PAGE_USABLE_H = showGuideGridOnToc ? 355 : 590;
  const TOC_NEXT_PAGE_USABLE_H = 665;
  const CARD_H = 44;
  const CARD_GAP = 8;
  const SUB_H = 16;

  // Calcular cuántas páginas exactas ocuparán las tarjetas + subsecciones
  let simPage = 1;
  let simRem = TOC_FIRST_PAGE_USABLE_H;
  for (const ch of capitulos) {
    const subCount = Math.min(
      6,
      ch.renglones.filter((r) => r.tipo === 'subtitulo').length
    );
    const needed = CARD_H + CARD_GAP + subCount * SUB_H + (subCount > 0 ? 4 : 0);
    if (needed > simRem) {
      simPage++;
      simRem = TOC_NEXT_PAGE_USABLE_H;
    }
    simRem -= needed;
  }
  const tocPageCount = Math.max(1, simPage);
  const tocPages: PDFPage[] = [];
  for (let i = 0; i < tocPageCount; i++) {
    tocPages.push(doc.addPage([PAGE_W, PAGE_H]));
  }

  // =========================================================================
  // CUERPO EDITORIAL: APERTURAS DE CAPÍTULO Y BLOQUES DIFERENCIADOS
  // =========================================================================
  const chapterMetas: ChapterTocMeta[] = [];

  const BODY_SIZE = 11.4;
  const LINE_H = 17.6;
  const PARA_GAP = 9.5;

  let currentPageNumber = 1 + tocPageCount;

  for (let cIdx = 0; cIdx < capitulos.length; cIdx++) {
    const ch = capitulos[cIdx];
    currentPageNumber++;
    const startPageNum = currentPageNumber;
    let page = doc.addPage([PAGE_W, PAGE_H]);
    paintCleanEditorialPage(page, palette, {
      runningLeft: libro.titulo,
      runningRight: libro.disciplinaNombre,
      footerLeft: `${ch.capituloTitulo}`,
      pageNumber: currentPageNumber,
      sans,
      serif,
    });
    const chapterFirstPage = page;

    const subEntries: ChapterTocMeta['subtitulos'] = [];
    let cursorY = PAGE_H - MARGIN_TOP;

    const ensureSpace = (needed: number) => {
      if (cursorY - needed < MARGIN_BOTTOM) {
        currentPageNumber++;
        page = doc.addPage([PAGE_W, PAGE_H]);
        paintCleanEditorialPage(page, palette, {
          runningLeft: libro.titulo,
          runningRight: ch.capituloTitulo,
          footerLeft: ch.capituloTitulo,
          pageNumber: currentPageNumber,
          sans,
          serif,
        });
        cursorY = PAGE_H - MARGIN_TOP;
      }
    };

    // --- APERTURA DE CAPÍTULO (estilo Devocional_Dias mejorado) ---
    const capEyebrow = `CAPÍTULO ${String(cIdx + 1).padStart(2, '0')}  ·  ${libro.disciplinaNombre.toUpperCase()}`;
    drawTrackedText(page, capEyebrow.slice(0, 48), {
      x: MARGIN_X,
      y: cursorY,
      size: 7.8,
      font: sansBold,
      color: toRgb(palette.accent),
      tracking: 1.5,
      align: 'left',
    });

    // Píldora temática en la esquina derecha
    const pillLabel = safeWinAnsi(libro.disciplinaNombre.toUpperCase().slice(0, 18));
    const pillTextW = measureTrackedWidth(pillLabel, sansBold, 6.8, 1.0);
    const pillW = pillTextW + 18;
    drawRoundedRect(page, PAGE_W - MARGIN_X - pillW, cursorY - 4.5, pillW, 17, 8.5, {
      fill: toRgb(palette.pillBg),
      border: toRgb(palette.hairline),
      borderWidth: 0.55,
    });
    drawTrackedText(page, pillLabel, {
      x: PAGE_W - MARGIN_X - pillW / 2,
      y: cursorY + 1,
      size: 6.8,
      font: sansBold,
      color: toRgb(palette.pillText),
      tracking: 1.0,
      align: 'center',
    });

    cursorY -= 28;

    // Número de capítulo grande en marca de agua a la derecha ("01", "02"...)
    const wmNum = String(cIdx + 1).padStart(2, '0');
    const wmW = serif.widthOfTextAtSize(wmNum, 36);
    page.drawText(wmNum, {
      x: PAGE_W - MARGIN_X - wmW,
      y: cursorY - 6,
      size: 36,
      font: serif,
      color: toRgb(palette.watermark),
    });

    // Título principal del capítulo en serif grande
    const chTitleLines = wrapText(ch.capituloTitulo, serifBold, 22, CONTENT_W - 64);
    for (const tl of chTitleLines) {
      page.drawText(tl, {
        x: MARGIN_X,
        y: cursorY,
        size: 22,
        font: serifBold,
        color: toRgb(palette.ink),
      });
      cursorY -= 26;
    }

    cursorY -= 4;
    // Filete de ancho completo con rombo central
    drawDiamondDivider(
      page,
      MARGIN_X,
      PAGE_W - MARGIN_X,
      cursorY,
      toRgb(palette.gold),
      toRgb(palette.accent),
      3.0
    );
    cursorY -= 22;

    // --- CUERPO DE BLOQUES ESTRUCTURADOS ---
    const groups = agruparRenglones<RenglonContenidoDTO>(ch.renglones);
    let renderedDropcap = false;

    for (const group of groups) {
      // 1. SUBTÍTULO (con barra horizontal corta acento + ancla al índice)
      if (group.tipo === 'subtitulo') {
        const subText = group.items.map((x) => x.row.texto).join(' ').trim();
        if (!subText) continue;

        const isShortUpper =
          subText.length <= 42 && subText === subText.toUpperCase();

        if (isShortUpper) {
          ensureSpace(34);
          cursorY -= 10;
          subEntries.push({
            titulo: subText,
            pageNumber: currentPageNumber,
            targetPage: page,
          });
          // Barra horizontal corta terracota + etiqueta en versalitas con tracking
          page.drawLine({
            start: { x: MARGIN_X, y: cursorY + 3.2 },
            end: { x: MARGIN_X + 18, y: cursorY + 3.2 },
            thickness: 1.8,
            color: toRgb(palette.accent),
          });
          drawTrackedText(page, subText, {
            x: MARGIN_X + 26,
            y: cursorY,
            size: 8.8,
            font: sansBold,
            color: toRgb(palette.accent),
            tracking: 1.5,
            align: 'left',
          });
          cursorY -= 20;
        } else {
          const subLines = wrapText(subText, serifBold, 14, CONTENT_W - 14);
          ensureSpace(subLines.length * 19 + 22);
          cursorY -= 10;
          subEntries.push({
            titulo: subText,
            pageNumber: currentPageNumber,
            targetPage: page,
          });
          const barTop = cursorY + 11;
          for (const sl of subLines) {
            page.drawText(sl, {
              x: MARGIN_X + 12,
              y: cursorY,
              size: 14,
              font: serifBold,
              color: toRgb(palette.ink),
            });
            cursorY -= 19;
          }
          page.drawLine({
            start: { x: MARGIN_X + 1, y: barTop },
            end: { x: MARGIN_X + 1, y: cursorY + 14 },
            thickness: 2.2,
            color: toRgb(palette.accent),
          });
          cursorY -= 8;
        }
        continue;
      }

      // 2. BLOQUES EDITORIALES DIFERENCIADOS
      if (BOXED_TIPOS.has(group.tipo)) {
        const fullText = group.items
          .map((x) => x.row.texto)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (!fullText) continue;

        // 2a. PULL-QUOTE CENTRADO ENTRE FILETES DORADOS (estilo Devocional_Dias)
        if (esPullQuoteEditorial(group.tipo, fullText, group.etiqueta)) {
          const quoted = fullText.startsWith('«') ? fullText : `«${fullText}»`;
          const pqLines = wrapText(quoted, serifItalic, 12.6, CONTENT_W - 74);
          const blockH = pqLines.length * 19 + 34;
          ensureSpace(blockH + 12);
          cursorY -= 12;

          // Filete superior corto dorado
          page.drawLine({
            start: { x: PAGE_W / 2 - 58, y: cursorY },
            end: { x: PAGE_W / 2 + 58, y: cursorY },
            thickness: 0.75,
            color: toRgb(palette.gold),
          });
          cursorY -= 20;

          for (const pl of pqLines) {
            const pw = serifItalic.widthOfTextAtSize(pl, 12.6);
            page.drawText(pl, {
              x: (PAGE_W - pw) / 2,
              y: cursorY,
              size: 12.6,
              font: serifItalic,
              color: toRgb(palette.accent),
            });
            cursorY -= 19;
          }
          cursorY -= 2;
          // Filete inferior corto dorado
          page.drawLine({
            start: { x: PAGE_W / 2 - 58, y: cursorY },
            end: { x: PAGE_W / 2 + 58, y: cursorY },
            thickness: 0.75,
            color: toRgb(palette.gold),
          });
          cursorY -= 20;
          continue;
        }

        // 2b. ORACIÓN CENTRADA CON ORNAMENTO ── ◊ ── (estilo Devocional_Dias)
        if (group.tipo === 'oracion') {
          const label = (group.etiqueta || 'ORACIÓN FINAL').toUpperCase();
          const lines = wrapText(fullText, serifItalic, 11.2, CONTENT_W - 56);
          const boxH = 44 + lines.length * 17.2 + 14;
          if (boxH <= PAGE_H - MARGIN_TOP - MARGIN_BOTTOM - 20) {
            ensureSpace(boxH + 14);
            cursorY -= 6;
            const bottomY = cursorY - boxH;
            drawRoundedRect(page, MARGIN_X, bottomY, CONTENT_W, boxH, 7, {
              fill: toRgb(palette.cardBg),
              border: toRgb(palette.cardBorder),
              borderWidth: 0.7,
            });
            drawPrayerOrnament(
              page,
              PAGE_W / 2,
              cursorY - 16,
              toRgb(palette.gold),
              toRgb(palette.accent)
            );
            drawTrackedText(page, label, {
              x: PAGE_W / 2,
              y: cursorY - 31,
              size: 7.6,
              font: sansBold,
              color: toRgb(palette.accent),
              tracking: 1.6,
              align: 'center',
            });
            let ty = cursorY - 49;
            for (const ln of lines) {
              const w = serifItalic.widthOfTextAtSize(ln, 11.2);
              page.drawText(ln, {
                x: (PAGE_W - w) / 2,
                y: ty,
                size: 11.2,
                font: serifItalic,
                color: toRgb(palette.ink),
              });
              ty -= 17.2;
            }
            cursorY = bottomY - 14;
            continue;
          }
        }

        // 2c. DEFINICIÓN / GLOSARIO (dos partes con separador fino)
        if (group.tipo === 'definicion') {
          const term = safeWinAnsi(group.etiqueta || 'Término');
          const defLines = wrapText(fullText, serif, 10.8, CONTENT_W - 18);
          const blockH = 18 + defLines.length * 16 + 10;
          ensureSpace(blockH + 6);
          cursorY -= 4;
          page.drawLine({
            start: { x: MARGIN_X, y: cursorY + 10 },
            end: { x: MARGIN_X, y: cursorY - defLines.length * 16 - 4 },
            thickness: 2,
            color: toRgb(palette.gold),
          });
          page.drawText(term, {
            x: MARGIN_X + 12,
            y: cursorY,
            size: 10.5,
            font: sansBold,
            color: toRgb(palette.accent),
          });
          cursorY -= 15;
          for (const dl of defLines) {
            page.drawText(dl, {
              x: MARGIN_X + 12,
              y: cursorY,
              size: 10.8,
              font: serif,
              color: toRgb(palette.ink),
            });
            cursorY -= 16;
          }
          page.drawLine({
            start: { x: MARGIN_X + 12, y: cursorY + 6 },
            end: { x: PAGE_W - MARGIN_X, y: cursorY + 6 },
            thickness: 0.4,
            color: toRgb(palette.hairline),
          });
          cursorY -= 8;
          continue;
        }

        // 2d. TARJETAS TEMÁTICAS: EJEMPLO (Salvia + barra superior), PRÁCTICA (Ámbar + casilla), CITA (Pergamino + « marca de agua), NOTA / COMENTARIO LARGO
        const isEjemplo = group.tipo === 'ejemplo';
        const isPractica = group.tipo === 'practica';
        const isCita = group.tipo === 'cita';

        const cardFill = isEjemplo
          ? palette.sageBg
          : isPractica
          ? palette.amberBg
          : palette.cardBg;
        const cardStroke = isEjemplo
          ? palette.sageBorder
          : isPractica
          ? palette.amberBorder
          : palette.cardBorder;
        const cardAccent = isEjemplo
          ? palette.sageAccent
          : isPractica
          ? palette.amberAccent
          : palette.accent;

        // Separar etiqueta + posible subtítulo de tarjeta (ej. "En la vida real · Cuando una sonrisa...")
        let eyebrowText = (
          group.etiqueta ||
          TIPO_LABELS[group.tipo] ||
          'DESTACADO'
        ).toUpperCase();
        let cardHeading: string | null = null;
        if (isEjemplo && group.etiqueta && group.etiqueta.includes('·')) {
          const parts = group.etiqueta.split('·').map((s) => s.trim());
          eyebrowText = 'EN LA VIDA REAL  ·  EJEMPLO APLICABLE';
          if (parts[1] && !/ejemplo\s+aplicable/i.test(parts[1])) {
            cardHeading = parts[1];
          }
        }

        const boxFont = isCita && fullText.length < 300 ? serifItalic : serif;
        const innerPadX = 18;
        const innerPadY = 14;
        const innerW = CONTENT_W - innerPadX * 2;
        const headingLines = cardHeading
          ? wrapText(cardHeading, serifBold, 14.2, innerW)
          : [];
        const bodyLines = wrapText(fullText, boxFont, 10.9, innerW);

        const boxH =
          innerPadY * 2 +
          18 +
          (headingLines.length > 0 ? headingLines.length * 18 + 4 : 0) +
          bodyLines.length * 16.5;

        if (boxH <= PAGE_H - MARGIN_TOP - MARGIN_BOTTOM - 16) {
          ensureSpace(boxH + 14);
          cursorY -= 6;
          const bottomY = cursorY - boxH;

          // Tarjeta redondeada
          drawRoundedRect(page, MARGIN_X, bottomY, CONTENT_W, boxH, 7, {
            fill: toRgb(cardFill),
            border: toRgb(cardStroke),
            borderWidth: 0.7,
          });

          // Acento distintivo según tipo:
          // - Ejemplo: barra superior gruesa verde salvia
          // - Práctica / Cita / Nota: barra izquierda gruesa
          if (isEjemplo) {
            page.drawRectangle({
              x: MARGIN_X + 2,
              y: cursorY - 3,
              width: CONTENT_W - 4,
              height: 3,
              color: toRgb(cardAccent),
            });
          } else {
            page.drawRectangle({
              x: MARGIN_X,
              y: bottomY + 3,
              width: 3.2,
              height: boxH - 6,
              color: toRgb(cardAccent),
            });
          }

          // Marca de agua « en esquina superior derecha de Citas
          if (isCita) {
            page.drawText('«', {
              x: MARGIN_X + CONTENT_W - 28,
              y: cursorY - 30,
              size: 28,
              font: serifBold,
              color: toRgb(palette.watermark),
            });
          }

          let textY = cursorY - innerPadY - 6;
          let labelX = MARGIN_X + innerPadX;

          if (isEjemplo) {
            drawCompassIcon(page, labelX, textY, toRgb(cardAccent));
            labelX += 14;
          } else if (isPractica) {
            drawCheckboxIcon(page, labelX, textY, toRgb(cardAccent));
            labelX += 14;
          }

          drawTrackedText(page, eyebrowText.slice(0, 56), {
            x: labelX,
            y: textY,
            size: 7.4,
            font: sansBold,
            color: toRgb(cardAccent),
            tracking: 1.25,
            align: 'left',
          });
          textY -= 17;

          for (const hl of headingLines) {
            page.drawText(hl, {
              x: MARGIN_X + innerPadX,
              y: textY,
              size: 14.2,
              font: serifBold,
              color: toRgb(palette.ink),
            });
            textY -= 18;
          }
          if (headingLines.length > 0) textY -= 3;

          for (const bl of bodyLines) {
            page.drawText(bl, {
              x: MARGIN_X + innerPadX,
              y: textY,
              size: 10.9,
              font: boxFont,
              color: toRgb(palette.ink),
            });
            textY -= 16.5;
          }

          cursorY = bottomY - 14;
        } else {
          // Tarjeta larga multipágina: barra lateral continua y limpia
          ensureSpace(36);
          cursorY -= 4;
          drawTrackedText(page, eyebrowText.slice(0, 56), {
            x: MARGIN_X + 14,
            y: cursorY,
            size: 7.6,
            font: sansBold,
            color: toRgb(cardAccent),
            tracking: 1.25,
            align: 'left',
          });
          cursorY -= 17;
          for (const bl of bodyLines) {
            ensureSpace(19);
            page.drawLine({
              start: { x: MARGIN_X + 2, y: cursorY + 11 },
              end: { x: MARGIN_X + 2, y: cursorY - 5 },
              thickness: 2.5,
              color: toRgb(cardAccent),
            });
            page.drawText(bl, {
              x: MARGIN_X + 14,
              y: cursorY,
              size: 10.9,
              font: boxFont,
              color: toRgb(palette.ink),
            });
            cursorY -= 16.5;
          }
          cursorY -= 10;
        }
        continue;
      }

      // 3. LISTAS (numeración editorial 01, 02 en acento o viñeta rombo con sangría francesa)
      if (group.tipo === 'lista') {
        cursorY -= 2;
        for (const { row } of group.items) {
          const { marcador, cuerpo } = parseListaItem(row.texto);
          const indent = 26;
          const itemLines = wrapText(cuerpo, serif, BODY_SIZE, CONTENT_W - indent);
          if (itemLines.length === 0) continue;
          ensureSpace(LINE_H + 6);

          itemLines.forEach((il, iIdx) => {
            if (iIdx > 0) ensureSpace(LINE_H);
            if (iIdx === 0) {
              if (marcador) {
                page.drawText(safeWinAnsi(marcador), {
                  x: MARGIN_X + 2,
                  y: cursorY,
                  size: 11.2,
                  font: serifBold,
                  color: toRgb(palette.accent),
                });
              } else {
                page.drawSvgPath('M 0 -2.4 L 2.4 0 L 0 2.4 L -2.4 0 Z', {
                  x: MARGIN_X + 8,
                  y: cursorY + 3.5,
                  color: toRgb(palette.accent),
                });
              }
            }
            page.drawText(il, {
              x: MARGIN_X + indent,
              y: cursorY,
              size: BODY_SIZE,
              font: serif,
              color: toRgb(palette.ink),
            });
            cursorY -= LINE_H;
          });
          cursorY -= 4;
        }
        cursorY -= 6;
        continue;
      }

      // 4. PÁRRAFO EDITORIAL (con capitular hundida real de 2 líneas, CERO bugs)
      const paraText = safeWinAnsi(
        group.items.map((x) => x.row.texto).join(' ')
      )
        .replace(/\s+/g, ' ')
        .trim();
      if (!paraText) continue;

      if (!renderedDropcap && esAptoParaCapitular(paraText)) {
        renderedDropcap = true;
        const firstChar = paraText[0];
        const restText = paraText.slice(1);
        const dropSize = 33;
        const dropW = serifBold.widthOfTextAtSize(firstChar, dropSize) + 7;

        const lines = wrapWithFirstLinesIndent(
          restText,
          serif,
          BODY_SIZE,
          CONTENT_W - dropW,
          CONTENT_W,
          2
        );

        ensureSpace(LINE_H * 2 + 8);
        // Dibujar inicial hundida abarcando líneas 1 y 2
        page.drawText(firstChar, {
          x: MARGIN_X,
          y: cursorY - LINE_H + 1,
          size: dropSize,
          font: serifBold,
          color: toRgb(palette.accent),
        });

        lines.forEach((ln, lIdx) => {
          if (lIdx > 0) ensureSpace(LINE_H);
          const xPos = lIdx < 2 ? MARGIN_X + dropW : MARGIN_X;
          page.drawText(ln, {
            x: xPos,
            y: cursorY,
            size: BODY_SIZE,
            font: serif,
            color: toRgb(palette.ink),
          });
          cursorY -= LINE_H;
        });

        // Si el párrafo solo tuvo 1 línea, asegurar que no colisione con la base de la capitular
        if (lines.length === 1) cursorY -= LINE_H;
        cursorY -= PARA_GAP;
      } else {
        const wrapped = wrapText(paraText, serif, BODY_SIZE, CONTENT_W);
        for (const wl of wrapped) {
          ensureSpace(LINE_H);
          page.drawText(wl, {
            x: MARGIN_X,
            y: cursorY,
            size: BODY_SIZE,
            font: serif,
            color: toRgb(palette.ink),
          });
          cursorY -= LINE_H;
        }
        cursorY -= PARA_GAP;
      }
    }

    // Preview limpio para la tarjeta del Mapa de lectura
    const firstProse =
      ch.renglones.find(
        (r) =>
          (r.tipo === 'parrafo' || r.tipo === 'cita' || r.tipo === 'ejemplo') &&
          r.texto.trim().length > 20
      )?.texto ??
      subEntries[0]?.titulo ??
      '';

    chapterMetas.push({
      numero: cIdx + 1,
      titulo: ch.capituloTitulo,
      preview: firstProse.slice(0, 74),
      subCount: subEntries.length,
      startPage: startPageNum,
      endPage: currentPageNumber,
      targetPage: chapterFirstPage,
      subtitulos: subEntries.slice(0, 6),
    });
  }

  // =========================================================================
  // RELLENAR "GUÍA DE LECTURA Y MAPA DE LECTURA" (PÁGINA 2+)
  // =========================================================================
  let tocIdx = 0;
  let tocPage = tocPages[0];
  const initTocPage = (idx: number) => {
    const tp = tocPages[idx];
    paintCleanEditorialPage(tp, palette, {
      runningLeft: libro.titulo,
      runningRight: 'GUÍA DE LECTURA E ÍNDICE',
      footerLeft: `${libro.disciplinaNombre}  ·  ${libro.autor}`,
      pageNumber: 2 + idx,
      sans,
      serif,
    });
    return tp;
  };

  tocPage = initTocPage(0);
  let y = PAGE_H - MARGIN_TOP;

  // Cabecera generosa sin superposiciones
  drawTrackedText(
    tocPage,
    `${libro.disciplinaNombre.toUpperCase()}  ·  EDICIÓN EDITORIAL`,
    {
      x: MARGIN_X,
      y,
      size: 8.0,
      font: sansBold,
      color: toRgb(palette.accent),
      tracking: 1.5,
      align: 'left',
    }
  );
  y -= 28;

  tocPage.drawText('Cómo aprovechar esta edición', {
    x: MARGIN_X,
    y,
    size: 23,
    font: serifBold,
    color: toRgb(palette.ink),
  });
  y -= 22;

  const introBlurb = `Esta edición digital de «${libro.titulo}» fue estructurada en ${
    capitulos.length
  } ${
    capitulos.length === 1 ? 'sección principal' : 'secciones principales'
  } con navegación directa por capítulos, citas destacadas, ejemplos, prácticas y reflexiones clave.`;
  const introLines = wrapText(introBlurb, serif, 10.6, CONTENT_W);
  for (const il of introLines) {
    tocPage.drawText(il, {
      x: MARGIN_X,
      y,
      size: 10.6,
      font: serif,
      color: toRgb(palette.muted),
    });
    y -= 15.5;
  }
  y -= 10;

  // Grilla 2x2 de guía visual (cuando el índice entra holgado)
  if (showGuideGridOnToc) {
    const guideCards = [
      {
        num: '01',
        title: 'Recorrido claro',
        desc: 'Navega cada capítulo desde el Mapa de lectura con enlaces directos a su página exacta.',
      },
      {
        num: '02',
        title: 'Citas y fundamentos',
        desc: 'Los pasajes clave y referencias aparecen en tarjetas de pergamino con acento borgoña.',
      },
      {
        num: '03',
        title: 'Ejemplos y reflexiones',
        desc: 'Los casos reales se distinguen en tono salvia y las ideas centrales en citas destacadas.',
      },
      {
        num: '04',
        title: 'Prácticas y cierre',
        desc: 'Los desafíos diarios, notas y oraciones están separados para meditar y aplicar.',
      },
    ];
    const colGap = 12;
    const cardW = (CONTENT_W - colGap) / 2;
    const cardH = 74;

    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = MARGIN_X + col * (cardW + colGap);
      const cyBottom = y - (row + 1) * cardH - row * 10;

      drawRoundedRect(tocPage, cx, cyBottom, cardW, cardH, 7, {
        fill: toRgb(palette.cardBg),
        border: toRgb(palette.cardBorder),
        borderWidth: 0.65,
      });

      const gc = guideCards[i];
      tocPage.drawText(gc.num, {
        x: cx + 13,
        y: cyBottom + cardH - 18,
        size: 10.5,
        font: sansBold,
        color: toRgb(palette.accent),
      });
      tocPage.drawText(gc.title, {
        x: cx + 13,
        y: cyBottom + cardH - 33,
        size: 10.4,
        font: sansBold,
        color: toRgb(palette.ink),
      });
      const descLines = wrapText(gc.desc, serif, 9.3, cardW - 26).slice(0, 3);
      let dy = cyBottom + cardH - 46;
      for (const dl of descLines) {
        tocPage.drawText(dl, {
          x: cx + 13,
          y: dy,
          size: 9.3,
          font: serif,
          color: toRgb(palette.muted),
        });
        dy -= 11.8;
      }
    }
    y -= cardH * 2 + 28;
  }

  // Encabezado "Mapa de lectura"
  tocPage.drawText('Mapa de lectura', {
    x: MARGIN_X,
    y,
    size: 16,
    font: serifBold,
    color: toRgb(palette.ink),
  });
  tocPage.drawLine({
    start: { x: MARGIN_X + 122, y: y + 4 },
    end: { x: PAGE_W - MARGIN_X, y: y + 4 },
    thickness: 0.55,
    color: toRgb(palette.gold),
  });
  y -= 18;

  const nextTocPageIfNeeded = (needed: number) => {
    if (y - needed < MARGIN_BOTTOM + 24) {
      tocIdx++;
      if (tocIdx < tocPages.length) {
        tocPage = initTocPage(tocIdx);
      } else {
        // Salvaguarda por si hubiera desborde mínimo
        tocPage = doc.insertPage(1 + tocIdx, [PAGE_W, PAGE_H]);
        paintCleanEditorialPage(tocPage, palette, {
          runningLeft: libro.titulo,
          runningRight: 'GUÍA DE LECTURA E ÍNDICE',
          footerLeft: `${libro.disciplinaNombre}  ·  ${libro.autor}`,
          pageNumber: 2 + tocIdx,
          sans,
          serif,
        });
      }
      y = PAGE_H - MARGIN_TOP;
    }
  };

  for (const meta of chapterMetas) {
    const neededBlock =
      CARD_H +
      CARD_GAP +
      meta.subtitulos.length * SUB_H +
      (meta.subtitulos.length > 0 ? 4 : 0);
    nextTocPageIfNeeded(neededBlock);

    const cardBottom = y - CARD_H;
    // Tarjeta redondeada para cada capítulo (estilo Devocional_Dias)
    drawRoundedRect(tocPage, MARGIN_X, cardBottom, CONTENT_W, CARD_H, 8, {
      fill: toRgb(palette.pageBg),
      border: toRgb(palette.cardBorder),
      borderWidth: 0.75,
    });

    // Insignia circular numerada a la izquierda
    const circleX = MARGIN_X + 24;
    const circleY = cardBottom + CARD_H / 2;
    tocPage.drawCircle({
      x: circleX,
      y: circleY,
      size: 13,
      color: toRgb(palette.cardBg),
      borderColor: toRgb(palette.gold),
      borderWidth: 0.85,
    });
    const numTxt = String(meta.numero).padStart(2, '0');
    const numTxtW = serifBold.widthOfTextAtSize(numTxt, 10.5);
    tocPage.drawText(numTxt, {
      x: circleX - numTxtW / 2,
      y: circleY - 3.5,
      size: 10.5,
      font: serifBold,
      color: toRgb(palette.accent),
    });

    // Rango de páginas a la derecha ("pp. 3–5" o "p. 3")
    const rangeStr =
      meta.startPage === meta.endPage
        ? `p. ${meta.startPage}`
        : `pp. ${meta.startPage}-${meta.endPage}`;
    const rangeW = sansBold.widthOfTextAtSize(rangeStr, 8.8);
    const rangeX = MARGIN_X + CONTENT_W - 14 - rangeW;
    tocPage.drawText(rangeStr, {
      x: rangeX,
      y: cardBottom + CARD_H - 19,
      size: 8.8,
      font: sansBold,
      color: toRgb(palette.accent),
    });

    // Título del capítulo
    const titleX = MARGIN_X + 47;
    const maxTitleW = Math.max(80, rangeX - titleX - 24);
    const displayTitle = truncateToWidth(meta.titulo, serifBold, 11.4, maxTitleW);
    tocPage.drawText(displayTitle, {
      x: titleX,
      y: cardBottom + CARD_H - 19,
      size: 11.4,
      font: serifBold,
      color: toRgb(palette.ink),
    });

    // Línea punteada elegante entre título y rango de páginas
    const titleEndW = serifBold.widthOfTextAtSize(displayTitle, 11.4);
    const dotStart = titleX + titleEndW + 10;
    const dotEnd = rangeX - 10;
    if (dotEnd > dotStart + 18) {
      const unitW = serif.widthOfTextAtSize('. ', 8.5);
      const count = Math.floor((dotEnd - dotStart) / Math.max(unitW, 4));
      tocPage.drawText('. '.repeat(Math.max(1, count)), {
        x: dotStart,
        y: cardBottom + CARD_H - 19,
        size: 8.5,
        font: serif,
        color: toRgb(palette.hairline),
      });
    }

    // Subtítulo/preview debajo dentro de la misma tarjeta
    const previewClean =
      meta.subCount > 0
        ? `${meta.subCount} ${
            meta.subCount === 1 ? 'subsección' : 'subsecciones'
          }  ·  ${meta.preview}`
        : meta.preview;
    const maxPrevW = CONTENT_W - 68;
    const displayPrev = truncateToWidth(previewClean, sans, 8.1, maxPrevW);
    tocPage.drawText(displayPrev, {
      x: titleX,
      y: cardBottom + 10,
      size: 8.1,
      font: sans,
      color: toRgb(palette.muted),
    });

    addGoToLinkAnnotation(doc, tocPage, meta.targetPage, [
      MARGIN_X,
      cardBottom,
      MARGIN_X + CONTENT_W,
      cardBottom + CARD_H,
    ]);

    y = cardBottom - 4;

    // Sub-entradas limpias indentadas debajo de la tarjeta del capítulo
    if (meta.subtitulos.length > 0) {
      y -= 4;
      for (const sub of meta.subtitulos) {
        const subLabel = safeWinAnsi(sub.titulo).slice(0, 62);
        const pStr = String(sub.pageNumber);
        const pW = sans.widthOfTextAtSize(pStr, 8.2);
        const pX = MARGIN_X + CONTENT_W - 14 - pW;

        tocPage.drawSvgPath('M 0 -1.8 L 1.8 0 L 0 1.8 L -1.8 0 Z', {
          x: MARGIN_X + 52,
          y: y - 5,
          color: toRgb(palette.gold),
        });
        tocPage.drawText(subLabel, {
          x: MARGIN_X + 61,
          y: y - 8,
          size: 8.8,
          font: serif,
          color: toRgb(palette.muted),
        });
        tocPage.drawText(pStr, {
          x: pX,
          y: y - 8,
          size: 8.2,
          font: sans,
          color: toRgb(palette.subtle),
        });

        addGoToLinkAnnotation(doc, tocPage, sub.targetPage, [
          MARGIN_X + 46,
          y - 12,
          MARGIN_X + CONTENT_W,
          y + 2,
        ]);
        y -= SUB_H;
      }
      y -= 4;
    }

    y -= CARD_GAP - 4;
  }

  // Banner de cierre en la última página del índice (tono salvia estilo Devocional_Dias)
  if (y - 46 >= MARGIN_BOTTOM) {
    const bannerH = 42;
    const bannerBottom = y - bannerH - 4;
    drawRoundedRect(tocPage, MARGIN_X, bannerBottom, CONTENT_W, bannerH, 6, {
      fill: toRgb(palette.sageBg),
      border: toRgb(palette.sageBorder),
      borderWidth: 0.65,
    });
    tocPage.drawRectangle({
      x: MARGIN_X,
      y: bannerBottom + 2,
      width: 3,
      height: bannerH - 4,
      color: toRgb(palette.sageAccent),
    });
    drawTrackedText(
      tocPage,
      `EDICIÓN COMPLETA  ·  ${currentPageNumber} PÁGINAS  ·  ${SKIN_LABELS[activeSkin].toUpperCase()}`,
      {
        x: MARGIN_X + 14,
        y: bannerBottom + bannerH - 15,
        size: 7.4,
        font: sansBold,
        color: toRgb(palette.sageAccent),
        tracking: 1.2,
        align: 'left',
      }
    );
    tocPage.drawText(
      safeWinAnsi(
        'Haz clic sobre cualquier capítulo o subsección del Mapa de lectura para saltar directamente a su página.'
      ),
      {
        x: MARGIN_X + 14,
        y: bannerBottom + 10,
        size: 8.8,
        font: serif,
        color: toRgb(palette.muted),
      }
    );
  }

  const bytes = await doc.save();
  const filename = `${slugify(libro.titulo)}-${activeSkin}-biblioteca.pdf`;
  return { bytes, filename };
}
