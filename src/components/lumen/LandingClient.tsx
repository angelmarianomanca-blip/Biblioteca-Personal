'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { AuthUser } from '@/lib/auth';
import type { LibroContenidoDTO, LibroDTO } from '@/services/libros.service';
import type { DisciplinaDTO } from '@/services/disciplinas.service';
import type { PielLiteraria } from '@/db/schema';
import { getScenePath, SKIN_LABELS } from '@/lib/format';
import { SpatialWebGLStage } from './SpatialWebGLStage';
import { TactileBookCard } from './TactileBookCard';
import { UploadPdfModal } from './UploadPdfModal';
import { NewCategoryModal } from './NewCategoryModal';
import { useRoomAmbience } from './RoomAmbienceProvider';
import { InstallAppButton } from './PwaInstallProvider';
import { useToast } from '@/components/ui/toast';

interface LandingClientProps {
  initialUser: AuthUser | null;
  initialBooks: LibroDTO[];
  initialDisciplinas: DisciplinaDTO[];
  initialStageBook: LibroContenidoDTO | null;
}

const RAIL_STOPS = [
  'El umbral de piedra',
  'La galería de volúmenes',
  'La mesa redonda',
  'El atril acústico',
  'El santuario privado',
];

const FAQ_ITEMS = [
  {
    q: '¿Cómo procesa Biblioteca archivos PDF pesados de más de 200 o 500 MB sin bloquear el navegador?',
    a: 'El módulo de ingesta divide el documento en 20 fragmentos paralelos (chunks) con reintento automático por bloque, valida cada pieza progresivamente y extrae la jerarquía semántica de capítulos y oraciones en el servidor para que el lector abra en menos de un segundo sin cargar todo el binario en memoria.',
  },
  {
    q: '¿Cómo funciona el Foco Óptico iluminado renglón por renglón junto al Audiolibro?',
    a: 'Cada párrafo se tokeniza en oraciones editoriales independientes. Al pulsar Play o tocar cualquier renglón, Biblioteca aplica un halo ámbar sobre la línea activa y desenfoca sutilmente las líneas vecinas (2.2px), sincronizando Web Speech API con un temporizador inteligente de cadencia.',
  },
  {
    q: '¿Qué diferencia existe entre el rol Administrador y el rol Lector?',
    a: 'Los Administradores disponen de ingesta de PDFs pesados con maquetación en vivo, creación y activación de disciplinas, panel de métricas de almacenamiento y gestión de usuarios. Los Lectores disfrutan de una experiencia pura de lectura, audiolibro, notas exportables en Markdown y seguimiento exacto de progreso.',
  },
  {
    q: '¿Puedo cambiar entre las 4 pieles literarias incluso después de haber subido un libro?',
    a: 'Sí. Aunque el Administrador asigna una plantilla editorial predeterminada (Marfil Clásico, Sepia Pergamino, Tinta Nocturna o Bosque Botánico) al publicar el PDF, cada lector puede alternar la piel y el cuerpo tipográfico en tiempo real según la luz de su entorno.',
  },
];

const MANIFESTO_WORDS =
  'Un libro digital no debería abrirse como un trámite frío, sino habitarse bajo una lámpara cálida, con buen papel, silencio, y una voz que acompañe cada idea como una obra de arte.'.split(
    /\s+/
  );
const WARM_WORDS = new Set([
  'lámpara',
  'papel,',
  'silencio,',
  'voz',
  'habitarse',
  'arte.',
]);

const SPEEDS = [0.85, 1, 1.25, 1.5];

export function LandingClient({
  initialUser,
  initialBooks,
  initialDisciplinas,
  initialStageBook,
}: LandingClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { ambienceOn, toggleRoomAmbience } = useRoomAmbience();

  const [books, setBooks] = useState<LibroDTO[]>(initialBooks);
  const [disciplinas, setDisciplinas] = useState<DisciplinaDTO[]>(initialDisciplinas);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modales (Admin)
  const [uploadOpen, setUploadOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);

  // Recorrido 2.5D & Scroll-spy
  const recorridoRef = useRef<HTMLElement | null>(null);
  const filosofiaRef = useRef<HTMLElement | null>(null);
  const stopRefs = useRef<Array<HTMLDivElement | null>>([]);
  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const autoTourActiveRef = useRef(false);
  const autoTourRAFRef = useRef<number | null>(null);

  const [activeStop, setActiveStop] = useState(0);
  const [activeSpy, setActiveSpy] = useState('recorrido');
  const [autoTourActive, setAutoTourActive] = useState(false);
  const [moodSkin, setMoodSkin] = useState<PielLiteraria>('marfil');
  const [moodVeilColor, setMoodVeilColor] = useState('rgba(16, 13, 10, 0)');
  const [litWordCount, setLitWordCount] = useState(-1);

  // Catálogo Dual
  const [catalogViewMode, setCatalogViewMode] = useState<'carta' | 'cubiertas'>('carta');
  const [activeCategory, setActiveCategory] = useState('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'reads' | 'title' | 'pages'>('recent');

  // Atril Interactivo en Vivo
  const [stageContent, setStageContent] = useState<LibroContenidoDTO | null>(
    initialStageBook
  );
  const [stageLineIdx, setStageLineIdx] = useState(0);
  const [stageSkin, setStageSkin] = useState<PielLiteraria>(
    initialStageBook?.libro.pielPredeterminada ?? 'marfil'
  );
  const [stageFocus, setStageFocus] = useState(true);
  const [stageFontSize, setStageFontSize] = useState(22);
  const [stageLoading, setStageLoading] = useState(false);

  // Motor de voz + cadencia en Atril
  const [isPlaying, setIsPlaying] = useState(false);
  const [useTTS, setUseTTS] = useState(true);
  const [speedIdx, setSpeedIdx] = useState(1);
  const isPlayingRef = useRef(false);
  const useTTSRef = useRef(true);
  const speedIdxRef = useRef(1);
  const stageLineIdxRef = useRef(0);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // FAQ
  const [openFaqs, setOpenFaqs] = useState<Record<number, boolean>>({ 0: true });

  const isAdmin = initialUser?.rol === 'admin';

  const stageLines = useMemo(() => {
    if (!stageContent || stageContent.capitulos.length === 0) return [];
    return stageContent.capitulos[0].renglones.map((r) => r.texto);
  }, [stageContent]);

  const stageChapterTitle =
    stageContent?.capitulos[0]?.capituloTitulo ?? 'CAPÍTULO I · EDICIÓN DIGITAL';

  useEffect(() => {
    useTTSRef.current = useTTS;
  }, [useTTS]);

  useEffect(() => {
    speedIdxRef.current = speedIdx;
  }, [speedIdx]);

  useEffect(() => {
    stageLineIdxRef.current = stageLineIdx;
  }, [stageLineIdx]);

  // Smooth scroll helper
  const smoothWindowScrollTo = useCallback((targetY: number, duration = 680) => {
    const startY = window.scrollY;
    const diff = targetY - startY;
    const start = performance.now();
    function step(now: number) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3.4);
      window.scrollTo(0, startY + diff * eased);
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }, []);

  const stopAutoTour = useCallback(
    (notify = false) => {
      autoTourActiveRef.current = false;
      setAutoTourActive(false);
      if (autoTourRAFRef.current) {
        cancelAnimationFrame(autoTourRAFRef.current);
        autoTourRAFRef.current = null;
      }
      if (notify) showToast('Modo Película en pausa.');
    },
    [showToast]
  );

  const toggleAutoTour = useCallback(() => {
    if (autoTourActiveRef.current) {
      stopAutoTour(true);
      return;
    }
    const recorrido = recorridoRef.current;
    if (!recorrido) return;

    autoTourActiveRef.current = true;
    setAutoTourActive(true);

    const maxScroll =
      recorrido.offsetTop + (recorrido.offsetHeight - window.innerHeight);
    if (window.scrollY >= maxScroll - 40) {
      window.scrollTo(0, 0);
    }

    let lastTs = performance.now();
    const walk = (now: number) => {
      if (!autoTourActiveRef.current) return;
      const dt = Math.min(48, now - lastTs);
      lastTs = now;
      const nextY = window.scrollY + dt * 0.145;
      if (nextY >= maxScroll) {
        window.scrollTo(0, maxScroll);
        stopAutoTour(false);
        showToast(
          'Recorrido arquitectónico completado. Deslizá para explorar el Acervo.',
          'accent'
        );
        return;
      }
      window.scrollTo(0, nextY);
      autoTourRAFRef.current = requestAnimationFrame(walk);
    };
    autoTourRAFRef.current = requestAnimationFrame(walk);
    showToast(
      'Modo Película activo: recorriendo las 5 salas (tocá la rueda para pausar).',
      'accent'
    );
  }, [stopAutoTour, showToast]);

  const jumpToSpatialStop = useCallback(
    (idx: number) => {
      stopAutoTour(false);
      const recorrido = recorridoRef.current;
      if (!recorrido) return;
      const scrollable = Math.max(1, recorrido.offsetHeight - window.innerHeight);
      const ratios = [0.0, 0.27, 0.52, 0.77, 0.98];
      const targetY = recorrido.offsetTop + scrollable * (ratios[idx] ?? 0);
      smoothWindowScrollTo(targetY, 680);
    },
    [stopAutoTour, smoothWindowScrollTo]
  );

  const scrollToSection = useCallback(
    (id: string) => {
      stopAutoTour(false);
      const el = document.getElementById(id);
      if (el) smoothWindowScrollTo(el.offsetTop - 24, 680);
    },
    [stopAutoTour, smoothWindowScrollTo]
  );

  // Scroll + RAF loop for stops, rail, manifesto & scroll-spy
  useEffect(() => {
    let rafId = 0;

    const computeScrollTargets = () => {
      const recorrido = recorridoRef.current;
      if (recorrido) {
        const rect = recorrido.getBoundingClientRect();
        const scrollable = Math.max(1, recorrido.offsetHeight - window.innerHeight);
        targetProgressRef.current = Math.min(1, Math.max(0, -rect.top / scrollable));
      }

      const fil = filosofiaRef.current;
      if (fil) {
        const r = fil.getBoundingClientRect();
        const vh = window.innerHeight;
        const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.62)));
        setLitWordCount(Math.floor(p * MANIFESTO_WORDS.length));
      }

      const sections = [
        'recorrido',
        'acervo',
        'atril-vivo',
        'experiencias',
        'preguntas',
      ];
      let currentSec = 'recorrido';
      sections.forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.42) {
          currentSec = id;
        }
      });
      setActiveSpy(currentSec);
    };

    const stopAutoOnUser = () => {
      if (autoTourActiveRef.current) stopAutoTour(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '].includes(e.key)) {
        stopAutoOnUser();
      }
    };

    window.addEventListener('scroll', computeScrollTargets, { passive: true });
    window.addEventListener('resize', computeScrollTargets, { passive: true });
    window.addEventListener('wheel', stopAutoOnUser, { passive: true });
    window.addEventListener('touchstart', stopAutoOnUser, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    const stopCenters = [0.04, 0.27, 0.52, 0.77, 0.96];
    let lastActiveStop = 0;

    const frame = () => {
      rafId = requestAnimationFrame(frame);
      smoothProgressRef.current +=
        (targetProgressRef.current - smoothProgressRef.current) * 0.095;
      const sp = smoothProgressRef.current;

      let bestStop = 0;
      let bestDist = 999;
      stopCenters.forEach((c, i) => {
        const d = Math.abs(sp - c);
        if (d < bestDist) {
          bestDist = d;
          bestStop = i;
        }
      });
      if (bestStop !== lastActiveStop) {
        lastActiveStop = bestStop;
        setActiveStop(bestStop);
      }

      stopRefs.current.forEach((el, idx) => {
        if (!el) return;
        const segCenter = stopCenters[idx];
        let op = 0;
        let ty = 0;

        if (idx === 0 && sp < 0.11) {
          op = 1;
          ty = sp * -35;
        } else if (idx === 4 && sp > 0.89) {
          op = 1;
          ty = 0;
        } else {
          const dist = Math.abs(sp - segCenter);
          op = Math.max(0, 1 - Math.max(0, dist - 0.055) / 0.06);
          ty = (sp - segCenter) * -105;
        }

        el.style.opacity = op.toFixed(3);
        el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
        el.classList.toggle('is-current', op > 0.55);
      });
    };

    computeScrollTargets();
    frame();

    return () => {
      cancelAnimationFrame(rafId);
      if (autoTourRAFRef.current) cancelAnimationFrame(autoTourRAFRef.current);
      window.removeEventListener('scroll', computeScrollTargets);
      window.removeEventListener('resize', computeScrollTargets);
      window.removeEventListener('wheel', stopAutoOnUser);
      window.removeEventListener('touchstart', stopAutoOnUser);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [stopAutoTour]);

  // Motor de voz + cadencia para el Atril en Vivo (RF-A2 / RI3)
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

  const speakLineAt = useCallback(
    (idx: number, linesArr: string[]) => {
      if (!isPlayingRef.current) return;
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
      try {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      } catch {}

      const text = linesArr[idx] || '';
      const rate = SPEEDS[speedIdxRef.current];
      const cadenceMs = Math.max(2400, (text.length * 60) / rate);

      const advance = () => {
        if (!isPlayingRef.current) return;
        if (idx < linesArr.length - 1) {
          const nextIdx = idx + 1;
          stageLineIdxRef.current = nextIdx;
          setStageLineIdx(nextIdx);
          speakLineAt(nextIdx, linesArr);
        } else {
          stopSpeech();
          showToast(
            'Capítulo finalizado. Podés elegir otra obra o abrir el Lector Santuario.',
            'accent'
          );
        }
      };

      if (useTTSRef.current && typeof window !== 'undefined' && 'speechSynthesis' in window) {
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
    [stopSpeech, showToast]
  );

  const startStageSpeech = useCallback(
    (startIdx?: number, overrideLines?: string[]) => {
      const targetLines = overrideLines ?? stageLines;
      if (!targetLines.length) return;
      stopSpeech();
      const idx = startIdx !== undefined ? startIdx : stageLineIdxRef.current;
      stageLineIdxRef.current = idx;
      setStageLineIdx(idx);
      isPlayingRef.current = true;
      setIsPlaying(true);
      speakLineAt(idx, targetLines);
    },
    [stageLines, stopSpeech, speakLineAt]
  );

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  async function loadBookIntoStage(bookId: number, scrollAndPlay = false) {
    stopSpeech();
    setStageLoading(true);
    try {
      const res = await fetch(`/api/libros/${bookId}/contenido`);
      if (!res.ok) return;
      const data = (await res.json()) as LibroContenidoDTO;
      setStageContent(data);
      setStageLineIdx(0);
      stageLineIdxRef.current = 0;
      setStageSkin(data.libro.pielPredeterminada);
      const firstChapterLines = data.capitulos[0]?.renglones.map((r) => r.texto) ?? [];

      if (scrollAndPlay) {
        scrollToSection('atril-vivo');
        setTimeout(() => {
          startStageSpeech(0, firstChapterLines);
        }, 620);
      }
    } finally {
      setStageLoading(false);
    }
  }

  function previewWalkthroughMood(skin: PielLiteraria) {
    const tints: Record<PielLiteraria, string> = {
      marfil: 'rgba(244, 228, 198, 0.05)',
      sepia: 'rgba(182, 112, 48, 0.13)',
      nocturna: 'rgba(10, 8, 6, 0.28)',
      bosque: 'rgba(16, 48, 34, 0.22)',
    };
    setMoodSkin(skin);
    setMoodVeilColor(tints[skin]);
    setStageSkin(skin);
  }

  function handleAdminAction(action: 'upload' | 'category') {
    if (!initialUser) {
      showToast('Iniciá sesión como Administrador para cargar PDFs o gestionar disciplinas.', 'warn');
      router.push('/login');
      return;
    }
    if (!isAdmin) {
      showToast('Permiso restringido: esta acción es exclusiva de Administradores.', 'warn');
      return;
    }
    if (action === 'upload') setUploadOpen(true);
    if (action === 'category') setCategoryOpen(true);
  }

  function handleExpandToReader() {
    if (!stageContent) return;
    stopSpeech();
    const params = new URLSearchParams({
      line: String(stageLineIdx),
      skin: stageSkin,
      ...(isPlaying ? { play: '1' } : {}),
    });
    router.push(`/lector/${stageContent.libro.id}?${params.toString()}`);
  }

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = books.filter((b) => {
      const catOk =
        activeCategory === 'Todas' || b.disciplinaNombre === activeCategory;
      const qOk =
        !q ||
        b.titulo.toLowerCase().includes(q) ||
        b.autor.toLowerCase().includes(q) ||
        b.disciplinaNombre.toLowerCase().includes(q) ||
        b.subtitulo.toLowerCase().includes(q);
      return catOk && qOk;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'reads') return b.lecturas - a.lecturas;
      if (sortBy === 'title') return a.titulo.localeCompare(b.titulo, 'es');
      if (sortBy === 'pages') return b.paginas - a.paginas;
      return b.id - a.id;
    });
  }, [books, activeCategory, searchQuery, sortBy]);

  const activeCategoryNames = useMemo(
    () => ['Todas', ...disciplinas.filter((d) => d.activa).map((d) => d.nombre)],
    [disciplinas]
  );

  return (
    <div id="view-landing" className="relative">
      {/* PÍLDORA FLOTANTE SUPERIOR IZQUIERDA + UTILITARIA DERECHA */}
      <header className="fixed top-4 sm:top-5 left-4 sm:left-8 right-4 sm:right-8 z-40 flex items-center justify-between pointer-events-none">
        <nav className="arko-pill rounded-full px-3.5 sm:px-4 py-2 flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => jumpToSpatialStop(0)}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 cursor-pointer group"
            aria-label="Inicio Biblioteca"
          >
            <svg
              className="w-4 h-4 text-[#D86928] transition-transform duration-500 group-hover:rotate-45"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <circle cx="12" cy="12" r="9.2" strokeOpacity="0.45" />
              <circle cx="12" cy="12" r="4.2" />
            </svg>
            <span className="text-xs sm:text-[13px] font-semibold tracking-[0.22em] text-[#F4EFE6] uppercase whitespace-nowrap">
              Biblioteca
            </span>
          </button>

          <div className="hidden lg:flex items-center gap-0.5 text-xs">
            {[
              { id: 'recorrido', label: 'Recorrido', fn: () => jumpToSpatialStop(0) },
              { id: 'acervo', label: 'Acervo', fn: () => scrollToSection('acervo') },
              {
                id: 'atril-vivo',
                label: 'Atril Vivo',
                fn: () => scrollToSection('atril-vivo'),
              },
              {
                id: 'experiencias',
                label: 'Ingeniería',
                fn: () => scrollToSection('experiencias'),
              },
              {
                id: 'preguntas',
                label: 'Preguntas',
                fn: () => scrollToSection('preguntas'),
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.fn}
                className={`nav-item-pill px-3.5 py-1.5 rounded-full font-medium cursor-pointer ${
                  activeSpy === item.id ? 'is-active' : ''
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <Link
            href={initialUser ? '/biblioteca' : '/login'}
            className="ml-1 px-4 py-1.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition shadow-lg shadow-[#D86928]/25 cursor-pointer whitespace-nowrap"
          >
            Mi Biblioteca
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 text-[#F4EFE6] cursor-pointer"
            aria-label="Abrir menú"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" d="M4 9h16M4 15h11" />
            </svg>
          </button>
        </nav>

        {/* Píldora utilitaria derecha */}
        <div className="hidden md:flex items-center gap-1.5 arko-pill rounded-full px-2.5 py-1.5 pointer-events-auto">
          <InstallAppButton label="App Celular" />

          <span className="w-px h-3.5 bg-white/10" />

          <button
            type="button"
            onClick={toggleRoomAmbience}
            title="Activar sonido cálido de sala de lectura"
            className="px-3 py-1 rounded-full text-[11px] text-[#B6ABA0] hover:text-[#F4EFE6] hover:bg-white/[0.06] transition flex items-center gap-1.5 cursor-pointer"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full transition ${
                ambienceOn ? 'bg-[#E5A962] animate-pulse' : 'bg-white/35'
              }`}
            />
            <span>{ambienceOn ? 'Sala: ON' : 'Sala'}</span>
          </button>

          <span className="w-px h-3.5 bg-white/10" />

          {initialUser ? (
            <>
              <Link
                href="/biblioteca"
                className="px-3 py-1 rounded-full text-[11px] font-medium text-[#F4EFE6] hover:bg-white/[0.08] transition flex items-center gap-1.5"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isAdmin ? 'bg-[#D86928]' : 'bg-[#E5A962]'
                  }`}
                />
                <span>
                  {initialUser.nombre.split(' ')[0]} ·{' '}
                  {isAdmin ? 'Admin' : 'Lector'}
                </span>
              </Link>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold bg-white/[0.07] hover:bg-white/[0.14] text-[#E5A962] transition cursor-pointer"
                >
                  + Cargar PDF
                </button>
              )}
              <Link
                href="/perfil"
                className="px-2.5 py-1 rounded-full text-[11px] text-[#857B70] hover:text-[#F4EFE6] transition"
              >
                Perfil
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className="px-3 py-1 rounded-full text-[11px] font-medium text-[#F4EFE6] hover:bg-white/[0.08] transition flex items-center gap-1.5"
            >
              <span className="w-2 h-2 rounded-full bg-[#D86928]" />
              <span>Acceso</span>
            </Link>
          )}
        </div>
      </header>

      {/* Menú móvil */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md p-5 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="arko-pill rounded-3xl p-6 max-w-sm ml-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs font-semibold tracking-[0.22em] text-[#F4EFE6] uppercase">
                Biblioteca
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm text-[#B6ABA0] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-col gap-2 text-sm">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  jumpToSpatialStop(0);
                }}
                className="py-2 text-left text-[#F4EFE6]"
              >
                01 · Recorrido Espacial
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToSection('acervo');
                }}
                className="py-2 text-left text-[#F4EFE6]"
              >
                02 · Acervo Curado
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToSection('atril-vivo');
                }}
                className="py-2 text-left text-[#F4EFE6]"
              >
                03 · Atril en Vivo
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToSection('preguntas');
                }}
                className="py-2 text-left text-[#F4EFE6]"
              >
                04 · Arquitectura &amp; FAQ
              </button>
            </div>
            <div className="pt-3 border-t border-white/10 flex flex-wrap gap-2">
              <InstallAppButton
                label="Descargar en celular"
                className="px-3.5 py-2 rounded-full bg-[#E5A962]/15 border border-[#E5A962]/30 text-xs font-semibold text-[#E5A962] flex items-center gap-1.5 cursor-pointer"
              />
              <button
                type="button"
                onClick={toggleRoomAmbience}
                className="px-3.5 py-2 rounded-full bg-white/10 text-xs text-[#F4EFE6]"
              >
                {ambienceOn ? 'Sala: ON' : 'Sala'}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setUploadOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-full bg-[#D86928] text-xs font-semibold text-white"
                >
                  + Cargar PDF
                </button>
              )}
              <Link
                href={initialUser ? '/biblioteca' : '/login'}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2 rounded-full bg-white/5 text-xs text-[#B6ABA0]"
              >
                {initialUser ? 'Mi Biblioteca' : 'Acceso /login'}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SECCIÓN 1: RECORRIDO ARQUITECTÓNICO 2.5D (#recorrido — 310vh)
         ===================================================================== */}
      <section
        id="recorrido"
        ref={recorridoRef}
        aria-label="Recorrido espacial por Biblioteca"
      >
        <div className="spatial-stage">
          <SpatialWebGLStage progressRef={smoothProgressRef} />

          <div className="arko-scrim-primary" />
          <div
            id="arko-mood-veil"
            className="arko-scrim-mood"
            style={{ backgroundColor: moodVeilColor }}
          />

          {/* Riel vertical derecho */}
          <aside className="hidden sm:flex flex-col items-end gap-3.5 absolute right-5 md:right-8 top-1/2 -translate-y-1/2 z-30">
            {RAIL_STOPS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => jumpToSpatialStop(idx)}
                className={`arko-rail-btn flex items-center gap-3 py-0.5 cursor-pointer ${
                  activeStop === idx ? 'is-active' : ''
                }`}
              >
                <span className="arko-rail-label px-3 py-1 rounded-full text-[11px] text-[#F4EFE6] whitespace-nowrap">
                  {label}
                </span>
                <span className="arko-rail-dot" />
              </button>
            ))}

            <button
              type="button"
              onClick={() => scrollToSection('acervo')}
              title="Saltar recorrido e ir directo a los libros"
              className="mt-3 px-2.5 py-1 rounded-full text-[10px] uppercase tracking-[0.2em] text-[#9A8F82] hover:text-[#F4EFE6] bg-black/40 border border-white/10 transition cursor-pointer"
            >
              Acervo ↓
            </button>
          </aside>

          {/* PARADA 01 / 05 */}
          <div
            ref={(el) => {
              stopRefs.current[0] = el;
            }}
            className="spatial-stop is-current"
            style={{ opacity: 1, transform: 'translate3d(0,0,0)' }}
          >
            <p className="font-mono-num text-[10px] tracking-[0.24em] text-[#B6ABA0]/80 uppercase">
              01 / 05 &nbsp;•&nbsp; EL UMBRAL DE PIEDRA
            </p>
            <p className="text-[10px] tracking-[0.22em] text-[#D86928] font-semibold uppercase mt-2">
              BIBLIOTECA VIRTUAL EDITORIAL
            </p>
            <h1 className="spatial-headline font-editorial text-4xl sm:text-6xl font-medium text-[#F4EFE6] leading-[1.03] mt-2.5">
              Donde cada PDF cobra alma de edición impresa
            </h1>
            <p className="text-sm sm:text-[15px] text-[#B6ABA0] leading-relaxed mt-3.5 max-w-md">
              Un santuario digital concebido para maquetar tratados pesados sin
              esperas, cuidar el reposo de la vista y escuchar cada obra iluminada
              renglón por renglón.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={toggleAutoTour}
                className="px-5 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition shadow-xl shadow-[#D86928]/30 cursor-pointer"
              >
                {autoTourActive ? '⏸ Pausar Película' : '▶ Modo Película'}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('atril-vivo')}
                className="px-4 py-2.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 backdrop-blur-md text-[#F4EFE6] text-xs font-medium transition cursor-pointer"
              >
                Probar Atril en Vivo ↓
              </button>
              {books[0] && (
                <Link
                  href={`/lector/${books[0].id}?play=1`}
                  className="px-3.5 py-2.5 text-xs font-medium text-[#E5A962] hover:underline"
                >
                  Escuchar capítulo ↗
                </Link>
              )}
            </div>
          </div>

          {/* PARADA 02 / 05 */}
          <div
            ref={(el) => {
              stopRefs.current[1] = el;
            }}
            className="spatial-stop"
          >
            <p className="font-mono-num text-[10px] tracking-[0.24em] text-[#B6ABA0]/80 uppercase">
              02 / 05 &nbsp;•&nbsp; LA GALERÍA DE VOLÚMENES
            </p>
            <p className="text-[10px] tracking-[0.22em] text-[#D86928] font-semibold uppercase mt-2">
              INGESTA POR FRAGMENTOS
            </p>
            <h2 className="spatial-headline font-editorial text-4xl sm:text-5xl font-medium text-[#F4EFE6] leading-[1.05] mt-2">
              Sabes que abrirá al instante aunque pese cientos de megas
            </h2>
            <p className="text-sm text-[#B6ABA0] leading-relaxed mt-3 max-w-md">
              Dividimos cada PDF ilustrado en bloques paralelos y extraemos su
              estructura editorial antes de que termines de soltar el archivo.
            </p>
            <div className="mt-5 flex flex-wrap items-baseline gap-7 sm:gap-9">
              <div>
                <span className="font-editorial text-3xl sm:text-4xl text-[#F4EFE6]">
                  500 MB
                </span>
                <span className="block text-[10px] uppercase tracking-[0.18em] text-[#857B70] mt-0.5">
                  Carga sin cortes
                </span>
              </div>
              <div>
                <span className="font-editorial text-3xl sm:text-4xl text-[#F4EFE6]">
                  20 Bloques
                </span>
                <span className="block text-[10px] uppercase tracking-[0.18em] text-[#857B70] mt-0.5">
                  En paralelo
                </span>
              </div>
              <div>
                <span className="font-editorial text-3xl sm:text-4xl text-[#E5A962]">
                  0.0 s
                </span>
                <span className="block text-[10px] uppercase tracking-[0.18em] text-[#857B70] mt-0.5">
                  Latencia al abrir
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleAdminAction('upload')}
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#F4EFE6] border-b border-[#D86928] pb-0.5 hover:text-[#E5A962] transition cursor-pointer"
            >
              Simular ingesta de un volumen de 285 MB ↗
            </button>
          </div>

          {/* PARADA 03 / 05 */}
          <div
            ref={(el) => {
              stopRefs.current[2] = el;
            }}
            className="spatial-stop"
          >
            <p className="font-mono-num text-[10px] tracking-[0.24em] text-[#B6ABA0]/80 uppercase">
              03 / 05 &nbsp;•&nbsp; LA MESA REDONDA
            </p>
            <p className="text-[10px] tracking-[0.22em] text-[#D86928] font-semibold uppercase mt-2">
              PIELES LITERARIAS EN VIVO
            </p>
            <h2 className="spatial-headline font-editorial text-4xl sm:text-5xl font-medium text-[#F4EFE6] leading-[1.05] mt-2">
              Sabes cómo descansa tu vista antes de empezar
            </h2>
            <p className="text-sm text-[#B6ABA0] leading-relaxed mt-3 max-w-md">
              Cuatro papeles calibrados con tipografía Cormorant, letra capitular
              y márgenes áureos. Tocá una piel para templar la luz de la sala:
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {(['marfil', 'sepia', 'nocturna', 'bosque'] as PielLiteraria[]).map(
                (sk) => {
                  const active = moodSkin === sk;
                  return (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => previewWalkthroughMood(sk)}
                      className={
                        active
                          ? 'px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#D86928] text-white transition cursor-pointer'
                          : 'px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/10 hover:bg-white/20 text-[#F4EFE6] border border-white/15 transition cursor-pointer'
                      }
                    >
                      {SKIN_LABELS[sk]}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* PARADA 04 / 05 */}
          <div
            ref={(el) => {
              stopRefs.current[3] = el;
            }}
            className="spatial-stop"
          >
            <p className="font-mono-num text-[10px] tracking-[0.24em] text-[#B6ABA0]/80 uppercase">
              04 / 05 &nbsp;•&nbsp; EL ATRIL ACÚSTICO
            </p>
            <p className="text-[10px] tracking-[0.22em] text-[#D86928] font-semibold uppercase mt-2">
              FOCO ÓPTICO RENGLÓN POR RENGLÓN
            </p>
            <h2 className="spatial-headline font-editorial text-4xl sm:text-5xl font-medium text-[#F4EFE6] leading-[1.05] mt-2">
              Una luz ámbar guía la voz por cada oración
            </h2>
            <p className="text-sm text-[#B6ABA0] leading-relaxed mt-3 max-w-md">
              Mientras escuchás la narración, el renglón presente resplandece con
              nitidez y el resto de la página se difumina en silencio para eliminar
              el cansancio.
            </p>
            <div className="mt-5 flex flex-wrap items-baseline gap-7">
              <div>
                <span className="font-editorial text-3xl sm:text-4xl text-[#F4EFE6]">
                  1 Renglón
                </span>
                <span className="block text-[10px] uppercase tracking-[0.18em] text-[#857B70] mt-0.5">
                  En foco nítido
                </span>
              </div>
              <div>
                <span className="font-editorial text-3xl sm:text-4xl text-[#F4EFE6]">
                  0.85x–1.5x
                </span>
                <span className="block text-[10px] uppercase tracking-[0.18em] text-[#857B70] mt-0.5">
                  Cadencia natural
                </span>
              </div>
            </div>
            {books[0] && (
              <button
                type="button"
                onClick={() => void loadBookIntoStage(books[0].id, true)}
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#F4EFE6] border-b border-[#D86928] pb-0.5 hover:text-[#E5A962] transition cursor-pointer"
              >
                Encender el Atril Sonoro ahora ↓
              </button>
            )}
          </div>

          {/* PARADA 05 / 05 */}
          <div
            ref={(el) => {
              stopRefs.current[4] = el;
            }}
            className="spatial-stop"
          >
            <p className="font-mono-num text-[10px] tracking-[0.24em] text-[#B6ABA0]/80 uppercase">
              05 / 05 &nbsp;•&nbsp; EL SANTUARIO PRIVADO
            </p>
            <p className="text-[10px] tracking-[0.22em] text-[#D86928] font-semibold uppercase mt-2">
              PERMISOS POR ROL EN UN GESTO
            </p>
            <h2 className="spatial-headline font-editorial text-4xl sm:text-5xl font-medium text-[#F4EFE6] leading-[1.05] mt-2">
              Tu biblioteca privada, lista para habitarse
            </h2>
            <p className="text-sm text-[#B6ABA0] leading-relaxed mt-3 max-w-md">
              Ingresá al espacio privado con credenciales verificadas por rol
              (Administrador o Lector) para retomar tu lectura exacta y gestionar
              el acervo.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                href={initialUser ? '/biblioteca' : '/login'}
                className="px-5 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition shadow-lg shadow-[#D86928]/25"
              >
                {initialUser ? 'Entrar a Mi Biblioteca' : 'Iniciar Sesión'}
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection('acervo')}
                className="px-5 py-2.5 rounded-full bg-[#F4EFE6] hover:bg-white text-[#100D0A] text-xs font-semibold transition cursor-pointer"
              >
                Explorar Acervo ↓
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN 2: NUESTRA FILOSOFÍA (#filosofia)
         ===================================================================== */}
      <section
        id="filosofia"
        ref={filosofiaRef}
        className="relative py-28 sm:py-36 px-6 overflow-hidden border-t border-white/[0.06]"
      >
        <svg
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[680px] opacity-[0.07]"
          viewBox="0 0 600 600"
          fill="none"
        >
          <circle cx="300" cy="300" r="70" stroke="#F4EFE6" strokeWidth="1" />
          <circle cx="300" cy="300" r="125" stroke="#F4EFE6" strokeWidth="1" />
          <circle cx="300" cy="300" r="180" stroke="#F4EFE6" strokeWidth="1" />
          <circle cx="300" cy="300" r="235" stroke="#F4EFE6" strokeWidth="1" />
          <circle cx="300" cy="300" r="290" stroke="#D86928" strokeWidth="1" />
        </svg>

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#D86928] font-semibold mb-6">
            NUESTRA FILOSOFÍA EDITORIAL
          </p>
          <p className="font-editorial text-3xl sm:text-5xl md:text-6xl font-normal leading-[1.16]">
            {MANIFESTO_WORDS.map((word, idx) => (
              <span
                key={idx}
                className={`manifesto-word ${
                  WARM_WORDS.has(word.toLowerCase()) ? 'is-warm' : ''
                } ${idx <= litWordCount ? 'is-lit' : ''}`}
              >
                {word}
              </span>
            ))}
          </p>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN 3: ACERVO CURADO (#acervo — CARTA EDITORIAL + CUBIERTAS 3D)
         ===================================================================== */}
      <section
        id="acervo"
        className="relative py-20 sm:py-28 px-5 sm:px-10 max-w-6xl mx-auto"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
              ACERVO CURADO &nbsp;·&nbsp; {filteredBooks.length} VOLÚMENES
            </p>
            <h2 className="font-editorial text-4xl sm:text-6xl font-medium text-[#F4EFE6] mt-2 leading-[1.04]">
              Lo que aguarda en la mesa
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="p-1 rounded-full bg-white/[0.04] border border-white/10 flex items-center">
              <button
                type="button"
                onClick={() => setCatalogViewMode('carta')}
                className={
                  catalogViewMode === 'carta'
                    ? 'px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F4EFE6] text-[#100D0A] transition cursor-pointer'
                    : 'px-3.5 py-1.5 rounded-full text-xs font-medium text-[#B6ABA0] hover:text-[#F4EFE6] transition cursor-pointer'
                }
              >
                Carta Editorial
              </button>
              <button
                type="button"
                onClick={() => setCatalogViewMode('cubiertas')}
                className={
                  catalogViewMode === 'cubiertas'
                    ? 'px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F4EFE6] text-[#100D0A] transition cursor-pointer'
                    : 'px-3.5 py-1.5 rounded-full text-xs font-medium text-[#B6ABA0] hover:text-[#F4EFE6] transition cursor-pointer'
                }
              >
                Cubiertas 3D
              </button>
            </div>

            <Link
              href="/biblioteca/catalogo"
              className="text-xs font-medium text-[#E5A962] hover:underline"
            >
              Ver biblioteca interna completa ↗
            </Link>
          </div>
        </div>

        {/* Barra de búsqueda, orden y disciplinas */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <svg
                className="w-4 h-4 text-[#857B70] absolute left-4 top-1/2 -translate-y-1/2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por título, autor o temática..."
                className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white/[0.04] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928] transition"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'recent' | 'reads' | 'title' | 'pages'
                  )
                }
                className="px-4 py-2.5 rounded-full bg-[#16120E] border border-white/10 text-xs text-[#F4EFE6] focus:outline-none focus:border-[#D86928] cursor-pointer"
              >
                <option value="recent">Más recientes</option>
                <option value="reads">Más escuchados</option>
                <option value="title">Título (A – Z)</option>
                <option value="pages">Mayor extensión</option>
              </select>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="px-4 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                >
                  + Subir PDF
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeCategoryNames.map((cat) => {
              const active = cat === activeCategory;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-1.5 rounded-full text-xs transition cursor-pointer ${
                    active
                      ? 'bg-[#D86928] text-white font-semibold shadow-lg shadow-[#D86928]/20'
                      : 'bg-white/[0.04] hover:bg-white/[0.09] text-[#B6ABA0] hover:text-[#F4EFE6] border border-white/[0.09]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setCategoryOpen(true)}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium border border-dashed border-[#E5A962]/45 text-[#E5A962] hover:bg-[#E5A962]/10 transition cursor-pointer"
              >
                + Nueva disciplina
              </button>
            )}
          </div>
        </div>

        {/* Lista Carta Editorial o Cubiertas 3D */}
        {filteredBooks.length === 0 ? (
          <div className="py-16 text-center rounded-3xl bg-[#16120E] border border-white/10">
            <p className="font-editorial text-3xl text-[#F4EFE6]">
              Ningún volumen coincide con tu búsqueda
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('Todas');
                setSearchQuery('');
              }}
              className="mt-4 px-5 py-2 rounded-full bg-[#D86928] text-white text-xs font-semibold cursor-pointer"
            >
              Restablecer acervo
            </button>
          </div>
        ) : catalogViewMode === 'carta' ? (
          <div className="border-t border-white/[0.11]">
            {filteredBooks.map((b, idx) => {
              const num = String(idx + 1).padStart(2, '0');
              return (
                <article
                  key={b.id}
                  onClick={() => router.push(`/lector/${b.id}`)}
                  className="editorial-row group py-6 sm:py-7 flex flex-col md:flex-row md:items-center justify-between gap-5 cursor-pointer"
                >
                  <div className="flex items-start gap-4 sm:gap-7 max-w-2xl">
                    <span className="font-mono-num text-xs text-[#857B70] pt-2 select-none group-hover:text-[#D86928] transition">
                      {num}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                        <span className="text-[10px] uppercase tracking-[0.2em] text-[#E5A962] font-medium">
                          {b.disciplinaNombre}
                        </span>
                        <span className="text-white/20">·</span>
                        <span className="text-[11px] text-[#857B70]">
                          PDF {b.tamanoMb} MB
                        </span>
                        <span className="text-white/20">·</span>
                        <span className="text-[11px] text-[#857B70]">
                          Audio {b.duracionTexto}
                        </span>
                      </div>
                      <h3 className="font-editorial text-3xl sm:text-4xl text-[#F4EFE6] font-medium leading-tight group-hover:text-white transition">
                        {b.titulo}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#B6ABA0] mt-1.5 leading-relaxed">
                        <span className="italic font-editorial text-base text-[#E5DFD5]">
                          {b.autor}
                        </span>{' '}
                        — {b.subtitulo}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-5 pl-9 md:pl-0 shrink-0">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void loadBookIntoStage(b.id, true);
                        }}
                        className="px-3.5 py-2 rounded-full text-xs font-medium bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-[#F4EFE6] transition cursor-pointer"
                      >
                        Probar en Atril
                      </button>
                      <a
                        href={`/api/libros/${b.id}/pdf?piel=${b.pielPredeterminada}`}
                        download
                        onClick={(e) => e.stopPropagation()}
                        title="Descargar PDF con diseño editorial e índice"
                        className="px-3.5 py-2 rounded-full text-xs font-medium bg-white/[0.05] hover:bg-[#D86928]/20 border border-white/10 text-[#E5A962] transition"
                      >
                        PDF ↓
                      </a>
                      <span className="px-4 py-2 rounded-full text-xs font-semibold bg-[#D86928]/15 text-[#E78B52] border border-[#D86928]/35 group-hover:bg-[#D86928] group-hover:text-white transition">
                        Leer obra ↗
                      </span>
                    </div>

                    <div className="arko-oval-thumb hidden sm:block w-24 h-16 shrink-0 relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getScenePath(b.escenaIndex)}
                        alt={b.titulo}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 pt-2">
            {filteredBooks.map((b) => (
              <TactileBookCard key={b.id} book={b} />
            ))}
          </div>
        )}
      </section>

      {/* =====================================================================
          SECCIÓN 4: EL ATRIL INTERACTIVO EN VIVO (#atril-vivo)
         ===================================================================== */}
      <section
        id="atril-vivo"
        className="relative py-20 sm:py-28 px-4 sm:px-8 border-t border-white/[0.07] bg-gradient-to-b from-[#13100C] to-[#100D0A]"
      >
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
                DEMOSTRACIÓN INTERACTIVA EN VIVO
              </p>
              <h2 className="font-editorial text-4xl sm:text-6xl font-medium text-[#F4EFE6] mt-2 leading-[1.04]">
                El Atril de Luz y Voz
              </h2>
              <p className="text-sm text-[#B6ABA0] mt-2 max-w-xl">
                Tocá cualquier renglón o pulsá{' '}
                <strong className="text-[#F4EFE6] font-medium">Escuchar</strong>:
                la oración activa se ilumina mientras el resto se difumina
                suavemente. Cambiá de papel en tiempo real.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
              {stageContent && (
                <a
                  href={`/api/libros/${stageContent.libro.id}/pdf?piel=${stageSkin}`}
                  download
                  className="px-4 py-2.5 rounded-full bg-[#D86928]/15 hover:bg-[#D86928] border border-[#D86928]/40 text-xs font-semibold text-[#E5A962] hover:text-white transition whitespace-nowrap"
                >
                  Descargar PDF ({SKIN_LABELS[stageSkin]}) ↓
                </a>
              )}
              <button
                type="button"
                onClick={handleExpandToReader}
                className="px-4 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-[#F4EFE6] transition flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Abrir en Pantalla Completa</span>
                <span>⤢</span>
              </button>
            </div>
          </div>

          {/* Selector de obras + pieles + fuente + Foco Óptico */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              {books.slice(0, 5).map((b) => {
                const active = stageContent?.libro.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => void loadBookIntoStage(b.id, false)}
                    className={`px-3.5 py-1.5 rounded-full text-xs transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#D86928] text-white font-semibold'
                        : 'bg-white/[0.05] hover:bg-white/[0.1] text-[#B6ABA0] border border-white/10'
                    }`}
                  >
                    {b.titulo}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#181410] border border-white/10">
                <span className="text-[10px] uppercase tracking-wider text-[#857B70] mr-1">
                  Piel:
                </span>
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
                    onClick={() => {
                      setStageSkin(s.id);
                      showToast(`Piel editorial aplicada: ${SKIN_LABELS[s.id]}.`);
                    }}
                    className={`w-5 h-5 rounded-full border transition cursor-pointer ${s.cls} ${
                      stageSkin === s.id
                        ? 'ring-2 ring-[#D86928] scale-110'
                        : ''
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center rounded-full bg-[#181410] border border-white/10 overflow-hidden text-xs text-[#F4EFE6]">
                <button
                  type="button"
                  onClick={() => setStageFontSize((s) => Math.max(17, s - 2))}
                  className="px-3 py-1.5 hover:bg-white/10 cursor-pointer"
                >
                  A-
                </button>
                <span className="w-px h-3.5 bg-white/10" />
                <button
                  type="button"
                  onClick={() => setStageFontSize((s) => Math.min(28, s + 2))}
                  className="px-3 py-1.5 hover:bg-white/10 cursor-pointer"
                >
                  A+
                </button>
              </div>

              <button
                type="button"
                onClick={() => setStageFocus((f) => !f)}
                className={
                  stageFocus
                    ? 'px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#D86928] text-white transition cursor-pointer'
                    : 'px-3 py-1.5 rounded-full text-[11px] font-medium border border-white/20 text-[#B6ABA0] transition cursor-pointer'
                }
              >
                {stageFocus ? 'Foco Óptico: ON' : 'Foco Óptico: OFF'}
              </button>
            </div>
          </div>

          {/* Pliego Editorial en Vivo */}
          <div
            className={`skin-${stageSkin} literary-sheet rounded-[2rem] px-6 sm:px-14 py-10 sm:py-14 shadow-2xl ${
              stageLoading ? 'opacity-60' : ''
            }`}
          >
            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-7 mb-8 border-b"
              style={{ borderColor: 'var(--paper-border)' }}
            >
              <div>
                <p
                  className="text-[10px] uppercase tracking-[0.26em] font-semibold"
                  style={{ color: 'var(--paper-accent)' }}
                >
                  {stageChapterTitle}
                </p>
                <h3 className="font-editorial text-3xl sm:text-4xl font-semibold mt-1">
                  {stageContent?.libro.titulo ?? 'Cargando obra...'}
                </h3>
              </div>
              <p
                className="font-editorial italic text-base sm:text-right"
                style={{ color: 'var(--paper-muted)' }}
              >
                {stageContent
                  ? `${stageContent.libro.autor} · PDF ${stageContent.libro.tamanoMb} MB`
                  : ''}
              </p>
            </div>

            <div
              className={`font-editorial leading-[1.82] space-y-2 ${
                stageFocus ? 'optical-focus-active' : ''
              }`}
              style={{ fontSize: `${stageFontSize}px` }}
            >
              {stageLines.map((line, idx) => (
                <p
                  key={idx}
                  onClick={() => {
                    if (!stageFocus) setStageFocus(true);
                    startStageSpeech(idx);
                  }}
                  className={`optical-line ${idx === 0 ? 'literary-dropcap' : ''} ${
                    idx === stageLineIdx ? 'is-spoken' : ''
                  }`}
                >
                  {line}
                </p>
              ))}
            </div>
          </div>

          {/* Consola Acústica Integrada */}
          <div className="mt-5 arko-pill rounded-full px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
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
              <div>
                <p className="text-xs font-semibold text-[#F4EFE6]">
                  Narrador Sincronizado
                </p>
                <p className="font-mono-num text-[10px] text-[#E5A962]">
                  Renglón {String(stageLineIdx + 1).padStart(2, '0')} /{' '}
                  {String(Math.max(1, stageLines.length)).padStart(2, '0')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = Math.max(0, stageLineIdx - 1);
                  setStageLineIdx(next);
                  stageLineIdxRef.current = next;
                  if (isPlaying) startStageSpeech(next);
                }}
                className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/15 text-[#F4EFE6] flex items-center justify-center cursor-pointer"
                title="Renglón anterior"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isPlaying) stopSpeech();
                  else startStageSpeech();
                }}
                className="px-5 py-2 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition shadow-lg shadow-[#D86928]/25 cursor-pointer"
              >
                {isPlaying ? '⏸ Pausar' : '▶ Escuchar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = Math.min(stageLines.length - 1, stageLineIdx + 1);
                  setStageLineIdx(next);
                  stageLineIdxRef.current = next;
                  if (isPlaying) startStageSpeech(next);
                }}
                className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/15 text-[#F4EFE6] flex items-center justify-center cursor-pointer"
                title="Siguiente renglón"
              >
                ›
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = (speedIdx + 1) % SPEEDS.length;
                  setSpeedIdx(next);
                  speedIdxRef.current = next;
                  if (isPlaying) startStageSpeech(stageLineIdx);
                }}
                className="px-3 py-1 rounded-full bg-white/[0.06] hover:bg-white/15 text-[11px] font-mono-num text-[#E5A962] cursor-pointer"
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
                  if (isPlaying) startStageSpeech(stageLineIdx);
                }}
                className="px-3 py-1 rounded-full bg-white/[0.06] hover:bg-white/15 text-[11px] text-[#B6ABA0] cursor-pointer"
              >
                {useTTS ? 'Voz: ON' : 'Silencio'}
              </button>
              <button
                type="button"
                onClick={toggleRoomAmbience}
                className="px-3 py-1 rounded-full bg-white/[0.06] hover:bg-white/15 text-[11px] text-[#B6ABA0] flex items-center gap-1.5 cursor-pointer"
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
      </section>

      {/* =====================================================================
          SECCIÓN 5: CRÍTICA & INGENIERÍA EDITORIAL (#experiencias)
         ===================================================================== */}
      <section
        id="experiencias"
        className="py-24 sm:py-32 px-6 border-t border-white/[0.07]"
      >
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-24">
            <p className="font-editorial italic text-3xl sm:text-5xl text-[#F4EFE6] leading-[1.16]">
              «Biblioteca logra que un tratado académico de trescientos megabytes se
              sienta tan íntimo y silencioso como abrir una primera edición bajo
              luz de vela.»
            </p>
            <p className="text-xs uppercase tracking-[0.22em] text-[#857B70] mt-5">
              Cuadernos de Diseño &amp; Tipografía · Barcelona
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            <div className="rounded-3xl bg-[#16120E] border border-white/[0.08] overflow-hidden flex flex-col justify-between">
              <div className="aspect-[16/10] overflow-hidden relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/scenes/scene-02.jpg"
                  alt="Galería de volúmenes"
                  className="w-full h-full object-cover hover:scale-105 transition duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#16120E] via-transparent to-transparent" />
              </div>
              <div className="p-6">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#D86928] font-semibold">
                  01 · INGESTA CHUNKED
                </p>
                <h3 className="font-editorial text-3xl text-[#F4EFE6] mt-1">
                  PDFs colosales sin espera
                </h3>
                <p className="text-xs text-[#B6ABA0] leading-relaxed mt-2">
                  Carga fraccionada en 20 bloques con vista previa instantánea del
                  pliego antes de publicar en el catálogo.
                </p>
                <button
                  type="button"
                  onClick={() => handleAdminAction('upload')}
                  className="mt-4 text-xs font-semibold text-[#E5A962] hover:underline cursor-pointer"
                >
                  Probar simulador de 285 MB ↗
                </button>
              </div>
            </div>

            <div className="rounded-3xl bg-[#16120E] border border-white/[0.08] overflow-hidden flex flex-col justify-between">
              <div className="aspect-[16/10] overflow-hidden relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/scenes/scene-03.jpg"
                  alt="Mesa de maquetación"
                  className="w-full h-full object-cover hover:scale-105 transition duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#16120E] via-transparent to-transparent" />
              </div>
              <div className="p-6">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#D86928] font-semibold">
                  02 · CUATRO PIELES
                </p>
                <h3 className="font-editorial text-3xl text-[#F4EFE6] mt-1">
                  Reposo óptico calibrado
                </h3>
                <p className="text-xs text-[#B6ABA0] leading-relaxed mt-2">
                  Marfil Clásico, Sepia Pergamino, Tinta Nocturna y Bosque
                  Botánico adaptan contraste y temperatura al instante.
                </p>
                {books[2] && (
                  <Link
                    href={`/lector/${books[2].id}`}
                    className="mt-4 inline-block text-xs font-semibold text-[#E5A962] hover:underline"
                  >
                    Inspeccionar pliego editorial ↗
                  </Link>
                )}
              </div>
            </div>

            <div className="rounded-3xl bg-[#16120E] border border-white/[0.08] overflow-hidden flex flex-col justify-between">
              <div className="aspect-[16/10] overflow-hidden relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/scenes/scene-04.jpg"
                  alt="Atril acústico"
                  className="w-full h-full object-cover hover:scale-105 transition duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#16120E] via-transparent to-transparent" />
              </div>
              <div className="p-6">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#D86928] font-semibold">
                  03 · ROLES Y GOBIERNO
                </p>
                <h3 className="font-editorial text-3xl text-[#F4EFE6] mt-1">
                  Administrador y Lector
                </h3>
                <p className="text-xs text-[#B6ABA0] leading-relaxed mt-2">
                  Panel interno con métricas de almacenamiento, control de
                  disciplinas, notas exportables y retome exacto de renglón.
                </p>
                <Link
                  href="/biblioteca"
                  className="mt-4 inline-block text-xs font-semibold text-[#E5A962] hover:underline"
                >
                  Explorar espacio interno ↗
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN 6: ANTES DE HABITAR TU BIBLIOTECA (#preguntas)
         ===================================================================== */}
      <section
        id="preguntas"
        className="py-20 sm:py-28 px-5 sm:px-10 border-t border-white/[0.07]"
      >
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-5">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
              ARQUITECTURA Y DETALLES
            </p>
            <h2 className="font-editorial text-4xl sm:text-6xl font-medium text-[#F4EFE6] leading-[1.04]">
              Antes de habitar tu biblioteca
            </h2>
            <p className="text-sm text-[#B6ABA0] leading-relaxed">
              Todo en Biblioteca está resuelto sin menús laberínticos ni esperas
              innecesarias. Podés probar cada módulo directamente desde aquí.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/biblioteca"
                className="px-5 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition"
              >
                Abrir Panel Interno
              </Link>
              <button
                type="button"
                onClick={() => handleAdminAction('upload')}
                className="px-5 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#F4EFE6] text-xs font-medium transition cursor-pointer"
              >
                + Cargar PDF Pesado
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 border-t border-white/[0.11]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = !!openFaqs[idx];
              return (
                <div
                  key={item.q}
                  className={`arko-accordion-item border-b border-white/[0.11] ${
                    isOpen ? 'is-open' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenFaqs((prev) => ({ ...prev, [idx]: !prev[idx] }))
                    }
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    <span className="font-editorial text-2xl sm:text-3xl text-[#F4EFE6] group-hover:text-white transition leading-snug">
                      {item.q}
                    </span>
                    <span className="arko-accordion-icon text-2xl font-light text-[#B6ABA0] shrink-0">
                      +
                    </span>
                  </button>
                  <div className="arko-accordion-content">
                    <div className="arko-accordion-inner">
                      <p className="pb-6 text-sm text-[#B6ABA0] leading-relaxed max-w-2xl">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer Minimalista Arquitectónico */}
      <footer className="border-t border-white/[0.08] py-12 px-6 sm:px-10 bg-[#0D0A08]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-[#857B70]">
          <div className="flex items-center gap-3">
            <span className="text-[#F4EFE6] font-semibold tracking-[0.24em] uppercase">
              Biblioteca
            </span>
            <span>·</span>
            <span>Santuario Editorial &amp; Audiolibro Óptico</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => jumpToSpatialStop(0)}
              className="hover:text-[#F4EFE6] cursor-pointer"
            >
              Recorrido
            </button>
            <button
              type="button"
              onClick={() => handleAdminAction('upload')}
              className="hover:text-[#F4EFE6] cursor-pointer"
            >
              Subir PDF
            </button>
            <Link href="/login" className="hover:text-[#F4EFE6]">
              Login
            </Link>
            <Link
              href="/biblioteca"
              className="text-[#E5A962] font-semibold hover:underline"
            >
              Mi Biblioteca ↗
            </Link>
          </div>
        </div>
      </footer>

      {/* Modales reutilizables (Admin) */}
      <UploadPdfModal
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        disciplinas={disciplinas}
        onPublished={(newBook) => {
          setBooks((prev) => [newBook, ...prev]);
        }}
      />
      <NewCategoryModal
        open={categoryOpen}
        onOpenChange={setCategoryOpen}
        onCreated={(newDisc) => {
          setDisciplinas((prev) => [...prev, newDisc]);
          setActiveCategory(newDisc.nombre);
        }}
      />
    </div>
  );
}
