import { cache } from 'react';
import { cookies } from 'next/headers';
import { eq } from 'drizzle-orm';
import { db, usuarios, type RolUsuario } from '@/db';
import { ApiError } from './errors';
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  verifySessionToken,
} from './session-token';

export { SESSION_COOKIE_NAME, createSessionToken, verifySessionToken };

export interface AuthUser {
  id: number;
  email: string;
  nombre: string;
  rol: RolUsuario;
  activo: boolean;
  ultimoAccesoEn: string | null;
  creadoEn: string;
}

const USE_SECURE_COOKIE =
  process.env.VERCEL === '1' || process.env.FORCE_SECURE_COOKIE === 'true';

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: USE_SECURE_COOKIE,
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: USE_SECURE_COOKIE,
    path: '/',
    maxAge: 0,
  });
}

/**
 * Regla 1: Verificación de sesión y estado activo contra DB por request.
 * Memoizada con React cache() para evitar consultas duplicadas entre layout.tsx y page.tsx.
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const rows = await db
    .select({
      id: usuarios.id,
      email: usuarios.email,
      nombre: usuarios.nombre,
      rol: usuarios.rol,
      activo: usuarios.activo,
      ultimoAccesoEn: usuarios.ultimoAccesoEn,
      creadoEn: usuarios.creadoEn,
    })
    .from(usuarios)
    .where(eq(usuarios.id, payload.uid))
    .limit(1);

  const user = rows[0];
  if (!user || !user.activo) {
    return null;
  }
  return user;
});

export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new ApiError(
      401,
      'NO_AUTENTICADO',
      'Debés iniciar sesión con una cuenta activa para continuar.'
    );
  }
  return user;
}

/**
 * Regla 2: RBAC estricto en servicios.
 */
export function requireAdmin(actor: AuthUser): void {
  if (!actor || !actor.activo) {
    throw new ApiError(401, 'NO_AUTENTICADO', 'Sesión inválida o inactiva.');
  }
  if (actor.rol !== 'admin') {
    throw new ApiError(
      403,
      'SIN_PERMISO',
      'Esta operación requiere privilegios de Administrador.'
    );
  }
}
