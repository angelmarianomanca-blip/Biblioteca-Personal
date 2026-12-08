/* ==========================================================================
   LUMEN · MOTOR DE APLICACIÓN EDITORIAL, AUDIO SINCRONIZADO Y ESPACIO INTERNO
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. ESTADO GLOBAL Y ACERVO PRECARGADO
   -------------------------------------------------------------------------- */
const state = {
  view: 'landing', // 'landing' | 'login' | 'workspace'
  role: 'admin',   // 'admin' | 'lector'
  user: {
    name: 'Laura Méndez',
    email: 'laura@lumen.editorial',
    role: 'admin',
  },
  workspaceTab: 'inicio', // 'inicio' | 'catalogo' | 'categorias' | 'usuarios'
  catalogViewMode: 'carta', // 'carta' (estilo Arko) | 'cubiertas' (3D táctil)
  activeCategory: 'Todas',
  searchQuery: '',
  sortBy: 'recent',
  autoTourActive: false,

  // Estado del Atril en Vivo (en portada) y Lector Pantalla Completa
  stageBookId: 1,
  stageLineIdx: 0,
  stageSkin: 'marfil',
  stageFocus: true,
  stageFontSize: 22,

  readerOpen: false,
  readerBookId: 1,
  readerLineIdx: 0,
  readerSkin: 'marfil',
  readerFocus: true,
  readerFontSize: 23,

  // Motor de voz + ambiente
  isPlaying: false,
  audioTarget: 'stage', // 'stage' | 'reader'
  useTTS: true,
  speeds: [0.85, 1, 1.25, 1.5],
  speedIdx: 1,
  ambienceOn: false,

  // Subida de PDF pesado
  uploadSkin: 'marfil',
  uploadSizeMB: 285,
  uploadChunkDone: false,

  // Historial de lectura
  lastReading: { bookId: 1, lineIndex: 2 },
};

const categories = [
  { id: 1, name: 'Arquitectura', active: true },
  { id: 2, name: 'Inteligencia Artificial', active: true },
  { id: 3, name: 'Diseño Editorial', active: true },
  { id: 4, name: 'Literatura', active: true },
  { id: 5, name: 'Filosofía', active: true },
  { id: 6, name: 'Historia', active: true },
];

const users = [
  { id: 1, name: 'Laura Méndez', email: 'laura@lumen.editorial', role: 'admin', active: true, lastActive: 'Hace 4 min' },
  { id: 2, name: 'Pablo Ruiz', email: 'pablo@lumen.editorial', role: 'lector', active: true, lastActive: 'Hace 18 min' },
  { id: 3, name: 'Sofía Alarcón', email: 'sofia@lumen.editorial', role: 'lector', active: true, lastActive: 'Hoy, 08:40' },
  { id: 4, name: 'Martín Herrera', email: 'martin@lumen.editorial', role: 'lector', active: false, lastActive: 'Ayer' },
];

const books = [
  {
    id: 1,
    title: 'La Geometría del Silencio',
    author: 'Clara Valenzuela',
    category: 'Arquitectura',
    pages: 412,
    sizeMB: 185,
    duration: '7h 20m',
    reads: 1420,
    skin: 'marfil',
    sceneIndex: 0,
    spineBg: 'from-[#231C15] via-[#17120E] to-[#0E0B08]',
    accent: '#E5A962',
    createdAt: 6,
    subtitle: 'Bóvedas de cal, luz oblicua y proporción acústica en espacios de lectura',
    chapter: 'CAPÍTULO I · EL ESPACIO QUE RESPIRA',
    lines: [
      'Toda arquitectura perdurable comienza mucho antes de trazar la primera línea sobre el papel.',
      'Nace en la escucha atenta del silencio que habita un muro de piedra caliza al caer la tarde.',
      'Cuando la luz cálida de un aplique roza la curva de yeso artesanal, la sala deja de ser materia inerte para volverse refugio.',
      'Las grandes bibliotecas nos recuerdan una verdad serena: el vacío bien proporcionado protege la claridad de la mente.',
      'En la lectura pausada, la penumbra alrededor del libro dialoga íntimamente con la cadencia de cada frase.',
      'Por eso diseñar una página —sea de algodón o de luz digital— exige el mismo rigor que afinar una cámara acústica.'
    ],
  },
  {
    id: 2,
    title: 'Mentes Sintéticas y Lenguaje',
    author: 'Dr. Mateo Salgado',
    category: 'Inteligencia Artificial',
    pages: 528,
    sizeMB: 214,
    duration: '9h 15m',
    reads: 1890,
    skin: 'nocturna',
    sceneIndex: 1,
    spineBg: 'from-[#1D1B18] via-[#13110F] to-[#0B0908]',
    accent: '#D86928',
    createdAt: 5,
    subtitle: 'Geometría semántica, voz neuronal e interfaces silenciosas para el pensamiento',
    chapter: 'CAPÍTULO III · CARTOGRAFÍA DEL SIGNIFICADO',
    lines: [
      'Nunca en la historia de la técnica una herramienta había navegado el océano del lenguaje humano con tanta naturalidad.',
      'Los modelos contemporáneos no memorizan diccionarios rígidos; tejen constelaciones donde cada idea orbita cerca de sus afinidades.',
      'Sin embargo, comprender la sintaxis no equivale todavía al asombro íntimo de quien subraya un párrafo a medianoche.',
      'El verdadero oficio tecnológico consiste en volverse invisible: iluminar el renglón preciso mientras una voz serena acompaña tu atención.',
      'Así el futuro de la lectura no será frío ni estridente, sino profundamente editorial, cálido y humano.'
    ],
  },
  {
    id: 3,
    title: 'Tratado de la Tipografía Viva',
    author: 'Elena K. Bresson',
    category: 'Diseño Editorial',
    pages: 340,
    sizeMB: 268,
    duration: '6h 05m',
    reads: 1150,
    skin: 'sepia',
    sceneIndex: 2,
    spineBg: 'from-[#2C2016] via-[#1C140E] to-[#100B08]',
    accent: '#E2B070',
    createdAt: 4,
    subtitle: 'Punzones renacentistas, proporción áurea y descanso ocular en pantallas modernas',
    chapter: 'CAPÍTULO II · EL RITMO DE LA PÁGINA',
    lines: [
      'Una buena tipografía es como una copa de cristal fino: su virtud suprema es dejar brillar el contenido sin reclamar protagonismo.',
      'Desde los talleres de Garamond hasta las pantallas actuales, la mirada humana busca siempre el mismo equilibrio entre margen y tinta.',
      'La letra capitular al abrir un capítulo actúa como un umbral ceremonial que nos invita a desacelerar el pulso del día.',
      'Si el interlineado se estrecha, la lectura agota; si respira con nobleza, las ideas fluyen sin esfuerzo durante horas.',
      'Maquetar automáticamente un PDF pesado en cuatro pieles literarias devuelve a cada documento la dignidad de una edición numerada.'
    ],
  },
  {
    id: 4,
    title: 'Cartas desde el Jardín de Invierno',
    author: 'Julián Santoro',
    category: 'Literatura',
    pages: 276,
    sizeMB: 94,
    duration: '5h 10m',
    reads: 980,
    skin: 'bosque',
    sceneIndex: 3,
    spineBg: 'from-[#16221B] via-[#101813] to-[#090E0B]',
    accent: '#D6AE58',
    createdAt: 3,
    subtitle: 'Epistolario íntimo sobre la memoria, los viajes lentos y los libros subrayados',
    chapter: 'CARTA IV · SOBRE LA MEMORIA DE LOS LIBROS',
    lines: [
      'Esta tarde la lluvia fina dibujó vetas translúcidas sobre los cristales del estudio mientras encendía la lámpara de bronce.',
      'Entre las páginas de un viejo atlas apareció aquella nota escrita en Lisboa hace exactamente siete otoños.',
      'Es admirable cómo los libros custodian no solo lo que sus autores pensaron, sino la temperatura exacta de la habitación donde los leímos.',
      'A veces basta escuchar un solo renglón en voz alta para recobrar el rumor lejano de una cafetería o de un tren nocturno.',
      'Por eso toda biblioteca bien cuidada es, en secreto, una arquitectura del tiempo.'
    ],
  },
  {
    id: 5,
    title: 'Ética de la Atención Plena',
    author: 'Sofía Alarcón',
    category: 'Filosofía',
    pages: 388,
    sizeMB: 142,
    duration: '6h 50m',
    reads: 1640,
    skin: 'marfil',
    sceneIndex: 4,
    spineBg: 'from-[#251E1A] via-[#181310] to-[#0E0B09]',
    accent: '#D86928',
    createdAt: 2,
    subtitle: 'Filosofía práctica contra la fragmentación visual y el ruido digital perpetuo',
    chapter: 'CAPÍTULO I · EL RECURSO MÁS ESCASO',
    lines: [
      'Sostener la atención sin prisa es hoy la forma más lúcida y generosa de presencia que podemos ofrecer.',
      'Frente a interfaces diseñadas para dispersar la mirada cada tres segundos, una página limpia es un acto de hospitalidad.',
      'Cuando difuminamos suavemente la periferia e iluminamos una sola oración, el pensamiento recupera su cadencia honda.',
      'Comprender de verdad exige silencio visual, materias nobles y el placer de avanzar sin tedio.'
    ],
  },
  {
    id: 6,
    title: 'Atlas de Bibliotecas Perdidas',
    author: 'H. R. Lindqvist',
    category: 'Historia',
    pages: 610,
    sizeMB: 312,
    duration: '11h 40m',
    reads: 870,
    skin: 'sepia',
    sceneIndex: 1,
    spineBg: 'from-[#292115] via-[#19140C] to-[#0D0A06]',
    accent: '#E5A962',
    createdAt: 1,
    subtitle: 'De los claustros mediterráneos a los archivos digitales de preservación continua',
    chapter: 'PRÓLOGO · BÓVEDAS DE LA PALABRA',
    lines: [
      'Desde Alejandría hasta los gabinetes de lectura del Eixample, cada época imaginó un santuario distinto para resguardar su saber.',
      'Los antiguos constructores sabían que la madera de nogal, la piedra porosa y la luz indirecta invitan al recogimiento inmediato.',
      'Hoy unimos esa tradición material con motores capaces de procesar volúmenes colosales en fracciones de segundo.',
      'La promesa permanece intacta: abrir un libro y sentir que el mundo exterior puede esperar.'
    ],
  },
];

const faqItems = [
  {
    q: '¿Cómo procesa LUMEN archivos PDF pesados de más de 200 o 500 MB sin bloquear el navegador?',
    a: 'El módulo de ingesta divide el documento en 20 fragmentos paralelos (chunks), valida cada bloque de forma progresiva y extrae la jerarquía semántica de capítulos y oraciones para que el lector abra en 0.0 segundos sin cargar todo el binario en memoria.',
  },
  {
    q: '¿Cómo funciona el Foco Óptico iluminado renglón por renglón junto al Audiolibro?',
    a: 'Cada párrafo se tokeniza en oraciones editoriales independientes. Al pulsar Play o tocar cualquier renglón, LUMEN aplica un halo ámbar sobre la línea activa y desenfoca sutilmente las líneas vecinas (2.2px), sincronizando Web Speech API con un temporizador inteligente de cadencia.',
  },
  {
    q: '¿Qué diferencia existe entre el rol Administrador y el rol Lector?',
    a: 'Los Administradores disponen de ingesta de PDFs pesados con maquetación en vivo, creación y activación de categorías, panel de métricas de almacenamiento y gestión de usuarios. Los Lectores disfrutan de una experiencia pura de lectura, audiolibro y seguimiento de progreso sin distracciones administrativas.',
  },
  {
    q: '¿Puedo cambiar entre las 4 pieles literarias incluso después de haber subido un libro?',
    a: 'Sí. Aunque el Administrador asigna una plantilla editorial predeterminada (Marfil Clásico, Sepia Pergamino, Tinta Nocturna o Bosque Botánico) al publicar el PDF, cada lector puede alternar la piel y el cuerpo tipográfico en tiempo real según la luz de su entorno.',
  },
];

/* --------------------------------------------------------------------------
   2. SISTEMA DE NOTIFICACIONES TOAST (CERO ALERTS BLOQUEANTES)
   -------------------------------------------------------------------------- */
function showToast(message, tone = 'default') {
  const container = document.getElementById('toast-stack');
  if (!container) return;
  const el = document.createElement('div');
  const borderClass =
    tone === 'accent'
      ? 'border-[#D86928]/60 text-[#F4EFE6]'
      : tone === 'warn'
      ? 'border-[#E5A962]/60 text-[#F4EFE6]'
      : 'border-white/15 text-[#F4EFE6]';

  el.className = `pointer-events-auto arko-pill rounded-full px-5 py-2.5 text-xs font-medium flex items-center gap-2.5 shadow-2xl transition-all duration-300 translate-y-3 opacity-0 ${borderClass}`;
  el.innerHTML = `<span class="w-2 h-2 rounded-full ${tone === 'warn' ? 'bg-[#E5A962]' : 'bg-[#D86928]'} shrink-0"></span><span>${message}</span>`;
  container.appendChild(el);

  requestAnimationFrame(() => {
    el.classList.remove('translate-y-3', 'opacity-0');
  });

  setTimeout(() => {
    el.classList.add('translate-y-3', 'opacity-0');
    setTimeout(() => el.remove(), 320);
  }, 3200);
}

/* --------------------------------------------------------------------------
   3. SINTETIZADOR ACÚSTICO DE SALA (WEB AUDIO API — CERO ARCHIVOS EXTERNOS)
   Genera un murmullo cálido de sala de lectura / vinilo analógico ultra suave
   -------------------------------------------------------------------------- */
let audioCtx = null;
let ambienceNodes = null;

function toggleRoomAmbience() {
  state.ambienceOn = !state.ambienceOn;
  updateAmbienceButtons();

  if (!state.ambienceOn) {
    stopRoomAmbience();
    showToast('Ambiente acústico de sala en silencio.');
    return;
  }

  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    // Ruido marrón cálido filtrado + acorde armónico imperceptible
    const bufferSize = audioCtx.sampleRate * 3;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.018 * white) / 1.018;
      lastOut = data[i];
      data[i] *= 1.8;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.055, audioCtx.currentTime + 1.2);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start();

    ambienceNodes = { noise, gain };
    showToast('Ambiente acústico activado: Sala de lectura cálida.', 'accent');
  } catch (e) {
    state.ambienceOn = false;
    updateAmbienceButtons();
  }
}

function stopRoomAmbience() {
  if (ambienceNodes && audioCtx) {
    try {
      ambienceNodes.gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.4);
      const n = ambienceNodes.noise;
      setTimeout(() => {
        try { n.stop(); } catch (e) {}
      }, 450);
    } catch (e) {}
    ambienceNodes = null;
  }
}

function updateAmbienceButtons() {
  document.querySelectorAll('.ambience-btn-label').forEach((el) => {
    el.textContent = state.ambienceOn ? 'Sala: ON' : 'Sala';
  });
  document.querySelectorAll('.ambience-dot').forEach((el) => {
    el.className = `ambience-dot w-1.5 h-1.5 rounded-full transition ${state.ambienceOn ? 'bg-[#E5A962] animate-pulse' : 'bg-white/35'}`;
  });
}

/* --------------------------------------------------------------------------
   4. ESCENARIO ESPACIAL (#recorrido), MODO PELÍCULA Y MANIFIESTO
   -------------------------------------------------------------------------- */
let spatialStage = null;
let targetScrollProgress = 0;
let smoothScrollProgress = 0;
let autoTourRAF = null;

function getSceneImage(idx) {
  const scenes = window.LUMEN_SCENES || [];
  if (!scenes.length) return '';
  return scenes[idx % scenes.length];
}

function initSpatialExperience() {
  const scenes = window.LUMEN_SCENES || [];
  spatialStage = window.initLumenSpatialStage(scenes);

  // Poblar miniaturas que usan las escenas arquitectónicas coherentes
  document.querySelectorAll('[data-scene-img]').forEach((img) => {
    const idx = parseInt(img.getAttribute('data-scene-img') || '0', 10);
    img.src = getSceneImage(idx);
  });

  // Preparar palabras del manifiesto para iluminación progresiva
  const manifestoEl = document.getElementById('manifesto-text');
  if (manifestoEl) {
    const warmWords = new Set(['lámpara', 'papel,', 'silencio,', 'voz', 'habitarse', 'arte.']);
    const words = manifestoEl.textContent.trim().split(/\s+/);
    manifestoEl.innerHTML = words
      .map((w) => {
        const clean = w.toLowerCase();
        return `<span class="manifesto-word ${warmWords.has(clean) ? 'is-warm' : ''}">${w}</span>`;
      })
      .join(' ');
  }

  const stops = [0, 1, 2, 3, 4].map((i) => document.getElementById(`stop-${i}`));
  const railBtns = document.querySelectorAll('.arko-rail-btn');
  const manifestoWords = Array.from(document.querySelectorAll('.manifesto-word'));

  function computeScrollTargets() {
    if (state.view !== 'landing') return;

    const recorrido = document.getElementById('recorrido');
    if (recorrido) {
      const rect = recorrido.getBoundingClientRect();
      const scrollable = Math.max(1, recorrido.offsetHeight - window.innerHeight);
      targetScrollProgress = Math.min(1, Math.max(0, -rect.top / scrollable));
    }

    // Iluminación del manifiesto
    const fil = document.getElementById('filosofia');
    if (fil && manifestoWords.length) {
      const r = fil.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.62)));
      const litCount = Math.floor(p * manifestoWords.length);
      manifestoWords.forEach((sp, i) => sp.classList.toggle('is-lit', i <= litCount));
    }

    // Scroll-spy de píldora superior izquierda
    const sections = ['recorrido', 'acervo', 'atril-vivo', 'experiencias', 'preguntas'];
    let currentSec = 'recorrido';
    sections.forEach((id) => {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.42) {
        currentSec = id;
      }
    });
    document.querySelectorAll('[data-spy]').forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('data-spy') === currentSec);
    });
  }

  window.addEventListener('scroll', computeScrollTargets, { passive: true });
  window.addEventListener('resize', computeScrollTargets, { passive: true });

  // Interrupción instantánea del Modo Película si el usuario toma el control
  const stopAutoOnUser = () => {
    if (state.autoTourActive) stopAutoTour(false);
  };
  window.addEventListener('wheel', stopAutoOnUser, { passive: true });
  window.addEventListener('touchstart', stopAutoOnUser, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '].includes(e.key)) {
      stopAutoOnUser();
    }
  });

  window.addEventListener(
    'mousemove',
    (e) => {
      if (!spatialStage) return;
      spatialStage.mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      spatialStage.mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    },
    { passive: true }
  );

  function frame() {
    requestAnimationFrame(frame);
    if (state.view !== 'landing') return;

    smoothScrollProgress += (targetScrollProgress - smoothScrollProgress) * 0.095;

    if (spatialStage && spatialStage.ready) {
      spatialStage.progress = smoothScrollProgress;
      if (spatialStage.useFallback) {
        spatialStage.renderFallback();
      } else if (spatialStage.render) {
        spatialStage.render();
      }
    }

    // Activar parada espacial alineada exactamente con cada una de las 5 salas (0.00, 0.26, 0.51, 0.76, 0.98)
    const stopCenters = [0.04, 0.27, 0.52, 0.77, 0.96];
    let activeStop = 0;
    let bestDist = 999;
    stopCenters.forEach((c, i) => {
      const d = Math.abs(smoothScrollProgress - c);
      if (d < bestDist) {
        bestDist = d;
        activeStop = i;
      }
    });

    stops.forEach((el, idx) => {
      if (!el) return;
      const segCenter = stopCenters[idx];
      let op = 0;
      let ty = 0;

      if (idx === 0 && smoothScrollProgress < 0.11) {
        op = 1;
        ty = smoothScrollProgress * -35;
      } else if (idx === 4 && smoothScrollProgress > 0.89) {
        op = 1;
        ty = 0;
      } else {
        const dist = Math.abs(smoothScrollProgress - segCenter);
        op = Math.max(0, 1 - Math.max(0, dist - 0.055) / 0.06);
        ty = (smoothScrollProgress - segCenter) * -105;
      }

      el.style.opacity = op.toFixed(3);
      el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
      el.classList.toggle('is-current', op > 0.55);
    });

    railBtns.forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === activeStop);
    });
  }

  computeScrollTargets();
  frame();
}

function jumpToSpatialStop(idx) {
  stopAutoTour(false);
  if (state.view !== 'landing') switchMainView('landing');
  const recorrido = document.getElementById('recorrido');
  if (!recorrido) return;
  const scrollable = Math.max(1, recorrido.offsetHeight - window.innerHeight);
  const ratios = [0.0, 0.27, 0.52, 0.77, 0.98];
  const targetY = recorrido.offsetTop + scrollable * (ratios[idx] ?? 0);
  smoothWindowScrollTo(targetY, 680);
}

function scrollToSection(id) {
  stopAutoTour(false);
  if (state.view !== 'landing') {
    switchMainView('landing');
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) smoothWindowScrollTo(el.offsetTop - 24, 650);
    }, 60);
    return;
  }
  const el = document.getElementById(id);
  if (el) smoothWindowScrollTo(el.offsetTop - 24, 680);
}

function smoothWindowScrollTo(targetY, duration = 650) {
  const startY = window.scrollY;
  const diff = targetY - startY;
  const start = performance.now();
  function step(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3.4);
    window.scrollTo(0, startY + diff * eased);
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// Modo Película manos libres (recorre suavemente las 5 estancias sin usar la rueda)
function toggleAutoTour() {
  if (state.autoTourActive) {
    stopAutoTour(true);
    return;
  }
  const recorrido = document.getElementById('recorrido');
  if (!recorrido) return;

  state.autoTourActive = true;
  updateAutoTourUI();

  const maxScroll = recorrido.offsetTop + (recorrido.offsetHeight - window.innerHeight);
  if (window.scrollY >= maxScroll - 40) {
    window.scrollTo(0, 0);
  }

  let lastTs = performance.now();
  function walk(now) {
    if (!state.autoTourActive) return;
    const dt = Math.min(48, now - lastTs);
    lastTs = now;
    const nextY = window.scrollY + dt * 0.145; // velocidad cinematográfica constante
    if (nextY >= maxScroll) {
      window.scrollTo(0, maxScroll);
      stopAutoTour(false);
      showToast('Recorrido arquitectónico completado. Deslizá para explorar el Acervo.', 'accent');
      return;
    }
    window.scrollTo(0, nextY);
    autoTourRAF = requestAnimationFrame(walk);
  }
  autoTourRAF = requestAnimationFrame(walk);
  showToast('Modo Película activo: recorriendo las 5 salas (tocá la rueda para pausar).', 'accent');
}

function stopAutoTour(notify = false) {
  state.autoTourActive = false;
  if (autoTourRAF) cancelAnimationFrame(autoTourRAF);
  updateAutoTourUI();
  if (notify) showToast('Modo Película en pausa.');
}

function updateAutoTourUI() {
  const label = document.getElementById('autotour-btn-label');
  if (label) {
    label.textContent = state.autoTourActive ? '⏸ Pausar Película' : '▶ Modo Película';
  }
}

// Cambio de atmósfera en vivo desde la Parada 03
function previewWalkthroughMood(skin) {
  const veil = document.getElementById('arko-mood-veil');
  const tints = {
    marfil: 'rgba(244, 228, 198, 0.05)',
    sepia: 'rgba(182, 112, 48, 0.13)',
    nocturna: 'rgba(10, 8, 6, 0.28)',
    bosque: 'rgba(16, 48, 34, 0.22)',
  };
  if (veil) veil.style.backgroundColor = tints[skin] || 'transparent';

  document.querySelectorAll('[data-stop-skin]').forEach((btn) => {
    const active = btn.getAttribute('data-stop-skin') === skin;
    btn.className = active
      ? 'px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#D86928] text-white transition cursor-pointer'
      : 'px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/10 hover:bg-white/20 text-[#F4EFE6] border border-white/15 transition cursor-pointer';
  });

  setStageSkin(skin, false);
}

/* --------------------------------------------------------------------------
   5. NAVEGACIÓN ENTRE VISTAS Y ROLES (ADMIN / LECTOR EN 1 CLIC)
   -------------------------------------------------------------------------- */
function switchMainView(viewName) {
  stopAutoTour(false);
  if (viewName !== 'landing' && state.audioTarget === 'stage' && state.isPlaying) {
    stopSpeech();
  }

  state.view = viewName;
  document.getElementById('view-landing').classList.toggle('hidden', viewName !== 'landing');
  document.getElementById('view-login').classList.toggle('hidden', viewName !== 'login');
  document.getElementById('view-workspace').classList.toggle('hidden', viewName !== 'workspace');
  window.scrollTo(0, 0);

  if (viewName === 'workspace') {
    renderWorkspace();
  }
}

function toggleGlobalRole() {
  state.role = state.role === 'admin' ? 'lector' : 'admin';
  state.user =
    state.role === 'admin'
      ? { name: 'Laura Méndez', email: 'laura@lumen.editorial', role: 'admin' }
      : { name: 'Pablo Ruiz', email: 'pablo@lumen.editorial', role: 'lector' };

  if (state.role === 'lector' && state.workspaceTab === 'usuarios') {
    state.workspaceTab = 'inicio';
  }

  syncRoleBadges();
  renderLandingCatalog();
  if (state.view === 'workspace') renderWorkspace();

  showToast(
    state.role === 'admin'
      ? 'Rol Administrador activo: subida de PDFs, categorías y gestión habilitadas.'
      : 'Rol Lector activo: interfaz enfocada en lectura y audiolibro.',
    state.role === 'admin' ? 'accent' : 'default'
  );
}

function syncRoleBadges() {
  const isAdmin = state.role === 'admin';
  document.querySelectorAll('.global-role-label').forEach((el) => {
    el.textContent = isAdmin ? 'Rol: Admin' : 'Rol: Lector';
  });
  document.querySelectorAll('.global-role-dot').forEach((el) => {
    el.className = `global-role-dot w-2 h-2 rounded-full ${isAdmin ? 'bg-[#D86928]' : 'bg-[#E5A962]'}`;
  });
  document.querySelectorAll('.admin-only-trigger').forEach((el) => {
    el.classList.toggle('opacity-45', !isAdmin);
  });
}

function quickEnterWorkspace(role) {
  state.role = role;
  state.user =
    role === 'admin'
      ? { name: 'Laura Méndez', email: 'laura@lumen.editorial', role: 'admin' }
      : { name: 'Pablo Ruiz', email: 'pablo@lumen.editorial', role: 'lector' };
  state.workspaceTab = 'inicio';
  syncRoleBadges();
  switchMainView('workspace');
  showToast(`Bienvenido al Santuario, ${state.user.name} (${role === 'admin' ? 'Administrador' : 'Lector'}).`, 'accent');
}

function submitLoginForm(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-pass').value.trim();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validPass = pass.length >= 4;

  document.getElementById('login-email-err').classList.toggle('hidden', validEmail);
  document.getElementById('login-pass-err').classList.toggle('hidden', validPass);
  if (!validEmail || !validPass) return;

  const isAdmin = email.toLowerCase().includes('admin') || email.toLowerCase().includes('laura');
  state.role = isAdmin ? 'admin' : 'lector';
  state.user = {
    name: isAdmin ? 'Laura Méndez' : email.split('@')[0],
    email,
    role: state.role,
  };
  syncRoleBadges();
  switchMainView('workspace');
  showToast(`Sesión iniciada como ${state.user.name}.`, 'accent');
}

function toggleMobileMenu() {
  const m = document.getElementById('mobile-nav-sheet');
  if (m) m.classList.toggle('hidden');
}

/* --------------------------------------------------------------------------
   6. ACERVO EDITORIAL EN PORTADA (MODO CARTA ARKO + MODO CUBIERTAS 3D)
   -------------------------------------------------------------------------- */
function setCatalogViewMode(mode) {
  state.catalogViewMode = mode;
  document.querySelectorAll('[data-view-mode]').forEach((btn) => {
    const active = btn.getAttribute('data-view-mode') === mode;
    btn.className = active
      ? 'px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F4EFE6] text-[#100D0A] transition cursor-pointer'
      : 'px-3.5 py-1.5 rounded-full text-xs font-medium text-[#B6ABA0] hover:text-[#F4EFE6] transition cursor-pointer';
  });
  renderLandingCatalog();
}

function getFilteredBooks(searchVal, categoryVal, sortVal) {
  const q = (searchVal || '').trim().toLowerCase();
  let list = books.filter((b) => {
    const catOk = categoryVal === 'Todas' || b.category === categoryVal;
    const qOk =
      !q ||
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.category.toLowerCase().includes(q) ||
      b.subtitle.toLowerCase().includes(q);
    return catOk && qOk;
  });

  if (sortVal === 'recent') list.sort((a, b) => b.createdAt - a.createdAt);
  if (sortVal === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
  if (sortVal === 'reads') list.sort((a, b) => b.reads - a.reads);
  if (sortVal === 'pages') list.sort((a, b) => b.pages - a.pages);
  return list;
}

function renderLandingCatalog() {
  // Píldoras de categorías
  const pillBox = document.getElementById('landing-category-pills');
  if (pillBox) {
    const activeNames = ['Todas', ...categories.filter((c) => c.active).map((c) => c.name)];
    pillBox.innerHTML = activeNames
      .map((cat) => {
        const active = cat === state.activeCategory;
        return `<button type="button" onclick="selectLandingCategory('${cat}')" class="px-4 py-1.5 rounded-full text-xs transition cursor-pointer ${
          active
            ? 'bg-[#D86928] text-white font-semibold shadow-lg shadow-[#D86928]/20'
            : 'bg-white/[0.04] hover:bg-white/[0.09] text-[#B6ABA0] hover:text-[#F4EFE6] border border-white/[0.09]'
        }">${cat}</button>`;
      })
      .join('');
  }

  const searchVal = document.getElementById('landing-search')?.value || '';
  const sortVal = document.getElementById('landing-sort')?.value || 'recent';
  const filtered = getFilteredBooks(searchVal, state.activeCategory, sortVal);

  const countEl = document.getElementById('landing-book-count');
  if (countEl) countEl.textContent = filtered.length;

  const container = document.getElementById('landing-catalog-container');
  const emptyEl = document.getElementById('landing-catalog-empty');
  if (!container || !emptyEl) return;

  if (!filtered.length) {
    container.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');

  if (state.catalogViewMode === 'carta') {
    // Vista inspirada directamente en #carta de Arko: índice 01..06, serif grande, divisores hairline y óvalo arquitectónico
    container.className = 'border-t border-white/[0.11]';
    container.innerHTML = filtered
      .map((b, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        const imgSrc = getSceneImage(b.sceneIndex);
        return `
          <article onclick="openFullscreenReader(${b.id}, 0)" class="editorial-row group py-6 sm:py-7 flex flex-col md:flex-row md:items-center justify-between gap-5 cursor-pointer">
            <div class="flex items-start gap-4 sm:gap-7 max-w-2xl">
              <span class="font-mono-num text-xs text-[#857B70] pt-2 select-none group-hover:text-[#D86928] transition">${num}</span>
              <div>
                <div class="flex flex-wrap items-center gap-2.5 mb-1.5">
                  <span class="text-[10px] uppercase tracking-[0.2em] text-[#E5A962] font-medium">${b.category}</span>
                  <span class="text-white/20">·</span>
                  <span class="text-[11px] text-[#857B70]">PDF ${b.sizeMB} MB</span>
                  <span class="text-white/20">·</span>
                  <span class="text-[11px] text-[#857B70]">Audio ${b.duration}</span>
                </div>
                <h3 class="font-editorial text-3xl sm:text-4xl text-[#F4EFE6] font-medium leading-tight group-hover:text-white transition">
                  ${b.title}
                </h3>
                <p class="text-xs sm:text-sm text-[#B6ABA0] mt-1.5 leading-relaxed">
                  <span class="italic font-editorial text-base text-[#E5DFD5]">${b.author}</span> — ${b.subtitle}
                </p>
              </div>
            </div>

            <div class="flex items-center justify-between md:justify-end gap-5 pl-9 md:pl-0 shrink-0">
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  onclick="event.stopPropagation(); loadBookIntoStage(${b.id}, true)"
                  class="px-3.5 py-2 rounded-full text-xs font-medium bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-[#F4EFE6] transition cursor-pointer"
                >
                  Probar en Atril
                </button>
                <span class="px-4 py-2 rounded-full text-xs font-semibold bg-[#D86928]/15 text-[#E78B52] border border-[#D86928]/35 group-hover:bg-[#D86928] group-hover:text-white transition">
                  Leer obra ↗
                </span>
              </div>

              <div class="arko-oval-thumb hidden sm:block w-24 h-16 shrink-0 relative">
                <img src="${imgSrc}" alt="${b.title}" class="w-full h-full object-cover" />
                <div class="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent"></div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  } else {
    // Vista Galería de Cubiertas Táctiles 3D con lomo y cantos de hoja
    container.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 pt-2';
    container.innerHTML = filtered.map((b) => renderTactileBookCard(b)).join('');
  }
}

function renderTactileBookCard(b) {
  return `
    <article onclick="openFullscreenReader(${b.id}, 0)" class="tactile-book group cursor-pointer rounded-3xl bg-[#16120E] border border-white/[0.08] p-5 hover:border-[#D86928]/40 transition flex flex-col justify-between">
      <div>
        <div class="tactile-book-inner rounded-2xl aspect-[4/5] bg-gradient-to-br ${b.spineBg} p-6 flex flex-col justify-between border border-white/10 relative overflow-hidden">
          <div class="absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-black/55 via-white/[0.07] to-transparent"></div>
          <div class="flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-[#B6ABA0] pl-2">
            <span>LUMEN ED.</span>
            <span style="color:${b.accent}">${b.category}</span>
          </div>

          <div class="my-auto py-4 pl-2">
            <div class="w-9 h-px mb-4" style="background:${b.accent}"></div>
            <h3 class="font-editorial text-3xl text-[#F4EFE6] leading-[1.08] font-medium">${b.title}</h3>
            <p class="font-editorial italic text-lg text-[#B6ABA0] mt-3">${b.author}</p>
          </div>

          <div class="flex items-center justify-between pt-3 border-t border-white/10 text-[10px] text-[#9A8F82] pl-2">
            <span>PDF · ${b.sizeMB} MB · ${b.pages} págs.</span>
            <span class="text-[#E5A962]">▶ ${b.duration}</span>
          </div>
        </div>
      </div>

      <div class="mt-4 pt-3 flex items-center justify-between text-xs px-1">
        <span class="text-[#9A8F82] capitalize">Piel ${b.skin}</span>
        <span class="font-semibold text-[#F4EFE6] group-hover:text-[#D86928] transition">Abrir edición ↗</span>
      </div>
    </article>
  `;
}

function selectLandingCategory(cat) {
  state.activeCategory = cat;
  renderLandingCatalog();
}

function resetLandingFilters() {
  state.activeCategory = 'Todas';
  const s = document.getElementById('landing-search');
  if (s) s.value = '';
  renderLandingCatalog();
}

/* --------------------------------------------------------------------------
   7. EL ATRIL INTERACTIVO EN VIVO (#atril-vivo EN PORTADA)
   -------------------------------------------------------------------------- */
function renderLiveStage() {
  const book = books.find((b) => b.id === state.stageBookId) || books[0];

  // Selector rápido de libros en el Atril
  const selector = document.getElementById('stage-book-selector');
  if (selector) {
    selector.innerHTML = books
      .slice(0, 5)
      .map((b) => {
        const active = b.id === book.id;
        return `<button type="button" onclick="loadBookIntoStage(${b.id}, false)" class="px-3.5 py-1.5 rounded-full text-xs transition cursor-pointer whitespace-nowrap ${
          active
            ? 'bg-[#D86928] text-white font-semibold'
            : 'bg-white/[0.05] hover:bg-white/[0.1] text-[#B6ABA0] border border-white/10'
        }">${b.title}</button>`;
      })
      .join('');
  }

  // Contenedor de piel editorial
  const sheetWrap = document.getElementById('stage-sheet-wrapper');
  if (sheetWrap) {
    sheetWrap.classList.remove('skin-marfil', 'skin-sepia', 'skin-nocturna', 'skin-bosque');
    sheetWrap.classList.add(`skin-${state.stageSkin}`);
  }

  document.querySelectorAll('[data-stage-skin]').forEach((btn) => {
    const active = btn.getAttribute('data-stage-skin') === state.stageSkin;
    btn.classList.toggle('ring-2', active);
    btn.classList.toggle('ring-[#D86928]', active);
    btn.classList.toggle('scale-110', active);
  });

  document.getElementById('stage-chapter').textContent = book.chapter;
  document.getElementById('stage-title').textContent = book.title;
  document.getElementById('stage-author').textContent = `${book.author} · PDF ${book.sizeMB} MB`;

  const linesBox = document.getElementById('stage-lines-container');
  if (linesBox) {
    linesBox.style.fontSize = `${state.stageFontSize}px`;
    linesBox.classList.toggle('optical-focus-active', state.stageFocus);
    linesBox.innerHTML = book.lines
      .map(
        (line, idx) =>
          `<p onclick="clickStageLine(${idx})" class="optical-line ${idx === 0 ? 'literary-dropcap' : ''} ${
            idx === state.stageLineIdx ? 'is-spoken' : ''
          }">${line}</p>`
      )
      .join('');
  }

  const focusBtn = document.getElementById('stage-focus-btn');
  if (focusBtn) {
    focusBtn.textContent = state.stageFocus ? 'Foco Óptico: ON' : 'Foco Óptico: OFF';
    focusBtn.className = state.stageFocus
      ? 'px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#D86928] text-white transition cursor-pointer'
      : 'px-3 py-1.5 rounded-full text-[11px] font-medium border border-current opacity-75 transition cursor-pointer';
  }

  updateAudioIndicators();
}

function loadBookIntoStage(bookId, scrollAndPlay = false) {
  const book = books.find((b) => b.id === bookId);
  if (!book) return;
  if (state.isPlaying) stopSpeech();

  state.stageBookId = book.id;
  state.stageLineIdx = 0;
  state.stageSkin = book.skin;
  renderLiveStage();

  if (scrollAndPlay) {
    scrollToSection('atril-vivo');
    setTimeout(() => {
      startSpeech('stage');
    }, 620);
  }
}

function setStageSkin(skin, notify = true) {
  state.stageSkin = skin;
  renderLiveStage();
  if (notify) {
    const names = { marfil: 'Marfil Clásico', sepia: 'Sepia Pergamino', nocturna: 'Tinta Nocturna', bosque: 'Bosque Botánico' };
    showToast(`Piel editorial aplicada: ${names[skin]}.`);
  }
}

function changeStageFont(delta) {
  state.stageFontSize = Math.max(17, Math.min(28, state.stageFontSize + delta));
  renderLiveStage();
}

function toggleStageFocus() {
  state.stageFocus = !state.stageFocus;
  renderLiveStage();
}

function clickStageLine(idx) {
  state.stageLineIdx = idx;
  if (!state.stageFocus) state.stageFocus = true;
  renderLiveStage();
  startSpeech('stage');
}

/* --------------------------------------------------------------------------
   8. LECTOR SANTUARIO A PANTALLA COMPLETA (/lector/[id])
   -------------------------------------------------------------------------- */
function openFullscreenReader(bookId, startLine = 0, autoPlay = false) {
  const book = books.find((b) => b.id === bookId) || books[0];
  stopAutoTour(false);
  if (state.isPlaying) stopSpeech();

  state.readerOpen = true;
  state.readerBookId = book.id;
  state.readerLineIdx = Math.max(0, Math.min(book.lines.length - 1, startLine));
  state.readerSkin = book.skin;
  state.lastReading = { bookId: book.id, lineIndex: state.readerLineIdx };

  const modal = document.getElementById('fullscreen-reader');
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  renderFullscreenReader(false);
  if (autoPlay) {
    setTimeout(() => startSpeech('reader'), 260);
  }
}

function expandStageToFullscreen() {
  const wasPlaying = state.isPlaying && state.audioTarget === 'stage';
  openFullscreenReader(state.stageBookId, state.stageLineIdx, wasPlaying);
  state.readerSkin = state.stageSkin;
  renderFullscreenReader(false);
}

function closeFullscreenReader() {
  if (state.isPlaying && state.audioTarget === 'reader') stopSpeech();
  state.readerOpen = false;
  document.getElementById('fullscreen-reader').classList.add('hidden');
  document.body.style.overflow = '';
  if (state.view === 'workspace') renderWorkspace();
}

function renderFullscreenReader(scrollActiveIntoView = true) {
  const book = books.find((b) => b.id === state.readerBookId) || books[0];
  const view = document.getElementById('fullscreen-reader');
  view.classList.remove('skin-marfil', 'skin-sepia', 'skin-nocturna', 'skin-bosque');
  view.classList.add(`skin-${state.readerSkin}`);

  document.getElementById('fs-header-title').textContent = book.title;
  document.getElementById('fs-header-meta').textContent = `${book.author} · ${book.category} · PDF ${book.sizeMB} MB`;
  document.getElementById('fs-chapter').textContent = book.chapter;
  document.getElementById('fs-title').textContent = book.title;
  document.getElementById('fs-author').textContent = book.author;

  document.querySelectorAll('[data-fs-skin]').forEach((btn) => {
    const active = btn.getAttribute('data-fs-skin') === state.readerSkin;
    btn.classList.toggle('ring-2', active);
    btn.classList.toggle('ring-[#D86928]', active);
    btn.classList.toggle('scale-110', active);
  });

  const box = document.getElementById('fs-lines-container');
  box.style.fontSize = `${state.readerFontSize}px`;
  box.classList.toggle('optical-focus-active', state.readerFocus);
  box.innerHTML = book.lines
    .map(
      (line, idx) =>
        `<p id="fs-line-${idx}" onclick="clickReaderLine(${idx})" class="optical-line ${idx === 0 ? 'literary-dropcap' : ''} ${
          idx === state.readerLineIdx ? 'is-spoken' : ''
        }">${line}</p>`
    )
    .join('');

  const focusBtn = document.getElementById('fs-focus-btn');
  if (focusBtn) {
    focusBtn.textContent = state.readerFocus ? 'Foco Óptico: ON' : 'Foco Óptico: OFF';
  }

  if (scrollActiveIntoView) {
    const activeEl = document.getElementById(`fs-line-${state.readerLineIdx}`);
    if (activeEl) activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const pct = ((state.readerLineIdx + 1) / book.lines.length) * 100;
  document.getElementById('fs-top-progress').style.width = `${pct}%`;
  state.lastReading = { bookId: book.id, lineIndex: state.readerLineIdx };

  updateAudioIndicators();
}

function setReaderSkin(skin) {
  state.readerSkin = skin;
  renderFullscreenReader(false);
}

function changeReaderFont(delta) {
  state.readerFontSize = Math.max(17, Math.min(31, state.readerFontSize + delta));
  renderFullscreenReader(false);
}

function toggleReaderFocus() {
  state.readerFocus = !state.readerFocus;
  renderFullscreenReader(false);
}

function clickReaderLine(idx) {
  state.readerLineIdx = idx;
  if (!state.readerFocus) state.readerFocus = true;
  renderFullscreenReader(true);
  startSpeech('reader');
}

/* --------------------------------------------------------------------------
   9. MOTOR UNIFICADO DE AUDIOLIBRO SINCRONIZADO (WEB SPEECH + CADENCIA)
   -------------------------------------------------------------------------- */
let speechFallbackTimer = null;

function toggleAudioPlayback(target) {
  if (state.isPlaying && state.audioTarget === target) {
    stopSpeech();
  } else {
    startSpeech(target);
  }
}

function startSpeech(target) {
  stopSpeech();
  state.audioTarget = target;
  state.isPlaying = true;
  speakActiveLine();
}

function stopSpeech() {
  state.isPlaying = false;
  clearTimeout(speechFallbackTimer);
  try {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch (e) {}
  updateAudioIndicators();
}

function speakActiveLine() {
  if (!state.isPlaying) return;
  clearTimeout(speechFallbackTimer);
  try {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch (e) {}

  const isReader = state.audioTarget === 'reader';
  const bookId = isReader ? state.readerBookId : state.stageBookId;
  const book = books.find((b) => b.id === bookId) || books[0];
  const lineIdx = isReader ? state.readerLineIdx : state.stageLineIdx;

  if (isReader) {
    renderFullscreenReader(true);
  } else {
    renderLiveStage();
  }

  const text = book.lines[lineIdx] || '';
  const rate = state.speeds[state.speedIdx];
  const cadenceMs = Math.max(2400, (text.length * 60) / rate);

  if (state.useTTS && 'speechSynthesis' in window) {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'es-ES';
      u.rate = rate;

      let advanced = false;
      const done = () => {
        if (advanced || !state.isPlaying) return;
        advanced = true;
        advanceAudioLine();
      };
      u.onend = done;
      u.onerror = () => {
        speechFallbackTimer = setTimeout(done, cadenceMs);
      };
      window.speechSynthesis.speak(u);
      speechFallbackTimer = setTimeout(done, cadenceMs + 1600);
      updateAudioIndicators();
      return;
    } catch (e) {}
  }

  speechFallbackTimer = setTimeout(() => {
    if (state.isPlaying) advanceAudioLine();
  }, cadenceMs);
  updateAudioIndicators();
}

function advanceAudioLine() {
  const isReader = state.audioTarget === 'reader';
  const bookId = isReader ? state.readerBookId : state.stageBookId;
  const book = books.find((b) => b.id === bookId) || books[0];
  const cur = isReader ? state.readerLineIdx : state.stageLineIdx;

  if (cur < book.lines.length - 1) {
    if (isReader) state.readerLineIdx++;
    else state.stageLineIdx++;
    speakActiveLine();
  } else {
    stopSpeech();
    showToast('Capítulo finalizado. Podés elegir otra obra o volver a escuchar.', 'accent');
  }
}

function stepAudioLine(target, delta) {
  const isReader = target === 'reader';
  const book = books.find((b) => b.id === (isReader ? state.readerBookId : state.stageBookId)) || books[0];
  if (isReader) {
    state.readerLineIdx = Math.max(0, Math.min(book.lines.length - 1, state.readerLineIdx + delta));
    renderFullscreenReader(true);
  } else {
    state.stageLineIdx = Math.max(0, Math.min(book.lines.length - 1, state.stageLineIdx + delta));
    renderLiveStage();
  }
  if (state.isPlaying && state.audioTarget === target) speakActiveLine();
}

function cycleAudioSpeed() {
  state.speedIdx = (state.speedIdx + 1) % state.speeds.length;
  updateAudioIndicators();
  if (state.isPlaying) speakActiveLine();
}

function toggleVoiceMode() {
  state.useTTS = !state.useTTS;
  updateAudioIndicators();
  if (state.isPlaying) speakActiveLine();
  showToast(state.useTTS ? 'Narración por voz sintetizada activa.' : 'Modo lectura guiada en silencio activo.');
}

function updateAudioIndicators() {
  const stageBook = books.find((b) => b.id === state.stageBookId) || books[0];
  const readerBook = books.find((b) => b.id === state.readerBookId) || books[0];

  const stagePlaying = state.isPlaying && state.audioTarget === 'stage';
  const readerPlaying = state.isPlaying && state.audioTarget === 'reader';

  const stageBtn = document.getElementById('stage-play-btn');
  if (stageBtn) stageBtn.textContent = stagePlaying ? '⏸ Pausar' : '▶ Escuchar';

  const stageEq = document.getElementById('stage-eq');
  if (stageEq) stageEq.classList.toggle('is-paused', !stagePlaying);

  const stageCounter = document.getElementById('stage-line-counter');
  if (stageCounter) {
    stageCounter.textContent = `Renglón ${String(state.stageLineIdx + 1).padStart(2, '0')} / ${String(stageBook.lines.length).padStart(2, '0')}`;
  }

  const fsBtn = document.getElementById('fs-play-btn');
  if (fsBtn) fsBtn.textContent = readerPlaying ? '⏸ Pausar' : '▶ Escuchar';

  const fsEq = document.getElementById('fs-eq');
  if (fsEq) fsEq.classList.toggle('is-paused', !readerPlaying);

  const fsCounter = document.getElementById('fs-line-counter');
  if (fsCounter) {
    fsCounter.textContent = `Renglón ${String(state.readerLineIdx + 1).padStart(2, '0')} de ${String(readerBook.lines.length).padStart(2, '0')}`;
  }

  document.querySelectorAll('.speed-chip').forEach((el) => {
    el.textContent = `${state.speeds[state.speedIdx]}x`;
  });
  document.querySelectorAll('.voice-chip').forEach((el) => {
    el.textContent = state.useTTS ? 'Voz: ON' : 'Silencio';
  });
}

// Atajos de teclado en el Lector Pantalla Completa
window.addEventListener('keydown', (e) => {
  if (!state.readerOpen) return;
  if (e.key === 'Escape') {
    closeFullscreenReader();
  } else if (e.key === ' ') {
    e.preventDefault();
    toggleAudioPlayback('reader');
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
    e.preventDefault();
    stepAudioLine('reader', 1);
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
    e.preventDefault();
    stepAudioLine('reader', -1);
  } else if (e.key.toLowerCase() === 'f') {
    toggleReaderFocus();
  }
});

/* --------------------------------------------------------------------------
   10. ACORDEONES DE ARQUITECTURA & PREGUNTAS (#preguntas)
   -------------------------------------------------------------------------- */
function renderAccordions() {
  const box = document.getElementById('faq-accordion-list');
  if (!box) return;
  box.innerHTML = faqItems
    .map(
      (item, idx) => `
      <div id="faq-item-${idx}" class="arko-accordion-item border-b border-white/[0.11] ${idx === 0 ? 'is-open' : ''}">
        <button
          type="button"
          onclick="toggleAccordion(${idx})"
          class="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
        >
          <span class="font-editorial text-2xl sm:text-3xl text-[#F4EFE6] group-hover:text-white transition leading-snug">
            ${item.q}
          </span>
          <span class="arko-accordion-icon text-2xl font-light text-[#B6ABA0] shrink-0">+</span>
        </button>
        <div class="arko-accordion-content">
          <div class="arko-accordion-inner">
            <p class="pb-6 text-sm text-[#B6ABA0] leading-relaxed max-w-2xl">
              ${item.a}
            </p>
          </div>
        </div>
      </div>
    `
    )
    .join('');
}

function toggleAccordion(idx) {
  const el = document.getElementById(`faq-item-${idx}`);
  if (el) el.classList.toggle('is-open');
}

/* --------------------------------------------------------------------------
   11. MODAL DE INGESTA DE PDF PESADO (285 MB EN 20 BLOQUES + PREVIEW EN VIVO)
   -------------------------------------------------------------------------- */
let chunkTimer = null;

function openUploadModal() {
  if (state.role !== 'admin') {
    showToast('Permiso restringido: cambiá a "Rol: Admin" arriba a la derecha con un clic.', 'warn');
    return;
  }

  clearInterval(chunkTimer);
  state.uploadChunkDone = false;
  state.uploadSizeMB = 285;

  document.getElementById('upload-cat-select').innerHTML = categories
    .filter((c) => c.active)
    .map((c) => `<option value="${c.name}" class="bg-[#16120E]">${c.name}</option>`)
    .join('');

  document.getElementById('upload-file-title').textContent = 'Arrastrá tu archivo PDF o simulá un volumen ilustrado de 285 MB';
  document.getElementById('upload-chunk-panel').classList.add('hidden');
  document.getElementById('upload-input-title').value = '';
  document.getElementById('upload-input-author').value = '';

  const grid = document.getElementById('chunk-cells-grid');
  grid.innerHTML = Array.from({ length: 20 }, (_, i) => `<div id="chunk-cell-${i}" class="chunk-cell"></div>`).join('');

  setUploadSkin('marfil');
  updateUploadLivePreview();
  document.getElementById('upload-modal').classList.remove('hidden');
}

function closeUploadModal() {
  clearInterval(chunkTimer);
  document.getElementById('upload-modal').classList.add('hidden');
}

function handleRealFileInput(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  state.uploadSizeMB = Math.max(18, Math.round(file.size / (1024 * 1024)));
  const cleanName = file.name.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ');
  document.getElementById('upload-input-title').value = cleanName;
  document.getElementById('upload-file-title').textContent = `${file.name} · ${state.uploadSizeMB} MB`;
  updateUploadLivePreview();
  startChunkAnimation(state.uploadSizeMB);
}

function triggerSimulatedHeavyPDF() {
  state.uploadSizeMB = 285;
  document.getElementById('upload-file-title').textContent = 'Monografia_Luz_Mediterranea_Edicion_Arte.pdf · 285 MB';
  if (!document.getElementById('upload-input-title').value.trim()) {
    document.getElementById('upload-input-title').value = 'Poética de la Luz Mediterránea';
  }
  if (!document.getElementById('upload-input-author').value.trim()) {
    document.getElementById('upload-input-author').value = 'Valeria Montalvo';
  }
  updateUploadLivePreview();
  startChunkAnimation(285);
}

function startChunkAnimation(sizeMB) {
  clearInterval(chunkTimer);
  document.getElementById('upload-chunk-panel').classList.remove('hidden');
  for (let i = 0; i < 20; i++) {
    document.getElementById(`chunk-cell-${i}`)?.classList.remove('is-done');
  }

  let step = 0;
  const statusEl = document.getElementById('upload-chunk-status');
  const pctEl = document.getElementById('upload-chunk-pct');

  chunkTimer = setInterval(() => {
    if (step < 20) {
      document.getElementById(`chunk-cell-${step}`)?.classList.add('is-done');
      step++;
      const pct = Math.round((step / 20) * 100);
      pctEl.textContent = `${pct}%`;
      if (step < 14) {
        statusEl.textContent = `Transmitiendo bloque ${step}/20 (${sizeMB} MB)...`;
      } else if (step < 20) {
        statusEl.textContent = 'Tokenizando capítulos y renglones para foco óptico...';
      } else {
        state.uploadChunkDone = true;
        statusEl.textContent = `✓ ${sizeMB} MB verificados · 14 capítulos listos para lectura inmediata`;
        clearInterval(chunkTimer);
      }
    }
  }, 95);
}

function setUploadSkin(skin) {
  state.uploadSkin = skin;
  document.querySelectorAll('[data-upload-skin]').forEach((btn) => {
    const active = btn.getAttribute('data-upload-skin') === skin;
    btn.className = active
      ? 'px-3 py-2.5 rounded-xl border text-left text-xs transition cursor-pointer bg-[#D86928]/15 border-[#D86928] text-[#F4EFE6]'
      : 'px-3 py-2.5 rounded-xl border text-left text-xs transition cursor-pointer bg-white/[0.03] border-white/10 text-[#B6ABA0] hover:border-white/25';
  });

  const box = document.getElementById('upload-preview-sheet');
  box.classList.remove('skin-marfil', 'skin-sepia', 'skin-nocturna', 'skin-bosque');
  box.classList.add(`skin-${skin}`);
}

function updateUploadLivePreview() {
  const title = document.getElementById('upload-input-title').value.trim() || 'Poética de la Luz Mediterránea';
  const author = document.getElementById('upload-input-author').value.trim() || 'Valeria Montalvo';
  document.getElementById('upload-prev-title').textContent = title;
  document.getElementById('upload-prev-author').textContent = author;
}

function publishUploadedBook() {
  const title = document.getElementById('upload-input-title').value.trim();
  const author = document.getElementById('upload-input-author').value.trim() || 'Autor Invitado';
  const category = document.getElementById('upload-cat-select').value || 'Arquitectura';

  if (!title) {
    showToast('Escribí un título o pulsá "Simular PDF de 285 MB".', 'warn');
    return;
  }

  const newBook = {
    id: Date.now(),
    title,
    author,
    category,
    pages: 364,
    sizeMB: state.uploadSizeMB,
    duration: '7h 50m',
    reads: 1,
    skin: state.uploadSkin,
    sceneIndex: 2,
    spineBg: 'from-[#281E16] via-[#18120D] to-[#0D0A07]',
    accent: '#D86928',
    createdAt: books.length + 20,
    subtitle: `Edición digital recién maquetada a partir de volumen PDF de ${state.uploadSizeMB} MB`,
    chapter: 'CAPÍTULO I · EDICIÓN RECIÉN INCORPORADA',
    lines: [
      `Esta edición de «${title}» ha sido procesada por fragmentos desde su archivo original de ${state.uploadSizeMB} MB sin tiempos de espera.`,
      'Cada oración fue calibrada con márgenes editoriales y letra capitular para preservar el reposo visual de un libro impreso.',
      'Al activar el motor de audiolibro inferior, la luz cálida acompaña la lectura renglón por renglón mientras el resto descansa.',
      'Podés alternar entre cualquiera de las cuatro pieles literarias en vivo desde la barra superior.'
    ],
  };

  books.unshift(newBook);
  state.activeCategory = 'Todas';
  closeUploadModal();
  renderLandingCatalog();
  if (state.view === 'workspace') renderWorkspace();

  showToast(`«${title}» publicado y maquetado con éxito.`, 'accent');
  setTimeout(() => openFullscreenReader(newBook.id, 0), 320);
}

/* --------------------------------------------------------------------------
   12. MODAL NUEVA CATEGORÍA RÁPIDA
   -------------------------------------------------------------------------- */
function openNewCategoryModal() {
  if (state.role !== 'admin') {
    showToast('Solo el Rol Admin puede crear nuevas disciplinas.', 'warn');
    return;
  }
  document.getElementById('quick-cat-input').value = '';
  document.getElementById('category-modal').classList.remove('hidden');
  document.getElementById('quick-cat-input').focus();
}

function closeNewCategoryModal() {
  document.getElementById('category-modal').classList.add('hidden');
}

function confirmNewCategory() {
  const name = document.getElementById('quick-cat-input').value.trim();
  if (!name) return;
  if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
    showToast('Esa disciplina ya existe en el catálogo.', 'warn');
    return;
  }
  categories.push({ id: Date.now(), name, active: true });
  state.activeCategory = name;
  closeNewCategoryModal();
  renderLandingCatalog();
  if (state.view === 'workspace') renderWorkspace();
  showToast(`Disciplina «${name}» añadida al acervo.`, 'accent');
}

/* --------------------------------------------------------------------------
   13. ESPACIO INTERNO COMPLETO (/biblioteca — INICIO, CATÁLOGO, CATEGORÍAS, USUARIOS)
   -------------------------------------------------------------------------- */
function switchWorkspaceTab(tab) {
  if (tab === 'usuarios' && state.role !== 'admin') tab = 'inicio';
  state.workspaceTab = tab;
  renderWorkspace();
}

function renderWorkspace() {
  const isAdmin = state.role === 'admin';
  document.getElementById('ws-user-name').textContent = state.user.name;
  document.getElementById('ws-user-email').textContent = state.user.email;
  document.getElementById('ws-role-pill').textContent = isAdmin ? 'Administrador' : 'Lector';

  const tabs = [
    { id: 'inicio', label: 'Mi Santuario' },
    { id: 'catalogo', label: 'Acervo Completo' },
    { id: 'categorias', label: 'Disciplinas' },
  ];
  if (isAdmin) {
    tabs.push({ id: 'usuarios', label: 'Usuarios y Roles' });
  }

  const navHTML = tabs
    .map((t) => {
      const active = state.workspaceTab === t.id;
      return `<button type="button" onclick="switchWorkspaceTab('${t.id}')" class="w-full px-4 py-2.5 rounded-xl text-left text-xs font-medium transition cursor-pointer flex items-center justify-between ${
        active
          ? 'bg-[#D86928] text-white font-semibold shadow-lg shadow-[#D86928]/20'
          : 'text-[#B6ABA0] hover:bg-white/[0.06] hover:text-[#F4EFE6]'
      }"><span>${t.label}</span>${active ? '<span>•</span>' : ''}</button>`;
    })
    .join('');

  document.getElementById('ws-sidebar-nav').innerHTML = navHTML;
  document.getElementById('ws-mobile-tabs').innerHTML = tabs
    .map((t) => {
      const active = state.workspaceTab === t.id;
      return `<button type="button" onclick="switchWorkspaceTab('${t.id}')" class="px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap cursor-pointer ${
        active ? 'bg-[#D86928] text-white font-semibold' : 'bg-white/[0.05] text-[#B6ABA0]'
      }">${t.label}</button>`;
    })
    .join('');

  document.getElementById('ws-upload-btn').classList.toggle('hidden', !isAdmin);

  // Mostrar pestaña activa
  ['inicio', 'catalogo', 'categorias', 'usuarios'].forEach((id) => {
    document.getElementById(`ws-tab-${id}`)?.classList.toggle('hidden', state.workspaceTab !== id);
  });

  if (state.workspaceTab === 'inicio') renderWorkspaceInicio();
  if (state.workspaceTab === 'catalogo') renderWorkspaceCatalogo();
  if (state.workspaceTab === 'categorias') renderWorkspaceCategorias();
  if (state.workspaceTab === 'usuarios') renderWorkspaceUsuarios();
}

function renderWorkspaceInicio() {
  const isAdmin = state.role === 'admin';
  document.getElementById('ws-greeting').textContent = `Buenas noches, ${state.user.name.split(' ')[0]}`;

  const lastBook = books.find((b) => b.id === state.lastReading.bookId) || books[0];
  const lineNum = Math.min(state.lastReading.lineIndex + 1, lastBook.lines.length);
  const pct = Math.round((lineNum / lastBook.lines.length) * 100);
  const sceneImg = getSceneImage(lastBook.sceneIndex);

  document.getElementById('ws-continue-card').innerHTML = `
    <div class="md:col-span-5 rounded-2xl overflow-hidden aspect-[16/10] relative border border-white/10">
      <img src="${sceneImg}" alt="${lastBook.title}" class="w-full h-full object-cover" />
      <div class="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent"></div>
      <span class="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-black/70 backdrop-blur-md text-[10px] uppercase tracking-widest text-[#E5A962]">
        ${lastBook.category}
      </span>
    </div>
    <div class="md:col-span-7 space-y-3.5">
      <span class="text-[10px] uppercase tracking-[0.22em] text-[#D86928] font-semibold">Lectura en curso · ${pct}%</span>
      <h2 class="font-editorial text-3xl sm:text-4xl text-[#F4EFE6] leading-tight">${lastBook.title}</h2>
      <p class="text-xs text-[#B6ABA0]">${lastBook.author} · PDF ${lastBook.sizeMB} MB · Audio ${lastBook.duration}</p>
      <div class="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div class="h-full bg-gradient-to-r from-[#D86928] to-[#E5A962]" style="width:${pct}%"></div>
      </div>
      <div class="pt-1 flex flex-wrap gap-2.5">
        <button type="button" onclick="openFullscreenReader(${lastBook.id}, ${lineNum - 1}, false)" class="px-5 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition cursor-pointer">
          Retomar en renglón ${lineNum} ↗
        </button>
        <button type="button" onclick="openFullscreenReader(${lastBook.id}, ${lineNum - 1}, true)" class="px-4 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[#F4EFE6] text-xs font-medium transition cursor-pointer">
          ▶ Reanudar con voz
        </button>
      </div>
    </div>
  `;

  const kpiBox = document.getElementById('ws-admin-kpis');
  kpiBox.classList.toggle('hidden', !isAdmin);
  if (isAdmin) {
    const totalGB = (books.reduce((acc, b) => acc + b.sizeMB, 0) / 1024).toFixed(2);
    document.getElementById('ws-kpi-books').textContent = books.length;
    document.getElementById('ws-kpi-cats').textContent = categories.filter((c) => c.active).length;
    document.getElementById('ws-kpi-users').textContent = users.filter((u) => u.active).length;
    document.getElementById('ws-kpi-storage').textContent = `${totalGB} GB`;
  }

  document.getElementById('ws-recent-grid').innerHTML = books
    .slice(0, 3)
    .map((b) => renderTactileBookCard(b))
    .join('');
}

function renderWorkspaceCatalogo() {
  const q = document.getElementById('ws-search')?.value || '';
  const sort = document.getElementById('ws-sort')?.value || 'recent';
  const list = getFilteredBooks(q, 'Todas', sort);
  document.getElementById('ws-catalog-grid').innerHTML = list.map((b) => renderTactileBookCard(b)).join('');
}

function renderWorkspaceCategorias() {
  const isAdmin = state.role === 'admin';
  document.getElementById('ws-cat-create-bar').classList.toggle('hidden', !isAdmin);

  document.getElementById('ws-categories-grid').innerHTML = categories
    .map((c) => {
      const count = books.filter((b) => b.category === c.name).length;
      return `
        <div class="rounded-2xl bg-[#16120E] border border-white/[0.08] p-5 flex items-center justify-between gap-4">
          <div>
            <h3 class="font-editorial text-2xl text-[#F4EFE6]">${c.name}</h3>
            <p class="text-xs text-[#857B70] mt-0.5">${count} ${count === 1 ? 'volumen' : 'volúmenes'} · ${c.active ? 'Activa' : 'Oculta'}</p>
          </div>
          ${
            isAdmin
              ? `<button type="button" onclick="toggleWsCategory(${c.id})" class="px-3.5 py-1.5 rounded-full text-xs border transition cursor-pointer ${
                  c.active
                    ? 'border-white/15 text-[#B6ABA0] hover:text-white'
                    : 'border-[#D86928] text-[#D86928] bg-[#D86928]/10'
                }">${c.active ? 'Ocultar' : 'Activar'}</button>`
              : `<button type="button" onclick="switchWorkspaceTab('catalogo')" class="text-xs text-[#D86928] font-semibold cursor-pointer">Ver obras →</button>`
          }
        </div>
      `;
    })
    .join('');
}

function createWsCategory() {
  const inp = document.getElementById('ws-new-cat-input');
  const val = inp.value.trim();
  if (!val) return;
  if (categories.some((c) => c.name.toLowerCase() === val.toLowerCase())) {
    showToast('Esa disciplina ya existe.', 'warn');
    return;
  }
  categories.push({ id: Date.now(), name: val, active: true });
  inp.value = '';
  renderWorkspaceCategorias();
  renderLandingCatalog();
  showToast(`Disciplina «${val}» creada.`, 'accent');
}

function toggleWsCategory(id) {
  const c = categories.find((x) => x.id === id);
  if (!c) return;
  c.active = !c.active;
  renderWorkspaceCategorias();
  renderLandingCatalog();
  showToast(`Disciplina «${c.name}» ${c.active ? 'activada' : 'ocultada'}.`);
}

function renderWorkspaceUsuarios() {
  document.getElementById('ws-users-tbody').innerHTML = users
    .map(
      (u) => `
      <tr class="border-b border-white/[0.07] hover:bg-white/[0.02]">
        <td class="py-4 px-5 font-medium text-[#F4EFE6]">${u.name}</td>
        <td class="py-4 px-5 text-[#9A8F82]">${u.email}</td>
        <td class="py-4 px-5">
          <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${
            u.role === 'admin' ? 'bg-[#D86928]/20 text-[#E78B52]' : 'bg-white/[0.07] text-[#B6ABA0]'
          }">${u.role === 'admin' ? 'Admin' : 'Lector'}</span>
        </td>
        <td class="py-4 px-5 text-xs ${u.active ? 'text-emerald-400' : 'text-[#857B70]'}">${u.active ? '● Activo' : '○ Suspendido'}</td>
        <td class="py-4 px-5 text-right space-x-2">
          <button type="button" onclick="toggleWsUserRole(${u.id})" class="px-3 py-1 rounded-full border border-white/15 text-xs text-[#F4EFE6] hover:bg-white/10 cursor-pointer">Alternar rol</button>
          <button type="button" onclick="toggleWsUserStatus(${u.id})" class="px-3 py-1 rounded-full border border-white/15 text-xs text-[#B6ABA0] hover:bg-white/10 cursor-pointer">${u.active ? 'Suspender' : 'Activar'}</button>
        </td>
      </tr>
    `
    )
    .join('');
}

function toggleWsUserRole(id) {
  const u = users.find((x) => x.id === id);
  if (!u) return;
  u.role = u.role === 'admin' ? 'lector' : 'admin';
  renderWorkspaceUsuarios();
  showToast(`Rol de ${u.name} actualizado a ${u.role === 'admin' ? 'Administrador' : 'Lector'}.`);
}

function toggleWsUserStatus(id) {
  const u = users.find((x) => x.id === id);
  if (!u) return;
  u.active = !u.active;
  renderWorkspaceUsuarios();
  showToast(`Cuenta de ${u.name} ${u.active ? 'reactivada' : 'suspendida'}.`);
}

/* --------------------------------------------------------------------------
   14. ARRANQUE INICIAL
   -------------------------------------------------------------------------- */
window.addEventListener('DOMContentLoaded', () => {
  syncRoleBadges();
  updateAmbienceButtons();
  renderLandingCatalog();
  renderLiveStage();
  renderAccordions();
  initSpatialExperience();
});
