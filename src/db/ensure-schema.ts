import { client } from '@/db';

let ensured = false;
let ensuringPromise: Promise<void> | null = null;

/**
 * Asegura de forma idempotente, deduplicada y en mínimos round-trips HTTP
 * que todas las tablas, columnas e índices de rendimiento existan en SQLite / Turso.
 */
export async function ensureAppSchema(): Promise<void> {
  if (ensured) return;
  if (ensuringPromise) return ensuringPromise;

  ensuringPromise = (async () => {
    // 1. Un solo lote SQL para tablas auxiliares e índices de velocidad
    await client.executeMultiple(`
      CREATE TABLE IF NOT EXISTS tokens_recuperacion (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
        codigo TEXT NOT NULL,
        expira_en TEXT NOT NULL,
        usado INTEGER NOT NULL DEFAULT 0,
        creado_en TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_tokens_rec_usuario ON tokens_recuperacion(usuario_id);

      CREATE TABLE IF NOT EXISTS bloques_subida_pdf (
        session_token TEXT NOT NULL,
        indice INTEGER NOT NULL,
        datos_base64 TEXT NOT NULL,
        creado_en TEXT NOT NULL,
        PRIMARY KEY (session_token, indice)
      );

      CREATE INDEX IF NOT EXISTS idx_libros_owner_activo ON libros(creado_por_id, activo, id);
      CREATE INDEX IF NOT EXISTS idx_renglones_libro_orden ON capitulos_renglones(libro_id, capitulo_index, renglon_index);
      CREATE INDEX IF NOT EXISTS idx_progreso_usuario_libro ON progreso_lectura(usuario_id, libro_id);
      CREATE INDEX IF NOT EXISTS idx_notas_usuario_libro ON notas_renglon(usuario_id, libro_id);
    `);

    // 2. Comprobar columnas en paralelo (1 solo round-trip concurrente)
    const [rengInfo, discInfo] = await Promise.all([
      client.execute('PRAGMA table_info(capitulos_renglones)'),
      client.execute('PRAGMA table_info(disciplinas)'),
    ]);

    const rengCols = new Set(rengInfo.rows.map((r) => String(r.name)));
    const alterStmts: string[] = [];
    if (!rengCols.has('tipo')) {
      alterStmts.push(
        "ALTER TABLE capitulos_renglones ADD COLUMN tipo TEXT NOT NULL DEFAULT 'parrafo';"
      );
    }
    if (!rengCols.has('bloque')) {
      alterStmts.push(
        'ALTER TABLE capitulos_renglones ADD COLUMN bloque INTEGER NOT NULL DEFAULT 0;'
      );
    }
    if (!rengCols.has('etiqueta')) {
      alterStmts.push(
        'ALTER TABLE capitulos_renglones ADD COLUMN etiqueta TEXT;'
      );
    }
    if (alterStmts.length > 0) {
      await client.executeMultiple(alterStmts.join('\n'));
    }

    const discCols = new Set(discInfo.rows.map((r) => String(r.name)));
    if (!discCols.has('usuario_id')) {
      const firstUserRes = await client.execute(
        'SELECT id FROM usuarios ORDER BY id ASC LIMIT 1'
      );
      const defaultOwnerId = firstUserRes.rows[0]
        ? Number(firstUserRes.rows[0].id)
        : null;
      const ownerLiteral =
        defaultOwnerId !== null ? String(defaultOwnerId) : 'NULL';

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
      await client.executeMultiple(`
        CREATE UNIQUE INDEX IF NOT EXISTS uq_disciplina_usuario_slug ON disciplinas(usuario_id, slug);
        CREATE INDEX IF NOT EXISTS idx_disciplinas_usuario ON disciplinas(usuario_id);
      `);
    }

    ensured = true;
  })().finally(() => {
    ensuringPromise = null;
  });

  return ensuringPromise;
}
