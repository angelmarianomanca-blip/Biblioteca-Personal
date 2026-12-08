import {
  sqliteTable,
  integer,
  text,
  real,
  uniqueIndex,
  index,
} from 'drizzle-orm/sqlite-core';

export type RolUsuario = 'admin' | 'lector';
export type PielLiteraria = 'marfil' | 'sepia' | 'nocturna' | 'bosque';
export type EstadoSubida = 'en_curso' | 'ensamblado' | 'publicado' | 'fallido';

/**
 * Plantilla editorial: tipo semántico de cada bloque detectado en el PDF leído.
 */
export type TipoBloque =
  | 'titulo'
  | 'subtitulo'
  | 'parrafo'
  | 'cita'
  | 'ejemplo'
  | 'practica'
  | 'comentario'
  | 'nota'
  | 'definicion'
  | 'lista'
  | 'oracion';

export const usuarios = sqliteTable('usuarios', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  nombre: text('nombre').notNull(),
  passwordHash: text('password_hash').notNull(),
  rol: text('rol').$type<RolUsuario>().notNull().default('lector'),
  activo: integer('activo', { mode: 'boolean' }).notNull().default(true),
  ultimoAccesoEn: text('ultimo_acceso_en'),
  creadoEn: text('creado_en').notNull(),
});

export const tokensRecuperacion = sqliteTable(
  'tokens_recuperacion',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    codigo: text('codigo').notNull(),
    expiraEn: text('expira_en').notNull(),
    usado: integer('usado', { mode: 'boolean' }).notNull().default(false),
    creadoEn: text('creado_en').notNull(),
  },
  (table) => [index('idx_tokens_rec_usuario').on(table.usuarioId)]
);

export const disciplinas = sqliteTable(
  'disciplinas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id').references(() => usuarios.id, {
      onDelete: 'cascade',
    }),
    nombre: text('nombre').notNull(),
    slug: text('slug').notNull(),
    activa: integer('activa', { mode: 'boolean' }).notNull().default(true),
    creadoEn: text('creado_en').notNull(),
  },
  (table) => [
    uniqueIndex('uq_disciplina_usuario_slug').on(table.usuarioId, table.slug),
    index('idx_disciplinas_usuario').on(table.usuarioId),
  ]
);

export const libros = sqliteTable(
  'libros',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    titulo: text('titulo').notNull(),
    autor: text('autor').notNull(),
    subtitulo: text('subtitulo').notNull().default(''),
    disciplinaId: integer('disciplina_id')
      .notNull()
      .references(() => disciplinas.id),
    paginas: integer('paginas').notNull().default(1),
    tamanoMb: real('tamano_mb').notNull().default(1),
    duracionTexto: text('duracion_texto').notNull().default('1h 00m'),
    lecturas: integer('lecturas').notNull().default(0),
    pielPredeterminada: text('piel_predeterminada')
      .$type<PielLiteraria>()
      .notNull()
      .default('marfil'),
    escenaIndex: integer('escena_index').notNull().default(0),
    colorLomo: text('color_lomo')
      .notNull()
      .default('from-[#231C15] via-[#17120E] to-[#0E0B08]'),
    colorAcento: text('color_acento').notNull().default('#E5A962'),
    archivoRuta: text('archivo_ruta'),
    activo: integer('activo', { mode: 'boolean' }).notNull().default(true),
    creadoPorId: integer('creado_por_id').references(() => usuarios.id),
    creadoEn: text('creado_en').notNull(),
  },
  (table) => [
    index('idx_libros_disciplina').on(table.disciplinaId),
    index('idx_libros_activo').on(table.activo),
    index('idx_libros_usuario').on(table.creadoPorId),
  ]
);

export const capitulosRenglones = sqliteTable(
  'capitulos_renglones',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    libroId: integer('libro_id')
      .notNull()
      .references(() => libros.id, { onDelete: 'cascade' }),
    capituloIndex: integer('capitulo_index').notNull().default(0),
    capituloTitulo: text('capitulo_titulo').notNull(),
    renglonIndex: integer('renglon_index').notNull(),
    texto: text('texto').notNull(),
    tipo: text('tipo').$type<TipoBloque>().notNull().default('parrafo'),
    bloque: integer('bloque').notNull().default(0),
    etiqueta: text('etiqueta'),
    creadoEn: text('creado_en').notNull(),
  },
  (table) => [
    uniqueIndex('uq_libro_capitulo_renglon').on(
      table.libroId,
      table.capituloIndex,
      table.renglonIndex
    ),
    index('idx_renglones_libro').on(table.libroId),
  ]
);

export const sesionesSubidaPdf = sqliteTable(
  'sesiones_subida_pdf',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    token: text('token').notNull().unique(),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id),
    nombreArchivo: text('nombre_archivo').notNull(),
    tamanoBytes: integer('tamano_bytes').notNull(),
    totalBloques: integer('total_bloques').notNull().default(20),
    bloquesRecibidosJson: text('bloques_recibidos_json').notNull().default('[]'),
    estado: text('estado').$type<EstadoSubida>().notNull().default('en_curso'),
    expiraEn: text('expira_en').notNull(),
    creadoEn: text('creado_en').notNull(),
  },
  (table) => [index('idx_sesiones_usuario').on(table.usuarioId)]
);

export const bloquesSubidaPdf = sqliteTable(
  'bloques_subida_pdf',
  {
    sessionToken: text('session_token').notNull(),
    indice: integer('indice').notNull(),
    datosBase64: text('datos_base64').notNull(),
    creadoEn: text('creado_en').notNull(),
  },
  (table) => [
    uniqueIndex('uq_bloque_sesion_indice').on(table.sessionToken, table.indice),
  ]
);

export const progresoLectura = sqliteTable(
  'progreso_lectura',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id),
    libroId: integer('libro_id')
      .notNull()
      .references(() => libros.id),
    capituloIndex: integer('capitulo_index').notNull().default(0),
    renglonIndex: integer('renglon_index').notNull().default(0),
    porcentaje: integer('porcentaje').notNull().default(0),
    pielPreferida: text('piel_preferida')
      .$type<PielLiteraria>()
      .notNull()
      .default('marfil'),
    tamanoFuente: integer('tamano_fuente').notNull().default(23),
    actualizadoEn: text('actualizado_en').notNull(),
    creadoEn: text('creado_en').notNull(),
  },
  (table) => [
    uniqueIndex('uq_progreso_usuario_libro').on(table.usuarioId, table.libroId),
  ]
);

export const notasRenglon = sqliteTable(
  'notas_renglon',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id),
    libroId: integer('libro_id')
      .notNull()
      .references(() => libros.id),
    capituloIndex: integer('capitulo_index').notNull().default(0),
    renglonIndex: integer('renglon_index').notNull(),
    contenido: text('contenido').notNull().default(''),
    esMarcador: integer('es_marcador', { mode: 'boolean' }).notNull().default(true),
    actualizadoEn: text('actualizado_en').notNull(),
    creadoEn: text('creado_en').notNull(),
  },
  (table) => [
    index('idx_notas_usuario_libro').on(table.usuarioId, table.libroId),
  ]
);
