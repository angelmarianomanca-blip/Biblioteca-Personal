import { client } from '@/db';

let ensured = false;

/**
 * Asegura de forma idempotente y segura (tanto en SQLite local como en Turso/Vercel)
 * que las tablas y columnas multi-usuario (disciplinas por usuario, tokens de recuperación,
 * bloques PDF y columnas de Plantilla Editorial) existan sin requerir intervención manual.
 */
export async function ensureAppSchema(): Promise<void> {
  if (ensured) return;

  await client.execute(`
    CREATE TABLE IF NOT EXISTS tokens_recuperacion (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      codigo TEXT NOT NULL,
      expira_en TEXT NOT NULL,
      usado INTEGER NOT NULL DEFAULT 0,
      creado_en TEXT NOT NULL
    );
  `);
  await client.execute(
    'CREATE INDEX IF NOT EXISTS idx_tokens_rec_usuario ON tokens_recuperacion(usuario_id);'
  );

  await client.execute(`
    CREATE TABLE IF NOT EXISTS bloques_subida_pdf (
      session_token TEXT NOT NULL,
      indice INTEGER NOT NULL,
      datos_base64 TEXT NOT NULL,
      creado_en TEXT NOT NULL,
      PRIMARY KEY (session_token, indice)
    );
  `);

  // Columnas de plantilla editorial en capitulos_renglones
  const rengInfo = await client.execute('PRAGMA table_info(capitulos_renglones)');
  const rengCols = new Set(rengInfo.rows.map((r) => String(r.name)));
  if (!rengCols.has('tipo')) {
    await client.execute(
      "ALTER TABLE capitulos_renglones ADD COLUMN tipo TEXT NOT NULL DEFAULT 'parrafo'"
    );
  }
  if (!rengCols.has('bloque')) {
    await client.execute(
      'ALTER TABLE capitulos_renglones ADD COLUMN bloque INTEGER NOT NULL DEFAULT 0'
    );
  }
  if (!rengCols.has('etiqueta')) {
    await client.execute(
      'ALTER TABLE capitulos_renglones ADD COLUMN etiqueta TEXT'
    );
  }

  // Migración de disciplinas a multi-usuario (permite que cada cuenta tenga sus propias disciplinas con el mismo nombre)
  const discInfo = await client.execute('PRAGMA table_info(disciplinas)');
  const discCols = new Set(discInfo.rows.map((r) => String(r.name)));
  if (!discCols.has('usuario_id')) {
    const firstUserRes = await client.execute(
      'SELECT id FROM usuarios ORDER BY id ASC LIMIT 1'
    );
    const defaultOwnerId = firstUserRes.rows[0]
      ? Number(firstUserRes.rows[0].id)
      : null;

    const ownerLiteral = defaultOwnerId !== null ? String(defaultOwnerId) : 'NULL';
    await client.executeMultiple(`
      PRAGMA foreign_keys = OFF;
      DROP TABLE IF EXISTS disciplinas_new;
      CREATE TABLE disciplinas_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
        nombre TEXT NOT NULL,
        slug TEXT NOT NULL,
        activa INTEGER NOT NULL DEFAULT 1,
        creado_en TEXT NOT NULL
      );
      INSERT INTO disciplinas_new (id, usuario_id, nombre, slug, activa, creado_en)
      SELECT id, ${ownerLiteral}, nombre, slug, activa, creado_en FROM disciplinas;
      DROP TABLE disciplinas;
      ALTER TABLE disciplinas_new RENAME TO disciplinas;
      CREATE UNIQUE INDEX IF NOT EXISTS uq_disciplina_usuario_slug ON disciplinas(usuario_id, slug);
      CREATE INDEX IF NOT EXISTS idx_disciplinas_usuario ON disciplinas(usuario_id);
      PRAGMA foreign_keys = ON;
    `);
  } else {
    await client.execute(
      'CREATE UNIQUE INDEX IF NOT EXISTS uq_disciplina_usuario_slug ON disciplinas(usuario_id, slug);'
    );
    await client.execute(
      'CREATE INDEX IF NOT EXISTS idx_disciplinas_usuario ON disciplinas(usuario_id);'
    );
  }

  ensured = true;
}
