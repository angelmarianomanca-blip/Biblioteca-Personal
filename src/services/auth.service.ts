import bcrypt from 'bcryptjs';
import { eq, sql } from 'drizzle-orm';
import { db, usuarios } from '@/db';
import { ApiError, zodToApiError } from '@/lib/errors';
import { changePasswordSchema, loginSchema } from '@/lib/schemas';
import { createSessionToken, type AuthUser } from '@/lib/auth';
import { nowIso } from '@/lib/format';

const BCRYPT_ROUNDS = 10;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

/**
 * RF-U1 / Regla 1 y 12: Autenticación con email/contraseña verificando cuenta activa.
 */
export async function loginConCredenciales(input: unknown): Promise<{
  usuario: AuthUser;
  token: string;
}> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const emailNorm = parsed.data.email.trim().toLowerCase();

  const rows = await db
    .select()
    .from(usuarios)
    .where(sql`lower(${usuarios.email}) = ${emailNorm}`)
    .limit(1);

  const user = rows[0];
  if (!user || !user.activo) {
    throw new ApiError(
      401,
      'CREDENCIALES_INVALIDAS',
      'Correo o contraseña incorrectos, o cuenta suspendida.'
    );
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    throw new ApiError(
      401,
      'CREDENCIALES_INVALIDAS',
      'Correo o contraseña incorrectos, o cuenta suspendida.'
    );
  }

  const now = nowIso();
  await db
    .update(usuarios)
    .set({ ultimoAccesoEn: now })
    .where(eq(usuarios.id, user.id));

  const token = await createSessionToken(user.id);
  const authUser: AuthUser = {
    id: user.id,
    email: user.email,
    nombre: user.nombre,
    rol: user.rol,
    activo: user.activo,
    ultimoAccesoEn: now,
    creadoEn: user.creadoEn,
  };

  return { usuario: authUser, token };
}

/**
 * RF-U3 / Regla 12: Cambio de contraseña propia validando la actual.
 */
export async function cambiarPasswordPropia(
  actor: AuthUser,
  input: unknown
): Promise<{ ok: true }> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const rows = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.id, actor.id))
    .limit(1);

  const user = rows[0];
  if (!user || !user.activo) {
    throw new ApiError(401, 'NO_AUTENTICADO', 'Cuenta inactiva o inexistente.');
  }

  const matches = await bcrypt.compare(
    parsed.data.passwordActual,
    user.passwordHash
  );
  if (!matches) {
    throw new ApiError(
      422,
      'CONTRASENA_ACTUAL_INCORRECTA',
      'La contraseña actual ingresada no coincide.'
    );
  }

  const newHash = await hashPassword(parsed.data.passwordNueva);
  await db
    .update(usuarios)
    .set({ passwordHash: newHash })
    .where(eq(usuarios.id, actor.id));

  return { ok: true };
}
