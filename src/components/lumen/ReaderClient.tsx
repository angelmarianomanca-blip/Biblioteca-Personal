'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, Download, FileText, Pencil, Trash2 } from 'lucide-react';
import type { LibroContenidoDTO } from '@/services/libros.service';
import type { ProgresoDTO } from '@/services/progreso.service';
import type { NotaRenglonDTO } from '@/services/notas.service';
import type { PielLiteraria } from '@/db/schema';
import { SKIN_LABELS } from '@/lib/format';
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
  queryLine?: number;
  querySkin?: PielLiteraria;
  queryAutoPlay?: boolean;
}

const SPEEDS = [0.85, 1, 1.25, 1.5];

/**
 * RF-L1, RF-L3, RF-A1, RF-A2, RF-A3, RF-N1, RF-N2 (CR-01):
 * Lector Santuario a Pantalla Completa con 4 pieles literarias, Foco Óptico,
 * Audiolibro sincronizado con respaldo dual, Ambiente de Sala, atajos de teclado,
 * persistencia automática de progreso y panel/exportación de Notas por Renglón.
 */
export function ReaderClient({
  contenido,
  initialProgress,
  initialNotas,
  queryLine,
  querySkin,
  queryAutoPlay = false,
}: ReaderClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { ambienceOn, toggleRoomAmbience } = useRoomAmbience();

  const { libro, capitulos } = contenido;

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
    initialProgress?.tamanoFuente ?? 23
  );
  const [opticalFocus, setOpticalFocus] = useState(true);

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

  const notesByLocation = useMemo(() => {
    const map = new Map<string, NotaRenglonDTO>();
    for (const n of notas) {
      map.set(`${n.capituloIndex}:${n.renglonIndex}`, n);
    }
    return map;
  }, [notas]);

  const activeLineNote = notesByLocation.get(`${capituloIndex}:${renglonIndex}`);

  // Sincronizar editor del cajón de notas con la nota del renglón activo
  useEffect(() => {
    setNoteInput(activeLineNote?.contenido ?? '');
  }, [activeLineNote, capituloIndex, renglonIndex]);

  // Guardado debounced del progreso en servidor (RF-L3 / Regla 9)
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

  // Auto-play si viene desde ?play=1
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

  // Atajos de teclado (RF-L3): Espacio, ↑/↓/←/→, F, N, Esc
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'Escape') {
        if (notesSheetOpen) {
          setNotesSheetOpen(false);
        } else {
          stopSpeech();
          router.push('/biblioteca');
        }
      } else if (e.key === ' ') {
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
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setNotesSheetOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notesSheetOpen, router, startSpeech, stepLine, stopSpeech]);

  // Guardar nota / marcador CR-01
  async function handleSaveActiveNote(quickBookmarkOnly = false) {
    setSavingNote(true);
    try {
      const res = await fetch(`/api/libros/${libro.id}/notas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          capituloIndex,
          renglonIndex,
          contenido: quickBookmarkOnly ? activeLineNote?.contenido ?? '' : noteInput.trim(),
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

  return (
    <section
      className={`min-h-screen skin-${skin} transition-colors duration-500`}
      style={{
        backgroundColor: 'var(--paper-outer)',
        color: 'var(--paper-ink)',
      }}
    >
      {/* Barra superior de progreso en gradiente terracota-ámbar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-black/10 z-50">
        <div
          className="h-full bg-gradient-to-r from-[#D86928] to-[#E5A962] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Cabecera sticky adaptable a la piel activa */}
      <header
        className="sticky top-0 z-40 backdrop-blur-xl border-b px-4 sm:px-8 py-3"
        style={{
          backgroundColor:
            'color-mix(in srgb, var(--paper-outer) 88%, transparent)',
          borderColor: 'var(--paper-border)',
        }}
      >
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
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
            <div className="truncate">
              <p className="font-editorial text-lg font-semibold truncate">
                {libro.titulo}
              </p>
              <p
                className="text-[11px] truncate"
                style={{ color: 'var(--paper-muted)' }}
              >
                {libro.autor} · {libro.disciplinaNombre} · PDF {libro.tamanoMb} MB
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Selector de capítulos si hay múltiples */}
            {capitulos.length > 1 && (
              <select
                value={capituloIndex}
                onChange={(e) => {
                  const nextCap = Number(e.target.value);
                  stopSpeech();
                  setCapituloIndex(nextCap);
                  setRenglonIndex(0);
                  capRef.current = nextCap;
                  lineRef.current = 0;
                }}
                className="px-3 py-1.5 rounded-full border text-xs bg-transparent max-w-[180px] truncate cursor-pointer"
                style={{
                  borderColor: 'var(--paper-border)',
                  color: 'var(--paper-ink)',
                }}
              >
                {capitulos.map((ch) => (
                  <option
                    key={ch.capituloIndex}
                    value={ch.capituloIndex}
                    className="bg-[#16120E] text-[#F4EFE6]"
                  >
                    {ch.capituloTitulo}
                  </option>
                ))}
              </select>
            )}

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

            <button
              type="button"
              onClick={() => setOpticalFocus((f) => !f)}
              className={
                opticalFocus
                  ? 'px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#D86928] text-white cursor-pointer'
                  : 'px-3.5 py-1.5 rounded-full text-xs font-medium border cursor-pointer'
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
              {opticalFocus ? 'Foco Óptico: ON' : 'Foco Óptico: OFF'}
            </button>

            {/* Botón Descargar PDF con diseño editorial + índice según la piel activa */}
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

            {/* Botón Panel de Notas & Marcadores CR-01 */}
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

      {/* Hoja Editorial Centrada */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 pb-44">
        <article className="literary-sheet rounded-[2.2rem] px-6 sm:px-16 py-12 sm:py-16 shadow-2xl">
          <div
            className="text-center pb-9 mb-10 border-b"
            style={{ borderColor: 'var(--paper-border)' }}
          >
            <p
              className="text-[11px] uppercase tracking-[0.28em] font-semibold"
              style={{ color: 'var(--paper-accent)' }}
            >
              {currentChapter.capituloTitulo}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-semibold mt-3 leading-tight">
              {libro.titulo}
            </h1>
            <p
              className="font-editorial italic text-xl mt-2"
              style={{ color: 'var(--paper-muted)' }}
            >
              {libro.autor}
            </p>
            <p
              className="text-[11px] mt-4 opacity-70"
              style={{ color: 'var(--paper-muted)' }}
            >
              Atajos: Espacio (Play/Pausa) · Flechas ↑/↓ (Renglón) · F (Foco) · N
              (Notas) · Esc (Salir)
            </p>
          </div>

          <div
            className={`font-editorial leading-[1.86] space-y-2.5 ${
              opticalFocus ? 'optical-focus-active' : ''
            }`}
            style={{ fontSize: `${fontSize}px` }}
          >
            {currentChapter.renglones.map((r, idx) => {
              const isActive = idx === renglonIndex;
              const noteHere = notesByLocation.get(`${capituloIndex}:${idx}`);
              return (
                <div
                  key={`${capituloIndex}-${r.renglonIndex}`}
                  id={`fs-line-${idx}`}
                  onClick={() => {
                    if (!opticalFocus) setOpticalFocus(true);
                    startSpeech(capituloIndex, idx);
                  }}
                  className={`optical-line group ${
                    idx === 0 ? 'literary-dropcap' : ''
                  } ${isActive ? 'is-spoken' : ''}`}
                >
                  {/* Indicador discreto ámbar en el margen si tiene nota/marcador (CR-01) */}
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
                      className="mt-2 flex items-center justify-end gap-2 font-sans text-[11px]"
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
                        <span>{noteHere?.contenido ? 'Editar nota' : 'Anotar renglón'}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </article>
      </div>

      {/* Consola Flotante Inferior de Audiolibro */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-2xl">
        <div className="arko-pill rounded-full px-5 sm:px-7 py-3.5 text-[#F4EFE6] flex flex-wrap items-center justify-between gap-3">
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

          {/* Formulario para el renglón activo */}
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

          {/* Lista de notas guardadas */}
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
