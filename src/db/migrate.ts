import 'dotenv/config';
import { client } from './index';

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
  `CREATE TABLE IF NOT EXISTS disciplinas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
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
  console.log('[Biblioteca Personal] Ejecutando migraciones de base de datos...');
  for (const stmt of MIGRATION_STATEMENTS) {
    await client.execute(stmt);
  }

  // Migración incremental: columnas de la plantilla editorial en bases existentes
  const info = await client.execute('PRAGMA table_info(capitulos_renglones)');
  const cols = new Set(info.rows.map((r) => String(r.name)));
  if (!cols.has('tipo')) {
    await client.execute(
      "ALTER TABLE capitulos_renglones ADD COLUMN tipo TEXT NOT NULL DEFAULT 'parrafo'"
    );
  }
  if (!cols.has('bloque')) {
    await client.execute(
      'ALTER TABLE capitulos_renglones ADD COLUMN bloque INTEGER NOT NULL DEFAULT 0'
    );
    // Cada renglón previo queda como bloque independiente
    await client.execute('UPDATE capitulos_renglones SET bloque = renglon_index');
  }
  if (!cols.has('etiqueta')) {
    await client.execute('ALTER TABLE capitulos_renglones ADD COLUMN etiqueta TEXT');
  }
  console.log('[Biblioteca Personal] Migraciones aplicadas correctamente.');
}

runMigrate()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Biblioteca Personal] Error en migración:', err);
    process.exit(1);
  });
