'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bookmark,
  BookOpen,
  CheckSquare,
  Compass,
  Download,
  FileText,
  Headphones,
  ListTree,
  MessageSquareQuote,
  PanelLeftClose,
  Pencil,
  Quote,
  Sparkles,
  StickyNote,
  Trash2,
  Wand2,
} from 'lucide-react';
import type {
  IndiceItemDTO,
  LibroContenidoDTO,
  RenglonContenidoDTO,
} from '@/services/libros.service';
import type { ProgresoDTO } from '@/services/progreso.service';
import type { NotaRenglonDTO } from '@/services/notas.service';
import type { PielLiteraria, TipoBloque } from '@/db/schema';
import { SKIN_LABELS } from '@/lib/format';
import {
  agruparRenglones,
  BOXED_TIPOS,
  esAptoParaCapitular,
  esPullQuoteEditorial,
  parseListaItem,
  TIPO_LABELS,
} from '@/lib/estructura';
import { useRoomAmbience } from './RoomAmbienceProvider';
import { useToast } from '@/components/ui/toast';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface ReaderClientProps {
  contenido: LibroContenidoDTO;
  initialProgress: ProgresoDTO | null;
  initialNotas: NotaRenglonDTO[];
  isAdmin?: boolean;
  queryLine?: number;
  querySkin?: PielLiteraria;
  queryAutoPlay?: boolean;
}

const SPEEDS = [0.85, 1, 1.25, 1.5];

function BlockTypeIcon({ tipo }: { tipo: TipoBloque }) {
  const cls = 'w-3.5 h-3.5 shrink-0';
  switch (tipo) {
    case 'ejemplo':
      return <Compass className={cls} />;
    case 'practica':
      return <CheckSquare className={cls} />;
    case 'comentario':
      return <MessageSquareQuote className={cls} />;
    case 'cita':
      return <Quote className={cls} />;
    case 'nota':
      return <StickyNote className={cls} />;
    case 'definicion':
      return <BookOpen className={cls} />;
    case 'oracion':
      return <Sparkles className={cls} />;
    default:
      return null;
  }
}

/**
 * Lector Santuario a Pantalla Completa con:
 * - Plantilla Editorial diferenciada (títulos, subtítulos, ejemplos, prácticas,
 *   comentarios, citas, notas, definiciones, listas y oraciones)
 * - Índice lateral desplegable/plegable anclado a títulos y subtítulos
 * - 4 pieles literarias, Foco Óptico, Audiolibro con respaldo dual y Notas CR-01
 */
export function ReaderClient({
  contenido,
  initialProgress,
  initialNotas,
  isAdmin = false,
  queryLine,
  querySkin,
  queryAutoPlay = false,
}: ReaderClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { ambienceOn, toggleRoomAmbience } = useRoomAmbience();

  const { libro, capitulos, indice } = contenido;

  const initialCapIdx = useMemo(() => {
    const c = initialProgress?.capituloIndex ?? 0;
    return Math.max(0, Math.min(Math.max(0, capitulos.length - 1), c));
  }, [initialProgress, capitulos.length]);

  const [capituloIndex, setCapituloIndex] = useState(initialCapIdx);
  const currentChapter = capitulos[capituloIndex] ?? {
    capituloIndex: 0,
    capituloTitulo: 'CAPÍTULO I',
    renglones: [],
  };

  const initialLine = useMemo(() => {
    const raw =
      queryLine !== undefined
        ? queryLine
        : initialProgress?.renglonIndex ?? 0;
    const maxIdx = Math.max(0, currentChapter.renglones.length - 1);
    return Math.max(0, Math.min(maxIdx, raw));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [renglonIndex, setRenglonIndex] = useState(initialLine);
  const [skin, setSkin] = useState<PielLiteraria>(
    querySkin ?? initialProgress?.pielPreferida ?? libro.pielPredeterminada
  );
  const [fontSize, setFontSize] = useState<number>(
    initialProgress?.tamanoFuente ?? 22
  );
  // Modo Lectura (por defecto, sin consola flotante) vs. Modo Audiolibro (muestra consola de voz)
  const [readerMode, setReaderMode] = useState<'lectura' | 'audiolibro'>(
    queryAutoPlay ? 'audiolibro' : 'lectura'
  );
  const [opticalFocus, setOpticalFocus] = useState<boolean>(queryAutoPlay);
  const readerModeRef = useRef<'lectura' | 'audiolibro'>(
    queryAutoPlay ? 'audiolibro' : 'lectura'
  );

  // Índice lateral desplegable/plegable
  const [tocOpen, setTocOpen] = useState(false);
  const [relayoutLoading, setRelayoutLoading] = useState(false);

  // Audio state
  const [isPlaying, setIsPlaying] = useState(false);
  const [useTTS, setUseTTS] = useState(true);
  const [speedIdx, setSpeedIdx] = useState(1);

  const isPlayingRef = useRef(false);
  const useTTSRef = useRef(true);
  const speedIdxRef = useRef(1);
  const capRef = useRef(capituloIndex);
  const lineRef = useRef(renglonIndex);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Notas CR-01 state
  const [notas, setNotas] = useState<NotaRenglonDTO[]>(initialNotas);
  const [notesSheetOpen, setNotesSheetOpen] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  useEffect(() => {
    useTTSRef.current = useTTS;
  }, [useTTS]);
  useEffect(() => {
    speedIdxRef.current = speedIdx;
  }, [speedIdx]);
  useEffect(() => {
    capRef.current = capituloIndex;
  }, [capituloIndex]);
  useEffect(() => {
    lineRef.current = renglonIndex;
  }, [renglonIndex]);
  useEffect(() => {
    readerModeRef.current = readerMode;
  }, [readerMode]);

  const notesByLocation = useMemo(() => {
    const map = new Map<string, NotaRenglonDTO>();
    for (const n of notas) {
      map.set(`${n.capituloIndex}:${n.renglonIndex}`, n);
    }
    return map;
  }, [notas]);

  const activeLineNote = notesByLocation.get(`${capituloIndex}:${renglonIndex}`);

  const groupedBlocks = useMemo(
    () => agruparRenglones<RenglonContenidoDTO>(currentChapter.renglones),
    [currentChapter.renglones]
  );

  // Índice del primer párrafo del capítulo apto para letra capitular editorial
  const firstParagraphLineIdx = useMemo(() => {
    const found = currentChapter.renglones.findIndex(
      (r) => r.tipo === 'parrafo' && esAptoParaCapitular(r.texto)
    );
    return found;
  }, [currentChapter.renglones]);

  // Determinar qué entrada del índice está activa según capituloIndex y renglonIndex
  const activeIndiceKey = useMemo(() => {
    let best = `1:${capituloIndex}:0`;
    for (const item of indice) {
      if (item.capituloIndex !== capituloIndex) continue;
      if (item.nivel === 1) {
        best = `1:${item.capituloIndex}:0`;
      } else if (item.nivel === 2 && item.renglonIndex <= renglonIndex) {
        best = `2:${item.capituloIndex}:${item.renglonIndex}`;
      }
    }
    return best;
  }, [indice, capituloIndex, renglonIndex]);

  useEffect(() => {
    setNoteInput(activeLineNote?.contenido ?? '');
  }, [activeLineNote, capituloIndex, renglonIndex]);

  // Guardado debounced del progreso en servidor
  useEffect(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      void fetch(`/api/progreso/${libro.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          capituloIndex,
          renglonIndex,
          pielPreferida: skin,
          tamanoFuente: fontSize,
        }),
      }).catch(() => {});
    }, 450);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [libro.id, capituloIndex, renglonIndex, skin, fontSize]);

  const scrollLineIntoView = useCallback((idx: number) => {
    const el = document.getElementById(`fs-line-${idx}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  const stopSpeech = useCallback(() => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {}
  }, []);

  const speakAt = useCallback(
    (cIdx: number, lIdx: number) => {
      if (!isPlayingRef.current) return;
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
      try {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      } catch {}

      const ch = capitulos[cIdx];
      if (!ch || !ch.renglones[lIdx]) {
        stopSpeech();
        return;
      }

      scrollLineIntoView(lIdx);
      const text = ch.renglones[lIdx].texto;
      const rate = SPEEDS[speedIdxRef.current];
      const cadenceMs = Math.max(2400, (text.length * 60) / rate);

      const advance = () => {
        if (!isPlayingRef.current) return;
        if (lIdx < ch.renglones.length - 1) {
          const nextLine = lIdx + 1;
          lineRef.current = nextLine;
          setRenglonIndex(nextLine);
          speakAt(cIdx, nextLine);
        } else if (cIdx < capitulos.length - 1) {
          const nextCap = cIdx + 1;
          capRef.current = nextCap;
          lineRef.current = 0;
          setCapituloIndex(nextCap);
          setRenglonIndex(0);
          speakAt(nextCap, 0);
        } else {
          stopSpeech();
          showToast(
            'Obra o capítulo finalizado. Progreso guardado en tu santuario.',
            'accent'
          );
        }
      };

      if (
        useTTSRef.current &&
        typeof window !== 'undefined' &&
        'speechSynthesis' in window
      ) {
        try {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'es-ES';
          u.rate = rate;
          let advanced = false;
          const done = () => {
            if (advanced || !isPlayingRef.current) return;
            advanced = true;
            advance();
          };
          u.onend = done;
          u.onerror = () => {
            fallbackTimerRef.current = setTimeout(done, cadenceMs);
          };
          window.speechSynthesis.speak(u);
          fallbackTimerRef.current = setTimeout(done, cadenceMs + 1600);
          return;
        } catch {}
      }

      fallbackTimerRef.current = setTimeout(advance, cadenceMs);
    },
    [capitulos, scrollLineIntoView, stopSpeech, showToast]
  );

  const startSpeech = useCallback(
    (cIdx?: number, lIdx?: number) => {
      stopSpeech();
      const targetC = cIdx !== undefined ? cIdx : capRef.current;
      const targetL = lIdx !== undefined ? lIdx : lineRef.current;
      capRef.current = targetC;
      lineRef.current = targetL;
      setCapituloIndex(targetC);
      setRenglonIndex(targetL);
      isPlayingRef.current = true;
      setIsPlaying(true);
      speakAt(targetC, targetL);
    },
    [stopSpeech, speakAt]
  );

  const stepLine = useCallback(
    (delta: number) => {
      const ch = capitulos[capRef.current];
      if (!ch) return;
      const next = Math.max(
        0,
        Math.min(ch.renglones.length - 1, lineRef.current + delta)
      );
      lineRef.current = next;
      setRenglonIndex(next);
      scrollLineIntoView(next);
      if (isPlayingRef.current) {
        speakAt(capRef.current, next);
      }
    },
    [capitulos, scrollLineIntoView, speakAt]
  );

  // Saltar a un título o subtítulo desde el Índice lateral
  const jumpToIndiceItem = useCallback(
    (item: IndiceItemDTO) => {
      stopSpeech();
      capRef.current = item.capituloIndex;
      lineRef.current = item.renglonIndex;
      setCapituloIndex(item.capituloIndex);
      setRenglonIndex(item.renglonIndex);

      // En pantallas chicas cerramos el cajón automáticamente tras elegir
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setTocOpen(false);
      }

      setTimeout(() => {
        if (item.nivel === 1 && item.renglonIndex === 0) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          scrollLineIntoView(item.renglonIndex);
        }
      }, 90);
    },
    [stopSpeech, scrollLineIntoView]
  );

  // Re-maquetar con Plantilla Editorial (+ IA) desde el lector (solo Admin)
  async function handleRelayout() {
    setRelayoutLoading(true);
    try {
      const res = await fetch(`/api/libros/${libro.id}/remaquetar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usarIA: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error?.message || 'No se pudo re-maquetar la obra.', 'error');
        return;
      }
      showToast(
        json.iaAplicada
          ? `Plantilla editorial aplicada con IA (${json.iaProveedor}): ${json.capitulos} secciones.`
          : `Plantilla editorial aplicada: ${json.capitulos} secciones y bloques estructurados.`,
        'accent'
      );
      router.refresh();
    } catch {
      showToast('Error de conexión al re-maquetar.', 'error');
    } finally {
      setRelayoutLoading(false);
    }
  }

  useEffect(() => {
    if (queryAutoPlay) {
      const t = setTimeout(() => startSpeech(initialCapIdx, initialLine), 300);
      return () => clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => stopSpeech();
  }, [stopSpeech]);

  // Atajos de teclado: Espacio, ↑/↓/←/→, F (Foco), I (Índice), N (Notas), Esc
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'Escape') {
        if (notesSheetOpen) {
          setNotesSheetOpen(false);
        } else if (tocOpen) {
          setTocOpen(false);
        } else {
          stopSpeech();
          router.push('/biblioteca');
        }
      } else if (e.key === ' ' && readerModeRef.current === 'audiolibro') {
        e.preventDefault();
        if (isPlayingRef.current) stopSpeech();
        else startSpeech();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        stepLine(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLine(-1);
      } else if (e.key.toLowerCase() === 'f') {
        setOpticalFocus((f) => !f);
      } else if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setTocOpen((o) => !o);
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setNotesSheetOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notesSheetOpen, tocOpen, router, startSpeech, stepLine, stopSpeech]);

  async function handleSaveActiveNote(quickBookmarkOnly = false) {
    setSavingNote(true);
    try {
      const res = await fetch(`/api/libros/${libro.id}/notas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          capituloIndex,
          renglonIndex,
          contenido: quickBookmarkOnly
            ? activeLineNote?.contenido ?? ''
            : noteInput.trim(),
          esMarcador: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error?.message || 'No se pudo guardar la nota.', 'error');
        return;
      }
      const saved: NotaRenglonDTO = json.nota;
      setNotas((prev) => {
        const filtered = prev.filter((n) => n.id !== saved.id);
        return [...filtered, saved].sort((a, b) =>
          a.capituloIndex !== b.capituloIndex
            ? a.capituloIndex - b.capituloIndex
            : a.renglonIndex - b.renglonIndex
        );
      });
      showToast(
        saved.contenido
          ? `Nota guardada en renglón ${renglonIndex + 1}.`
          : `Marcador guardado en renglón ${renglonIndex + 1}.`,
        'accent'
      );
    } finally {
      setSavingNote(false);
    }
  }

  async function handleUpdateNote(notaId: number) {
    const res = await fetch(`/api/notas/${notaId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contenido: editingNoteText.trim() }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error?.message || 'No se pudo editar la nota.', 'error');
      return;
    }
    setNotas((prev) =>
      prev.map((n) =>
        n.id === notaId ? { ...n, contenido: json.nota.contenido } : n
      )
    );
    setEditingNoteId(null);
    showToast('Nota actualizada.', 'accent');
  }

  async function handleConfirmDeleteNote() {
    if (!deleteTargetId) return;
    const res = await fetch(`/api/notas/${deleteTargetId}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setNotas((prev) => prev.filter((n) => n.id !== deleteTargetId));
      showToast('Nota eliminada.');
    } else {
      showToast('No se pudo eliminar la nota.', 'error');
    }
    setDeleteTargetId(null);
  }

  const totalLinesInChapter = Math.max(1, currentChapter.renglones.length);
  const progressPct = Math.round(((renglonIndex + 1) / totalLinesInChapter) * 100);

  const switchReaderMode = useCallback(
    (nextMode: 'lectura' | 'audiolibro') => {
      readerModeRef.current = nextMode;
      setReaderMode(nextMode);
      if (nextMode === 'lectura') {
        stopSpeech();
        setOpticalFocus(false);
      } else {
        setOpticalFocus(true);
      }
    },
    [stopSpeech]
  );

  // Helper para renderizar un renglón interactivo (en Lectura selecciona; en Audiolibro narra)
  const renderInteractiveLine = (
    r: RenglonContenidoDTO,
    idx: number,
    extraClass = ''
  ) => {
    const isActive = idx === renglonIndex;
    const noteHere = notesByLocation.get(`${capituloIndex}:${idx}`);

    return (
      <div
        key={`${capituloIndex}-${r.renglonIndex}`}
        id={`fs-line-${idx}`}
        onClick={() => {
          lineRef.current = idx;
          setRenglonIndex(idx);
          if (readerModeRef.current === 'audiolibro') {
            if (!opticalFocus) setOpticalFocus(true);
            startSpeech(capituloIndex, idx);
          }
        }}
        className={`optical-line scroll-mt-28 group ${extraClass} ${
          isActive && (readerMode === 'audiolibro' || opticalFocus || noteHere)
            ? 'is-spoken'
            : ''
        }`}
      >
        {noteHere && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setRenglonIndex(idx);
              setNotesSheetOpen(true);
            }}
            title={
              noteHere.contenido
                ? `Nota: ${noteHere.contenido}`
                : 'Renglón marcado'
            }
            className="absolute -left-5 sm:-left-6 top-3 w-3 h-3 rounded-full bg-[#E5A962] ring-4 ring-[#E5A962]/20 cursor-pointer"
            aria-label="Ver nota de este renglón"
          />
        )}

        <p>{r.texto}</p>

        {isActive && (
          <div
            className="mt-2 flex items-center justify-end gap-2 font-sans text-[11px] not-italic"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => void handleSaveActiveNote(true)}
              className="px-2.5 py-1 rounded-full border transition cursor-pointer hover:opacity-80 flex items-center gap-1"
              style={{
                borderColor: 'var(--paper-border)',
                color: 'var(--paper-accent)',
              }}
            >
              <Bookmark className="w-3 h-3" />
              <span>{noteHere ? 'Marcado' : 'Marcar'}</span>
            </button>
            <button
              type="button"
              onClick={() => setNotesSheetOpen(true)}
              className="px-2.5 py-1 rounded-full bg-[#D86928]/15 text-[#D86928] font-medium hover:bg-[#D86928]/25 transition cursor-pointer flex items-center gap-1"
            >
              <FileText className="w-3 h-3" />
              <span>
                {noteHere?.contenido ? 'Editar nota' : 'Anotar renglón'}
              </span>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      className={`min-h-screen skin-${skin} transition-colors duration-500`}
      style={{
        backgroundColor: 'var(--paper-outer)',
        color: 'var(--paper-ink)',
      }}
    >
      {/* Barra superior de progreso */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-black/10 z-50">
        <div
          className="h-full bg-gradient-to-r from-[#D86928] to-[#E5A962] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Cabecera sticky ligera y adaptable a la piel activa */}
      <header
        className="sticky top-0 z-40 border-b px-3 sm:px-6 py-2.5 sm:py-3"
        style={{
          backgroundColor: 'var(--paper-outer)',
          borderColor: 'var(--paper-border)',
        }}
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                router.push('/biblioteca');
              }}
              className="px-3.5 py-1.5 rounded-full border text-xs font-medium hover:opacity-75 transition cursor-pointer shrink-0"
              style={{
                borderColor: 'var(--paper-border)',
                color: 'var(--paper-ink)',
              }}
            >
              ← Volver
            </button>

            {/* Botón Índice Lateral Desplegable / Plegable */}
            <button
              type="button"
              onClick={() => setTocOpen((o) => !o)}
              aria-expanded={tocOpen}
              title="Abrir o cerrar índice lateral (tecla I)"
              className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0 ${
                tocOpen ? 'bg-[#D86928] text-white border-[#D86928]' : 'hover:opacity-80'
              }`}
              style={
                !tocOpen
                  ? {
                      borderColor: 'var(--paper-border)',
                      color: 'var(--paper-ink)',
                    }
                  : undefined
              }
            >
              {tocOpen ? (
                <PanelLeftClose className="w-3.5 h-3.5" />
              ) : (
                <ListTree className="w-3.5 h-3.5 text-[#D86928]" />
              )}
              <span>Índice</span>
              <span
                className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded-full ${
                  tocOpen
                    ? 'bg-white/20 text-white'
                    : 'bg-[#D86928]/15 text-[#D86928]'
                }`}
              >
                {indice.length}
              </span>
            </button>

            <div className="truncate hidden sm:block">
              <p className="font-editorial text-lg font-semibold truncate">
                {libro.titulo}
              </p>
              <p
                className="text-[11px] truncate"
                style={{ color: 'var(--paper-muted)' }}
              >
                {libro.autor} · {libro.disciplinaNombre}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Selector Modo Lectura / Modo Audiolibro */}
            <div
              role="group"
              aria-label="Modo de lectura o audiolibro"
              className="flex items-center rounded-full border p-0.5 text-xs"
              style={{
                borderColor: 'var(--paper-border)',
                backgroundColor: 'var(--paper-sheet)',
              }}
            >
              <button
                type="button"
                onClick={() => switchReaderMode('lectura')}
                className={`px-2.5 sm:px-3 py-1 rounded-full font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  readerMode === 'lectura'
                    ? 'bg-[#D86928] text-white shadow-sm'
                    : 'hover:opacity-80'
                }`}
                style={
                  readerMode !== 'lectura'
                    ? { color: 'var(--paper-muted)' }
                    : undefined
                }
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Lectura</span>
              </button>
              <button
                type="button"
                onClick={() => switchReaderMode('audiolibro')}
                className={`px-2.5 sm:px-3 py-1 rounded-full font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  readerMode === 'audiolibro'
                    ? 'bg-[#D86928] text-white shadow-sm'
                    : 'hover:opacity-80'
                }`}
                style={
                  readerMode !== 'audiolibro'
                    ? { color: 'var(--paper-muted)' }
                    : undefined
                }
              >
                <Headphones className="w-3.5 h-3.5" />
                <span>Audiolibro</span>
              </button>
            </div>

            {/* 4 Pieles Literarias */}
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border"
              style={{ borderColor: 'var(--paper-border)' }}
            >
              {(
                [
                  { id: 'marfil', cls: 'bg-[#FAF6EE] border-stone-400' },
                  { id: 'sepia', cls: 'bg-[#F1E5CE] border-amber-700' },
                  { id: 'nocturna', cls: 'bg-[#191511] border-[#D86928]' },
                  { id: 'bosque', cls: 'bg-[#14201A] border-[#D6AE58]' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={SKIN_LABELS[s.id]}
                  onClick={() => setSkin(s.id)}
                  className={`w-5 h-5 rounded-full border transition cursor-pointer ${s.cls} ${
                    skin === s.id ? 'ring-2 ring-[#D86928] scale-110' : ''
                  }`}
                />
              ))}
            </div>

            {/* Escala tipográfica 17px–31px */}
            <div
              className="flex items-center rounded-full border overflow-hidden text-xs"
              style={{ borderColor: 'var(--paper-border)' }}
            >
              <button
                type="button"
                onClick={() => setFontSize((f) => Math.max(17, f - 2))}
                className="px-2.5 py-1 font-medium cursor-pointer"
              >
                A-
              </button>
              <span
                className="w-px h-3.5"
                style={{ backgroundColor: 'var(--paper-border)' }}
              />
              <button
                type="button"
                onClick={() => setFontSize((f) => Math.min(31, f + 2))}
                className="px-2.5 py-1 font-medium cursor-pointer"
              >
                A+
              </button>
            </div>

            {readerMode === 'audiolibro' && (
              <button
                type="button"
                onClick={() => setOpticalFocus((f) => !f)}
                className={
                  opticalFocus
                    ? 'px-3 py-1.5 rounded-full text-xs font-semibold bg-[#D86928] text-white cursor-pointer'
                    : 'px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer'
                }
                style={
                  !opticalFocus
                    ? {
                        borderColor: 'var(--paper-border)',
                        color: 'var(--paper-ink)',
                      }
                    : undefined
                }
              >
                {opticalFocus ? 'Foco: ON' : 'Foco: OFF'}
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                disabled={relayoutLoading}
                onClick={() => void handleRelayout()}
                title="Re-aplicar Plantilla Editorial (+ IA si está configurada)"
                className="px-3 py-1.5 rounded-full border text-xs font-medium flex items-center gap-1.5 hover:opacity-80 disabled:opacity-50 transition cursor-pointer"
                style={{
                  borderColor: 'var(--paper-border)',
                  color: 'var(--paper-ink)',
                }}
              >
                <Wand2 className="w-3.5 h-3.5 text-[#D86928]" />
                <span className="hidden md:inline">
                  {relayoutLoading ? 'Maquetando...' : 'Plantilla'}
                </span>
              </button>
            )}

            {/* Descargar PDF con diseño editorial e índice */}
            <a
              href={`/api/libros/${libro.id}/pdf?piel=${skin}`}
              download
              title={`Descargar PDF editorial (${SKIN_LABELS[skin]}) con índice`}
              className="px-3.5 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 hover:opacity-80 transition cursor-pointer"
              style={{
                borderColor: 'var(--paper-border)',
                color: 'var(--paper-accent)',
              }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF</span>
            </a>

            {/* Notas CR-01 */}
            <button
              type="button"
              onClick={() => setNotesSheetOpen(true)}
              className="px-3.5 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 hover:opacity-80 transition cursor-pointer"
              style={{
                borderColor: 'var(--paper-border)',
                color: 'var(--paper-ink)',
              }}
              title="Abrir panel de marcadores y notas (tecla N)"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#D86928]" />
              <span>Notas</span>
              <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded-full bg-[#D86928]/20 text-[#D86928]">
                {notas.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* =====================================================================
          ÍNDICE LATERAL DESPLEGABLE / PLEGABLE (ANCLA A TÍTULOS Y SUBTÍTULOS)
         ===================================================================== */}
      {tocOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setTocOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Índice lateral de títulos y subtítulos"
        className={`fixed top-[61px] bottom-0 left-0 z-50 lg:z-30 w-80 max-w-[85vw] border-r shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
          tocOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          backgroundColor: 'var(--paper-sheet)',
          borderColor: 'var(--paper-border)',
          color: 'var(--paper-ink)',
        }}
      >
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-2 shrink-0"
          style={{ borderColor: 'var(--paper-border)' }}
        >
          <div>
            <p
              className="text-[10px] uppercase tracking-[0.22em] font-semibold"
              style={{ color: 'var(--paper-accent)' }}
            >
              MAPA DE LECTURA
            </p>
            <h2 className="font-editorial text-2xl font-semibold leading-tight mt-0.5">
              Índice editorial
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setTocOpen(false)}
            className="w-8 h-8 rounded-full border flex items-center justify-center hover:opacity-75 transition cursor-pointer"
            style={{
              borderColor: 'var(--paper-border)',
              color: 'var(--paper-muted)',
            }}
            aria-label="Cerrar índice lateral"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3.5 py-4 pb-28 space-y-1.5">
          {indice.map((item, i) => {
            const key = `${item.nivel}:${item.capituloIndex}:${item.renglonIndex}`;
            const isCurrent = key === activeIndiceKey;
            const isTitle = item.nivel === 1;

            return (
              <button
                key={`${key}-${i}`}
                type="button"
                onClick={() => jumpToIndiceItem(item)}
                className={`w-full text-left transition cursor-pointer flex items-center gap-3 ${
                  isTitle
                    ? 'px-3 py-2.5 mt-1.5 rounded-2xl border'
                    : 'pl-10 pr-3 py-1.5 rounded-xl text-xs'
                }`}
                style={
                  isTitle
                    ? {
                        backgroundColor: isCurrent
                          ? 'var(--paper-card-bg)'
                          : 'transparent',
                        borderColor: isCurrent
                          ? 'var(--paper-gold)'
                          : 'var(--paper-border)',
                      }
                    : {
                        backgroundColor: isCurrent ? 'var(--spot-bg)' : 'transparent',
                      }
                }
              >
                {isTitle ? (
                  <>
                    <span
                      className="w-7 h-7 rounded-full border flex items-center justify-center font-editorial text-xs font-bold shrink-0"
                      style={{
                        backgroundColor: 'var(--paper-card-bg)',
                        borderColor: isCurrent
                          ? 'var(--paper-accent)'
                          : 'var(--paper-gold)',
                        color: 'var(--paper-accent)',
                      }}
                    >
                      {String(item.capituloIndex + 1).padStart(2, '0')}
                    </span>
                    <span className="font-editorial text-[15px] font-semibold leading-snug line-clamp-2">
                      {item.titulo}
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      className="text-[8px] shrink-0"
                      style={{
                        color: isCurrent
                          ? 'var(--paper-accent)'
                          : 'var(--paper-gold)',
                      }}
                    >
                      ◆
                    </span>
                    <span
                      className="leading-snug line-clamp-2"
                      style={{
                        color: isCurrent
                          ? 'var(--paper-ink)'
                          : 'var(--paper-muted)',
                        fontWeight: isCurrent ? 600 : 400,
                      }}
                    >
                      {item.titulo}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Pestaña flotante discreta en el borde izquierdo cuando el índice está cerrado (escritorio) */}
      {!tocOpen && (
        <button
          type="button"
          onClick={() => setTocOpen(true)}
          title="Desplegar índice lateral (tecla I)"
          className="hidden xl:flex fixed left-4 top-1/2 -translate-y-1/2 z-30 items-center gap-1.5 px-3 py-2.5 rounded-full border shadow-lg text-xs font-semibold hover:scale-105 transition cursor-pointer"
          style={{
            backgroundColor: 'var(--paper-sheet)',
            borderColor: 'var(--paper-border)',
            color: 'var(--paper-accent)',
          }}
        >
          <ListTree className="w-4 h-4" />
          <span>Índice</span>
        </button>
      )}

      {/* =====================================================================
          HOJA EDITORIAL CENTRADA (SE DESPLAZA SUAVEMENTE SI EL ÍNDICE ESTÁ ABIERTO EN LG)
         ===================================================================== */}
      <div
        className={`transition-[padding] duration-300 ${
          tocOpen ? 'lg:pl-80' : ''
        }`}
      >
        <div
          className={`max-w-3xl mx-auto px-3 sm:px-6 pt-6 sm:pt-10 ${
            readerMode === 'audiolibro' ? 'pb-40' : 'pb-16'
          }`}
        >
          <article className="literary-sheet rounded-[2rem] px-6 sm:px-14 py-10 sm:py-14 shadow-2xl">
            {/* Encabezado corrido minimalista del pliego */}
            <div
              className="flex items-center justify-between gap-4 pb-3 mb-8 border-b font-sans text-[10px] uppercase tracking-[0.2em]"
              style={{
                borderColor: 'var(--paper-border)',
                color: 'var(--paper-muted)',
              }}
            >
              <span className="truncate">{libro.titulo}</span>
              <span className="shrink-0">{libro.autor}</span>
            </div>

            {/* Apertura de capítulo estilo edición impresa contemporánea */}
            <div className="mb-10">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <p
                  className="font-sans text-[11px] uppercase tracking-[0.24em] font-semibold"
                  style={{ color: 'var(--paper-accent)' }}
                >
                  CAPÍTULO {String(capituloIndex + 1).padStart(2, '0')} ·{' '}
                  {libro.disciplinaNombre.toUpperCase()}
                </p>
                <span
                  className="px-3 py-1 rounded-full font-sans text-[10px] uppercase tracking-[0.18em] font-semibold border"
                  style={{
                    backgroundColor: 'var(--paper-pill-bg)',
                    borderColor: 'var(--paper-border)',
                    color: 'var(--paper-pill-text)',
                  }}
                >
                  {libro.disciplinaNombre}
                </span>
              </div>

              <div className="mt-3 flex items-start justify-between gap-6">
                <div className="min-w-0 flex-1">
                  <h1 className="font-editorial text-3xl sm:text-5xl font-semibold leading-[1.12] tracking-tight">
                    {currentChapter.capituloTitulo}
                  </h1>
                  <p
                    className="font-editorial italic text-lg sm:text-xl mt-2"
                    style={{ color: 'var(--paper-muted)' }}
                  >
                    {libro.titulo} · {libro.autor}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="hidden sm:block font-editorial text-6xl sm:text-7xl leading-none font-normal select-none shrink-0"
                  style={{ color: 'var(--paper-watermark)' }}
                >
                  {String(capituloIndex + 1).padStart(2, '0')}
                </span>
              </div>

              {/* Filete de ancho completo con rombo central */}
              <div className="mt-7 flex items-center gap-3">
                <span
                  className="flex-1 h-px"
                  style={{ backgroundColor: 'var(--paper-gold)', opacity: 0.55 }}
                />
                <span
                  className="text-xs select-none"
                  style={{ color: 'var(--paper-accent)' }}
                >
                  ◆
                </span>
                <span
                  className="flex-1 h-px"
                  style={{ backgroundColor: 'var(--paper-gold)', opacity: 0.55 }}
                />
              </div>

              <p
                className="font-sans text-[10px] mt-4 text-center opacity-65"
                style={{ color: 'var(--paper-muted)' }}
              >
                Atajos: Espacio (Play/Pausa) · ↑/↓ (Renglón) · I (Índice) · F
                (Foco) · N (Notas) · Esc (Salir)
              </p>
            </div>

            {/* Cuerpo estructurado por la Plantilla Editorial */}
            <div
              className={`font-editorial leading-[1.86] space-y-3 ${
                opticalFocus ? 'optical-focus-active' : ''
              }`}
              style={{ fontSize: `${fontSize}px` }}
            >
              {groupedBlocks.map((group, gIdx) => {
                // 1. Subtítulo anclable (barra horizontal + versalitas o barra vertical elegante)
                if (group.tipo === 'subtitulo') {
                  const item = group.items[0];
                  const isShortUpper =
                    item.row.texto.length <= 42 &&
                    item.row.texto === item.row.texto.toUpperCase();

                  if (isShortUpper) {
                    return (
                      <div key={`sub-${gIdx}`} className="pt-7 pb-1">
                        <div className="flex items-center gap-3">
                          <span
                            className="w-6 h-[2px] rounded-full shrink-0"
                            style={{ backgroundColor: 'var(--paper-accent)' }}
                          />
                          <div className="flex-1 min-w-0">
                            {renderInteractiveLine(
                              item.row,
                              item.idx,
                              'font-sans text-[12px] uppercase tracking-[0.22em] font-bold !py-1.5 !my-0'
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={`sub-${gIdx}`}
                      className="pt-7 pb-1 pl-4 border-l-[3px]"
                      style={{ borderColor: 'var(--paper-accent)' }}
                    >
                      {renderInteractiveLine(
                        item.row,
                        item.idx,
                        'font-semibold tracking-tight text-[1.18em] leading-snug !my-0 !py-1'
                      )}
                    </div>
                  );
                }

                // 2. Bloques editoriales diferenciados
                if (BOXED_TIPOS.has(group.tipo)) {
                  const combinedText = group.items
                    .map((x) => x.row.texto)
                    .join(' ')
                    .trim();

                  // 2a. Pull-Quote centrado entre filetes dorados
                  if (
                    esPullQuoteEditorial(group.tipo, combinedText, group.etiqueta)
                  ) {
                    return (
                      <blockquote
                        key={`pq-${gIdx}`}
                        className="editorial-pullquote"
                      >
                        <div className="text-[1.08em] leading-relaxed">
                          {group.items.map(({ row, idx }) =>
                            renderInteractiveLine(row, idx, 'text-center')
                          )}
                        </div>
                      </blockquote>
                    );
                  }

                  // 2b. Oración centrada con ornamento ── ◊ ──
                  if (group.tipo === 'oracion') {
                    const badge = group.etiqueta || 'ORACIÓN FINAL';
                    return (
                      <div
                        key={`ora-${gIdx}`}
                        className="editorial-callout editorial-callout-oracion"
                      >
                        <div className="flex items-center justify-center gap-2.5 mb-2 not-italic">
                          <span
                            className="w-10 h-px"
                            style={{ backgroundColor: 'var(--paper-gold)' }}
                          />
                          <span
                            className="text-xs"
                            style={{ color: 'var(--paper-accent)' }}
                          >
                            ◊
                          </span>
                          <span
                            className="w-10 h-px"
                            style={{ backgroundColor: 'var(--paper-gold)' }}
                          />
                        </div>
                        <p
                          className="font-sans text-[10px] uppercase tracking-[0.24em] font-bold mb-3 not-italic"
                          style={{ color: 'var(--paper-accent)' }}
                        >
                          {badge}
                        </p>
                        <div className="space-y-1">
                          {group.items.map(({ row, idx }) =>
                            renderInteractiveLine(row, idx, 'text-center')
                          )}
                        </div>
                      </div>
                    );
                  }

                  // 2c. Definición / Glosario (dos partes limpias con separador fino)
                  if (group.tipo === 'definicion') {
                    const term = group.etiqueta || 'Término';
                    return (
                      <div
                        key={`def-${gIdx}`}
                        className="my-4 pl-4 py-2 border-l-2 border-b"
                        style={{
                          borderLeftColor: 'var(--paper-gold)',
                          borderBottomColor: 'var(--paper-border)',
                        }}
                      >
                        <p
                          className="font-sans text-xs uppercase tracking-[0.16em] font-bold mb-1"
                          style={{ color: 'var(--paper-accent)' }}
                        >
                          {term}
                        </p>
                        <div className="space-y-1">
                          {group.items.map(({ row, idx }) =>
                            renderInteractiveLine(row, idx)
                          )}
                        </div>
                      </div>
                    );
                  }

                  // 2d. Tarjetas temáticas: Ejemplo (Salvia + barra superior), Práctica (Ámbar + barra izquierda), Cita (Pergamino + «), Nota / Comentario
                  const isEjemplo = group.tipo === 'ejemplo';
                  const isPractica = group.tipo === 'practica';
                  const isCita = group.tipo === 'cita';
                  const isNota = group.tipo === 'nota';

                  let badge =
                    group.etiqueta || TIPO_LABELS[group.tipo] || 'Destacado';
                  let cardHeading: string | null = null;
                  if (isEjemplo && group.etiqueta && group.etiqueta.includes('·')) {
                    const parts = group.etiqueta.split('·').map((s) => s.trim());
                    badge = 'En la vida real · Ejemplo aplicable';
                    if (parts[1] && !/ejemplo\s+aplicable/i.test(parts[1])) {
                      cardHeading = parts[1];
                    }
                  }

                  const variantClass = isEjemplo
                    ? 'editorial-callout-ejemplo'
                    : isPractica
                    ? 'editorial-callout-practica'
                    : isCita
                    ? 'editorial-callout-cita'
                    : isNota
                    ? 'editorial-callout-nota'
                    : '';

                  const badgeColor = isEjemplo
                    ? 'var(--paper-sage-accent)'
                    : isPractica
                    ? 'var(--paper-amber-accent)'
                    : isNota
                    ? 'var(--paper-gold)'
                    : 'var(--paper-accent)';

                  return (
                    <div
                      key={`box-${gIdx}`}
                      className={`editorial-callout editorial-cv ${variantClass}`}
                    >
                      {isCita && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none select-none absolute top-3 right-5 font-editorial text-5xl leading-none font-bold"
                          style={{ color: 'var(--paper-watermark)' }}
                        >
                          «
                        </span>
                      )}
                      <div
                        className="font-sans text-[10px] uppercase tracking-[0.22em] font-bold flex items-center gap-2 mb-2.5 not-italic"
                        style={{ color: badgeColor }}
                      >
                        <BlockTypeIcon tipo={group.tipo} />
                        <span>{badge}</span>
                      </div>
                      {cardHeading && (
                        <h3 className="font-editorial text-[1.22em] font-semibold leading-snug mb-2">
                          {cardHeading}
                        </h3>
                      )}
                      <div className="space-y-1">
                        {group.items.map(({ row, idx }) =>
                          renderInteractiveLine(
                            row,
                            idx,
                            isCita && combinedText.length < 280 ? 'italic' : ''
                          )
                        )}
                      </div>
                    </div>
                  );
                }

                // 3. Listas editoriales con numeración 01, 02 en acento o rombo
                if (group.tipo === 'lista') {
                  return (
                    <div
                      key={`list-${gIdx}`}
                      className="my-5 pl-1 sm:pl-3 space-y-2"
                    >
                      {group.items.map(({ row, idx }) => {
                        const { marcador, cuerpo } = parseListaItem(row.texto);
                        return (
                          <div
                            key={`li-${idx}`}
                            className="flex items-baseline gap-3"
                          >
                            {marcador ? (
                              <span
                                className="font-editorial text-[0.95em] font-bold shrink-0 select-none min-w-[1.6rem]"
                                style={{ color: 'var(--paper-accent)' }}
                              >
                                {marcador}
                              </span>
                            ) : (
                              <span
                                className="text-[10px] shrink-0 select-none mt-1"
                                style={{ color: 'var(--paper-accent)' }}
                              >
                                ◆
                              </span>
                            )}
                            <div className="flex-1 min-w-0">
                              {renderInteractiveLine(
                                { ...row, texto: cuerpo },
                                idx
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                }

                // 4. Párrafo editorial clásico (capitular hundida real solo si es apto)
                return (
                  <div key={`par-${gIdx}`} className="editorial-cv space-y-1.5 my-2.5">
                    {group.items.map(({ row, idx }) =>
                      renderInteractiveLine(
                        row,
                        idx,
                        idx === firstParagraphLineIdx ? 'literary-dropcap' : ''
                      )
                    )}
                  </div>
                );
              })}
            </div>

            {/* Navegación rápida entre capítulos al pie de la hoja */}
            {capitulos.length > 1 && (
              <div
                className="mt-14 pt-7 border-t flex items-center justify-between gap-4 font-sans text-xs"
                style={{ borderColor: 'var(--paper-border)' }}
              >
                <button
                  type="button"
                  disabled={capituloIndex <= 0}
                  onClick={() =>
                    jumpToIndiceItem({
                      nivel: 1,
                      titulo: capitulos[capituloIndex - 1]?.capituloTitulo ?? '',
                      capituloIndex: capituloIndex - 1,
                      renglonIndex: 0,
                    })
                  }
                  className="px-4 py-2 rounded-full border disabled:opacity-35 hover:opacity-80 transition cursor-pointer"
                  style={{ borderColor: 'var(--paper-border)' }}
                >
                  ← Capítulo anterior
                </button>
                <span
                  className="font-mono-num text-[11px]"
                  style={{ color: 'var(--paper-muted)' }}
                >
                  {capituloIndex + 1} / {capitulos.length}
                </span>
                <button
                  type="button"
                  disabled={capituloIndex >= capitulos.length - 1}
                  onClick={() =>
                    jumpToIndiceItem({
                      nivel: 1,
                      titulo: capitulos[capituloIndex + 1]?.capituloTitulo ?? '',
                      capituloIndex: capituloIndex + 1,
                      renglonIndex: 0,
                    })
                  }
                  className="px-4 py-2 rounded-full border disabled:opacity-35 hover:opacity-80 transition cursor-pointer"
                  style={{
                    borderColor: 'var(--paper-border)',
                    color: 'var(--paper-accent)',
                  }}
                >
                  Siguiente capítulo →
                </button>
              </div>
            )}
          </article>
        </div>
      </div>

      {/* Consola Flotante Inferior de Audiolibro (visible SOLO en Modo Audiolibro) */}
      {readerMode === 'audiolibro' && (
        <div className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-2xl">
          <div className="arko-pill rounded-full px-4 sm:px-7 py-3 sm:py-3.5 text-[#F4EFE6] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex items-end gap-1 h-4 ${
                  isPlaying ? '' : 'is-paused'
                }`}
              >
                <span className="acoustic-bar" />
                <span className="acoustic-bar" />
                <span className="acoustic-bar" />
                <span className="acoustic-bar" />
              </div>
              <div className="leading-tight">
                <p className="text-xs font-semibold">Audiolibro Óptico</p>
                <p className="font-mono-num text-[10px] text-[#E5A962]">
                  Renglón {String(renglonIndex + 1).padStart(2, '0')} de{' '}
                  {String(totalLinesInChapter).padStart(2, '0')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepLine(-1)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                title="Renglón anterior"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isPlaying) stopSpeech();
                  else startSpeech();
                }}
                className="px-5 py-2 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition shadow-lg shadow-[#D86928]/30 cursor-pointer"
              >
                {isPlaying ? '⏸ Pausar' : '▶ Escuchar'}
              </button>
              <button
                type="button"
                onClick={() => stepLine(1)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                title="Siguiente renglón"
              >
                ›
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = (speedIdx + 1) % SPEEDS.length;
                  setSpeedIdx(next);
                  speedIdxRef.current = next;
                  if (isPlaying) startSpeech(capituloIndex, renglonIndex);
                }}
                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-mono-num text-[#E5A962] cursor-pointer"
              >
                {SPEEDS[speedIdx]}x
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !useTTS;
                  setUseTTS(next);
                  useTTSRef.current = next;
                  showToast(
                    next
                      ? 'Narración por voz sintetizada activa.'
                      : 'Modo lectura guiada en silencio activo.'
                  );
                  if (isPlaying) startSpeech(capituloIndex, renglonIndex);
                }}
                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs text-[#B6ABA0] cursor-pointer"
              >
                {useTTS ? 'Voz: ON' : 'Silencio'}
              </button>
              <button
                type="button"
                onClick={toggleRoomAmbience}
                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs text-[#B6ABA0] flex items-center gap-1.5 cursor-pointer"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full transition ${
                    ambienceOn ? 'bg-[#E5A962] animate-pulse' : 'bg-white/35'
                  }`}
                />
                <span>{ambienceOn ? 'Sala: ON' : 'Sala'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PANEL LATERAL DE MARCADORES Y NOTAS POR RENGLÓN (CR-01) */}
      <Sheet open={notesSheetOpen} onOpenChange={setNotesSheetOpen}>
        <SheetContent className="p-0">
          <div className="p-6 border-b border-white/10 pr-14">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
              CUADERNO PRIVADO · CR-01
            </p>
            <SheetTitle>Marcadores y Notas</SheetTitle>
            <SheetDescription className="mt-1">
              Tus anotaciones por renglón son privadas y exportables en Markdown.
            </SheetDescription>
          </div>

          <div className="p-5 border-b border-white/10 bg-[#1B1611]/70 space-y-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono-num text-[#E5A962]">
                Renglón activo: {String(renglonIndex + 1).padStart(2, '0')} ·{' '}
                {currentChapter.capituloTitulo.slice(0, 28)}
              </span>
            </div>
            <p className="font-editorial italic text-sm text-[#B6ABA0] line-clamp-2 border-l-2 border-[#D86928]/60 pl-3">
              «{currentChapter.renglones[renglonIndex]?.texto ?? ''}»
            </p>
            <textarea
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              rows={3}
              placeholder="Escribí una reflexión sobre este renglón (opcional para marcador simple)..."
              className="w-full rounded-xl bg-[#100D0A] border border-white/10 px-3.5 py-2.5 text-xs text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928] resize-none"
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={savingNote}
                onClick={() => void handleSaveActiveNote(false)}
                className="px-4 py-2 rounded-full bg-[#D86928] hover:bg-[#E57838] disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
              >
                {savingNote
                  ? 'Guardando...'
                  : activeLineNote
                  ? 'Actualizar nota'
                  : 'Guardar nota / marcador'}
              </button>

              <a
                href={`/api/libros/${libro.id}/notas/exportar`}
                download
                className="px-3.5 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-xs text-[#E5A962] font-medium transition flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar (.md)</span>
              </a>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {notas.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#857B70]">
                Todavía no guardaste marcadores ni notas en esta obra.
              </div>
            ) : (
              notas.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl bg-[#1A1510] border border-white/[0.08] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeech();
                        setCapituloIndex(n.capituloIndex);
                        setRenglonIndex(n.renglonIndex);
                        capRef.current = n.capituloIndex;
                        lineRef.current = n.renglonIndex;
                        setNotesSheetOpen(false);
                        setTimeout(() => scrollLineIntoView(n.renglonIndex), 120);
                      }}
                      className="text-[11px] font-mono-num text-[#E5A962] hover:underline cursor-pointer text-left"
                    >
                      Renglón {String(n.renglonIndex + 1).padStart(2, '0')} · Ir al
                      pasaje ↗
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(n.id);
                          setEditingNoteText(n.contenido);
                        }}
                        className="p-1.5 rounded-full hover:bg-white/10 text-[#B6ABA0] cursor-pointer"
                        title="Editar nota"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTargetId(n.id)}
                        className="p-1.5 rounded-full hover:bg-red-500/20 text-[#857B70] hover:text-red-300 cursor-pointer"
                        title="Eliminar nota"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {n.textoRenglon && (
                    <p className="font-editorial italic text-sm text-[#B6ABA0] border-l-2 border-[#E5A962]/40 pl-2.5 line-clamp-2">
                      «{n.textoRenglon}»
                    </p>
                  )}

                  {editingNoteId === n.id ? (
                    <div className="space-y-2 pt-1">
                      <textarea
                        value={editingNoteText}
                        onChange={(e) => setEditingNoteText(e.target.value)}
                        rows={2}
                        className="w-full rounded-xl bg-[#100D0A] border border-white/15 px-3 py-2 text-xs text-[#F4EFE6] focus:outline-none focus:border-[#D86928]"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="text-[11px] text-[#857B70] cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleUpdateNote(n.id)}
                          className="px-3 py-1 rounded-full bg-[#D86928] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Guardar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#F4EFE6] leading-relaxed">
                      {n.contenido || (
                        <span className="text-[#857B70] italic">
                          Marcador silencioso sin comentario
                        </span>
                      )}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Confirmación AlertDialog para eliminar nota */}
      <AlertDialog
        open={deleteTargetId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta anotación?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción quitará permanentemente el marcador y su texto asociado
              de tu cuaderno personal.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleConfirmDeleteNote()}>
              Eliminar nota
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
