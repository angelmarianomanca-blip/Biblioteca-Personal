import 'dotenv/config';
import { sql } from 'drizzle-orm';
import { db, usuarios } from './index';
import { ensureAppSchema } from './ensure-schema';
import { nowIso } from '@/lib/format';
import { hashPassword } from '@/services/auth.service';

const ADMIN_EMAIL = 'marianomanca@gmail.com';
const ADMIN_NAME = 'Mariano Manca';
const ADMIN_PASS = 'mariano123';

async function runSeed() {
  console.log('[Biblioteca] Asegurando cuenta administradora limpia...');
  await ensureAppSchema();

  const [existing] = await db
    .select()
    .from(usuarios)
    .where(sql`lower(${usuarios.email}) = ${ADMIN_EMAIL}`)
    .limit(1);

  const now = nowIso();
  const passwordHash = await hashPassword(ADMIN_PASS);

  if (existing) {
    await db
      .update(usuarios)
      .set({
        nombre: ADMIN_NAME,
        passwordHash,
        rol: 'admin',
        activo: true,
      })
      .where(sql`${usuarios.id} = ${existing.id}`);
    console.log('[Biblioteca] Cuenta admin actualizada:', ADMIN_EMAIL);
  } else {
    await db.insert(usuarios).values({
      email: ADMIN_EMAIL,
      nombre: ADMIN_NAME,
      passwordHash,
      rol: 'admin',
      activo: true,
      ultimoAccesoEn: now,
      creadoEn: now,
    });
    console.log('[Biblioteca] Cuenta admin creada:', ADMIN_EMAIL);
  }

  console.log('[Biblioteca] Seed limpio completado (sin datos precargados de demo).');
}

runSeed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Biblioteca] Error en seed:', err);
    process.exit(1);
  });
