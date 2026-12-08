import 'dotenv/config';
import { eq, sql } from 'drizzle-orm';
import { db, libros, usuarios, type PielLiteraria } from './index';
import type { AuthUser } from '@/lib/auth';
import { nowIso } from '@/lib/format';
import { hashPassword } from '@/services/auth.service';
import {
  actualizarUsuario,
  crearUsuario,
} from '@/services/usuarios.service';
import {
  crearDisciplina,
  listarDisciplinas,
} from '@/services/disciplinas.service';
import { crearLibroEditorialConCapitulos } from '@/services/ingesta.service';
import { guardarProgresoLibro } from '@/services/progreso.service';
import { crearNotaEnLibro } from '@/services/notas.service';

interface SeedBookDef {
  titulo: string;
  autor: string;
  disciplina: string;
  paginas: number;
  tamanoMb: number;
  duracionTexto: string;
  lecturas: number;
  pielPredeterminada: PielLiteraria;
  escenaIndex: number;
  colorLomo: string;
  colorAcento: string;
  subtitulo: string;
  capitulos: Array<{ capituloTitulo: string; renglones: string[] }>;
}

const SEED_BOOKS: SeedBookDef[] = [
  {
    titulo: 'La Geometría del Silencio',
    autor: 'Clara Valenzuela',
    disciplina: 'Arquitectura',
    paginas: 412,
    tamanoMb: 185,
    duracionTexto: '7h 20m',
    lecturas: 1420,
    pielPredeterminada: 'marfil',
    escenaIndex: 0,
    colorLomo: 'from-[#231C15] via-[#17120E] to-[#0E0B08]',
    colorAcento: '#E5A962',
    subtitulo:
      'Bóvedas de cal, luz oblicua y proporción acústica en espacios de lectura',
    capitulos: [
      {
        capituloTitulo: 'CAPÍTULO I · EL ESPACIO QUE RESPIRA',
        renglones: [
          'Toda arquitectura perdurable comienza mucho antes de trazar la primera línea sobre el papel.',
          'Nace en la escucha atenta del silencio que habita un muro de piedra caliza al caer la tarde.',
          'Cuando la luz cálida de un aplique roza la curva de yeso artesanal, la sala deja de ser materia inerte para volverse refugio.',
          'Las grandes bibliotecas nos recuerdan una verdad serena: el vacío bien proporcionado protege la claridad de la mente.',
          'En la lectura pausada, la penumbra alrededor del libro dialoga íntimamente con la cadencia de cada frase.',
          'Por eso diseñar una página —sea de algodón o de luz digital— exige el mismo rigor que afinar una cámara acústica.',
        ],
      },
      {
        capituloTitulo: 'CAPÍTULO II · LA CURVA DE LA LUZ OBLICUA',
        renglones: [
          'En los claustros mediterráneos el arquitecto no dibuja ventanas, sino instrumentos para templar el mediodía.',
          'Una pared encalada devuelve la claridad sin herir la retina, igual que un pliego marfil bien calibrado.',
          'Cuando el ojo descansa en la penumbra periférica, el pensamiento puede demorarse en una sola oración sin fatiga.',
        ],
      },
    ],
  },
  {
    titulo: 'Mentes Sintéticas y Lenguaje',
    autor: 'Dr. Mateo Salgado',
    disciplina: 'Inteligencia Artificial',
    paginas: 528,
    tamanoMb: 214,
    duracionTexto: '9h 15m',
    lecturas: 1890,
    pielPredeterminada: 'nocturna',
    escenaIndex: 1,
    colorLomo: 'from-[#1D1B18] via-[#13110F] to-[#0B0908]',
    colorAcento: '#D86928',
    subtitulo:
      'Geometría semántica, voz neuronal e interfaces silenciosas para el pensamiento',
    capitulos: [
      {
        capituloTitulo: 'CAPÍTULO III · CARTOGRAFÍA DEL SIGNIFICADO',
        renglones: [
          'Nunca en la historia de la técnica una herramienta había navegado el océano del lenguaje humano con tanta naturalidad.',
          'Los modelos contemporáneos no memorizan diccionarios rígidos; tejen constelaciones donde cada idea orbita cerca de sus afinidades.',
          'Sin embargo, comprender la sintaxis no equivale todavía al asombro íntimo de quien subraya un párrafo a medianoche.',
          'El verdadero oficio tecnológico consiste en volverse invisible: iluminar el renglón preciso mientras una voz serena acompaña tu atención.',
          'Así el futuro de la lectura no será frío ni estridente, sino profundamente editorial, cálido y humano.',
        ],
      },
    ],
  },
  {
    titulo: 'Tratado de la Tipografía Viva',
    autor: 'Elena K. Bresson',
    disciplina: 'Diseño Editorial',
    paginas: 340,
    tamanoMb: 268,
    duracionTexto: '6h 05m',
    lecturas: 1150,
    pielPredeterminada: 'sepia',
    escenaIndex: 2,
    colorLomo: 'from-[#2C2016] via-[#1C140E] to-[#100B08]',
    colorAcento: '#E2B070',
    subtitulo:
      'Punzones renacentistas, proporción áurea y descanso ocular en pantallas modernas',
    capitulos: [
      {
        capituloTitulo: 'CAPÍTULO II · EL RITMO DE LA PÁGINA',
        renglones: [
          'Una buena tipografía es como una copa de cristal fino: su virtud suprema es dejar brillar el contenido sin reclamar protagonismo.',
          'Desde los talleres de Garamond hasta las pantallas actuales, la mirada humana busca siempre el mismo equilibrio entre margen y tinta.',
          'La letra capitular al abrir un capítulo actúa como un umbral ceremonial que nos invita a desacelerar el pulso del día.',
          'Si el interlineado se estrecha, la lectura agota; si respira con nobleza, las ideas fluyen sin esfuerzo durante horas.',
          'Maquetar automáticamente un PDF pesado en cuatro pieles literarias devuelve a cada documento la dignidad de una edición numerada.',
        ],
      },
    ],
  },
  {
    titulo: 'Cartas desde el Jardín de Invierno',
    autor: 'Julián Santoro',
    disciplina: 'Literatura',
    paginas: 276,
    tamanoMb: 94,
    duracionTexto: '5h 10m',
    lecturas: 980,
    pielPredeterminada: 'bosque',
    escenaIndex: 3,
    colorLomo: 'from-[#16221B] via-[#101813] to-[#090E0B]',
    colorAcento: '#D6AE58',
    subtitulo:
      'Epistolario íntimo sobre la memoria, los viajes lentos y los libros subrayados',
    capitulos: [
      {
        capituloTitulo: 'CARTA IV · SOBRE LA MEMORIA DE LOS LIBROS',
        renglones: [
          'Esta tarde la lluvia fina dibujó vetas translúcidas sobre los cristales del estudio mientras encendía la lámpara de bronce.',
          'Entre las páginas de un viejo atlas apareció aquella nota escrita en Lisboa hace exactamente siete otoños.',
          'Es admirable cómo los libros custodian no solo lo que sus autores pensaron, sino la temperatura exacta de la habitación donde los leímos.',
          'A veces basta escuchar un solo renglón en voz alta para recobrar el rumor lejano de una cafetería o de un tren nocturno.',
          'Por eso toda biblioteca bien cuidada es, en secreto, una arquitectura del tiempo.',
        ],
      },
    ],
  },
  {
    titulo: 'Ética de la Atención Plena',
    autor: 'Sofía Alarcón',
    disciplina: 'Filosofía',
    paginas: 388,
    tamanoMb: 142,
    duracionTexto: '6h 50m',
    lecturas: 1640,
    pielPredeterminada: 'marfil',
    escenaIndex: 4,
    colorLomo: 'from-[#251E1A] via-[#181310] to-[#0E0B09]',
    colorAcento: '#D86928',
    subtitulo:
      'Filosofía práctica contra la fragmentación visual y el ruido digital perpetuo',
    capitulos: [
      {
        capituloTitulo: 'CAPÍTULO I · EL RECURSO MÁS ESCASO',
        renglones: [
          'Sostener la atención sin prisa es hoy la forma más lúcida y generosa de presencia que podemos ofrecer.',
          'Frente a interfaces diseñadas para dispersar la mirada cada tres segundos, una página limpia es un acto de hospitalidad.',
          'Cuando difuminamos suavemente la periferia e iluminamos una sola oración, el pensamiento recupera su cadencia honda.',
          'Comprender de verdad exige silencio visual, materias nobles y el placer de avanzar sin tedio.',
        ],
      },
    ],
  },
  {
    titulo: 'Atlas de Bibliotecas Perdidas',
    autor: 'H. R. Lindqvist',
    disciplina: 'Historia',
    paginas: 610,
    tamanoMb: 312,
    duracionTexto: '11h 40m',
    lecturas: 870,
    pielPredeterminada: 'sepia',
    escenaIndex: 1,
    colorLomo: 'from-[#292115] via-[#19140C] to-[#0D0A06]',
    colorAcento: '#E5A962',
    subtitulo:
      'De los claustros mediterráneos a los archivos digitales de preservación continua',
    capitulos: [
      {
        capituloTitulo: 'PRÓLOGO · BÓVEDAS DE LA PALABRA',
        renglones: [
          'Desde Alejandría hasta los gabinetes de lectura del Eixample, cada época imaginó un santuario distinto para resguardar su saber.',
          'Los antiguos constructores sabían que la madera de nogal, la piedra porosa y la luz indirecta invitan al recogimiento inmediato.',
          'Hoy unimos esa tradición material con motores capaces de procesar volúmenes colosales en fracciones de segundo.',
          'La promesa permanece intacta: abrir un libro y sentir que el mundo exterior puede esperar.',
        ],
      },
    ],
  },
];

async function ensureBootstrapAdmin(): Promise<AuthUser> {
  const email = 'laura@biblioteca.personal';
  const [existing] = await db
    .select()
    .from(usuarios)
    .where(sql`lower(${usuarios.email}) = ${email}`)
    .limit(1);

  if (existing) {
    return {
      id: existing.id,
      email: existing.email,
      nombre: existing.nombre,
      rol: existing.rol,
      activo: existing.activo,
      ultimoAccesoEn: existing.ultimoAccesoEn,
      creadoEn: existing.creadoEn,
    };
  }

  const now = nowIso();
  const passwordHash = await hashPassword('BibliotecaAdmin2026!');
  const [created] = await db
    .insert(usuarios)
    .values({
      email,
      nombre: 'Laura Méndez',
      passwordHash,
      rol: 'admin',
      activo: true,
      ultimoAccesoEn: now,
      creadoEn: now,
    })
    .returning();

  return {
    id: created.id,
    email: created.email,
    nombre: created.nombre,
    rol: created.rol,
    activo: created.activo,
    ultimoAccesoEn: created.ultimoAccesoEn,
    creadoEn: created.creadoEn,
  };
}

async function ensureUserViaService(
  admin: AuthUser,
  spec: {
    email: string;
    nombre: string;
    password: string;
    rol: 'admin' | 'lector';
    activo: boolean;
  }
): Promise<AuthUser> {
  const [existing] = await db
    .select()
    .from(usuarios)
    .where(sql`lower(${usuarios.email}) = ${spec.email.toLowerCase()}`)
    .limit(1);

  if (existing) {
    return {
      id: existing.id,
      email: existing.email,
      nombre: existing.nombre,
      rol: existing.rol,
      activo: existing.activo,
      ultimoAccesoEn: existing.ultimoAccesoEn,
      creadoEn: existing.creadoEn,
    };
  }

  const { usuario } = await crearUsuario(admin, {
    nombre: spec.nombre,
    email: spec.email,
    rol: spec.rol,
    passwordTemporal: spec.password,
  });

  if (!spec.activo) {
    const updated = await actualizarUsuario(admin, usuario.id, { activo: false });
    return updated;
  }

  return usuario;
}

async function runSeed() {
  console.log('[Biblioteca Personal] Iniciando seed idempotente mediante servicios...');

  // 1. Administrador inicial + 3 usuarios del mockup
  const laura = await ensureBootstrapAdmin();
  const pablo = await ensureUserViaService(laura, {
    email: 'pablo@biblioteca.personal',
    nombre: 'Pablo Ruiz',
    password: 'BibliotecaLector2026!',
    rol: 'lector',
    activo: true,
  });
  await ensureUserViaService(laura, {
    email: 'sofia@biblioteca.personal',
    nombre: 'Sofía Alarcón',
    password: 'BibliotecaLector2026!',
    rol: 'lector',
    activo: true,
  });
  await ensureUserViaService(laura, {
    email: 'martin@biblioteca.personal',
    nombre: 'Martín Herrera',
    password: 'BibliotecaLector2026!',
    rol: 'lector',
    activo: false,
  });

  // 2. Disciplinas (6)
  const discNames = [
    'Arquitectura',
    'Inteligencia Artificial',
    'Diseño Editorial',
    'Literatura',
    'Filosofía',
    'Historia',
  ];
  const existingDiscs = await listarDisciplinas();
  const discMap = new Map<string, number>();
  for (const d of existingDiscs) {
    discMap.set(d.nombre.toLowerCase(), d.id);
  }
  for (const name of discNames) {
    if (!discMap.has(name.toLowerCase())) {
      const created = await crearDisciplina(laura, { nombre: name });
      discMap.set(created.nombre.toLowerCase(), created.id);
    }
  }

  // 3. Obras editoriales (6 fieles a ./mockup/app.js)
  let firstBookId: number | null = null;
  for (const b of SEED_BOOKS) {
    const [existingBook] = await db
      .select({ id: libros.id })
      .from(libros)
      .where(eq(libros.titulo, b.titulo))
      .limit(1);

    if (existingBook) {
      if (b.titulo === 'La Geometría del Silencio') firstBookId = existingBook.id;
      continue;
    }

    const disciplinaId = discMap.get(b.disciplina.toLowerCase())!;
    const created = await crearLibroEditorialConCapitulos(laura, {
      titulo: b.titulo,
      autor: b.autor,
      subtitulo: b.subtitulo,
      disciplinaId,
      paginas: b.paginas,
      tamanoMb: b.tamanoMb,
      duracionTexto: b.duracionTexto,
      lecturas: b.lecturas,
      pielPredeterminada: b.pielPredeterminada,
      escenaIndex: b.escenaIndex,
      colorLomo: b.colorLomo,
      colorAcento: b.colorAcento,
      capitulos: b.capitulos,
    });
    if (b.titulo === 'La Geometría del Silencio') firstBookId = created.id;
  }

  // 4. Progreso inicial (renglón 3 -> index 2) y 2 Notas CR-01 de ejemplo
  if (firstBookId) {
    await guardarProgresoLibro(laura, firstBookId, {
      capituloIndex: 0,
      renglonIndex: 2,
      pielPreferida: 'marfil',
      tamanoFuente: 23,
    });
    await guardarProgresoLibro(pablo, firstBookId, {
      capituloIndex: 0,
      renglonIndex: 2,
      pielPreferida: 'sepia',
      tamanoFuente: 23,
    });

    await crearNotaEnLibro(laura, firstBookId, {
      capituloIndex: 0,
      renglonIndex: 2,
      contenido:
        'Idea central para el diseño de la sala principal: la luz cálida sobre yeso convierte el espacio en refugio lector.',
      esMarcador: true,
    });
    await crearNotaEnLibro(laura, firstBookId, {
      capituloIndex: 0,
      renglonIndex: 5,
      contenido:
        'Cita impecable sobre la analogía entre la página editorial y una cámara acústica.',
      esMarcador: true,
    });
    await crearNotaEnLibro(pablo, firstBookId, {
      capituloIndex: 0,
      renglonIndex: 3,
      contenido: 'Subrayado personal: el vacío bien proporcionado protege la claridad.',
      esMarcador: true,
    });
  }

  console.log('[Biblioteca Personal] Seed completado exitosamente (4 usuarios, 6 disciplinas, 6 obras, progreso y notas CR-01).');
}

runSeed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Biblioteca Personal] Error en seed:', err);
    process.exit(1);
  });
