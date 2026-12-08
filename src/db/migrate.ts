import 'dotenv/config';
import { client } from './index';
import { ensureAppSchema } from './ensure-schema';

const MIGRATION_STATEMENTS: string[] = [
  `PRAGMA foreign_keys = ON;`,
  `CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    rol TEXT NOT NULL DEFAULT 'lector',
    activo INTEGER NOT NULL DEFAULT 1,
    ultimo_acceso_en TEXT,
    creado_en TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS tokens_recuperacion (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    codigo TEXT NOT NULL,
    expira_en TEXT NOT NULL,
    usado INTEGER NOT NULL DEFAULT 0,
    creado_en TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_tokens_rec_usuario ON tokens_recuperacion(usuario_id);`,
  `CREATE TABLE IF NOT EXISTS disciplinas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    slug TEXT NOT NULL,
    activa INTEGER NOT NULL DEFAULT 1,
    creado_en TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS libros (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    autor TEXT NOT NULL,
    subtitulo TEXT NOT NULL DEFAULT '',
    disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id),
    paginas INTEGER NOT NULL DEFAULT 1,
    tamano_mb REAL NOT NULL DEFAULT 1,
    duracion_texto TEXT NOT NULL DEFAULT '1h 00m',
    lecturas INTEGER NOT NULL DEFAULT 0,
    piel_predeterminada TEXT NOT NULL DEFAULT 'marfil',
    escena_index INTEGER NOT NULL DEFAULT 0,
    color_lomo TEXT NOT NULL DEFAULT 'from-[#231C15] via-[#17120E] to-[#0E0B08]',
    color_acento TEXT NOT NULL DEFAULT '#E5A962',
    archivo_ruta TEXT,
    activo INTEGER NOT NULL DEFAULT 1,
    creado_por_id INTEGER REFERENCES usuarios(id),
    creado_en TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_libros_disciplina ON libros(disciplina_id);`,
  `CREATE INDEX IF NOT EXISTS idx_libros_activo ON libros(activo);`,
  `CREATE INDEX IF NOT EXISTS idx_libros_usuario ON libros(creado_por_id);`,
  `CREATE TABLE IF NOT EXISTS capitulos_renglones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    libro_id INTEGER NOT NULL REFERENCES libros(id) ON DELETE CASCADE,
    capitulo_index INTEGER NOT NULL DEFAULT 0,
    capitulo_titulo TEXT NOT NULL,
    renglon_index INTEGER NOT NULL,
    texto TEXT NOT NULL,
    tipo TEXT NOT NULL DEFAULT 'parrafo',
    bloque INTEGER NOT NULL DEFAULT 0,
    etiqueta TEXT,
    creado_en TEXT NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS uq_libro_capitulo_renglon ON capitulos_renglones(libro_id, capitulo_index, renglon_index);`,
  `CREATE INDEX IF NOT EXISTS idx_renglones_libro ON capitulos_renglones(libro_id);`,
  `CREATE TABLE IF NOT EXISTS sesiones_subida_pdf (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    token TEXT NOT NULL UNIQUE,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    nombre_archivo TEXT NOT NULL,
    tamano_bytes INTEGER NOT NULL,
    total_bloques INTEGER NOT NULL DEFAULT 20,
    bloques_recibidos_json TEXT NOT NULL DEFAULT '[]',
    estado TEXT NOT NULL DEFAULT 'en_curso',
    expira_en TEXT NOT NULL,
    creado_en TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON sesiones_subida_pdf(usuario_id);`,
  `CREATE TABLE IF NOT EXISTS bloques_subida_pdf (
    session_token TEXT NOT NULL,
    indice INTEGER NOT NULL,
    datos_base64 TEXT NOT NULL,
    creado_en TEXT NOT NULL,
    PRIMARY KEY (session_token, indice)
  );`,
  `CREATE TABLE IF NOT EXISTS progreso_lectura (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    libro_id INTEGER NOT NULL REFERENCES libros(id),
    capitulo_index INTEGER NOT NULL DEFAULT 0,
    renglon_index INTEGER NOT NULL DEFAULT 0,
    porcentaje INTEGER NOT NULL DEFAULT 0,
    piel_preferida TEXT NOT NULL DEFAULT 'marfil',
    tamano_fuente INTEGER NOT NULL DEFAULT 23,
    actualizado_en TEXT NOT NULL,
    creado_en TEXT NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS uq_progreso_usuario_libro ON progreso_lectura(usuario_id, libro_id);`,
  `CREATE TABLE IF NOT EXISTS notas_renglon (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    libro_id INTEGER NOT NULL REFERENCES libros(id),
    capitulo_index INTEGER NOT NULL DEFAULT 0,
    renglon_index INTEGER NOT NULL,
    contenido TEXT NOT NULL DEFAULT '',
    es_marcador INTEGER NOT NULL DEFAULT 1,
    actualizado_en TEXT NOT NULL,
    creado_en TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_notas_usuario_libro ON notas_renglon(usuario_id, libro_id);`,
];

async function runMigrate() {
  console.log('[Biblioteca] Ejecutando migraciones de base de datos...');
  for (const stmt of MIGRATION_STATEMENTS) {
    await client.execute(stmt);
  }
  await ensureAppSchema();
  console.log('[Biblioteca] Migraciones aplicadas correctamente.');
}

runMigrate()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Biblioteca] Error en migración:', err);
    process.exit(1);
  });
