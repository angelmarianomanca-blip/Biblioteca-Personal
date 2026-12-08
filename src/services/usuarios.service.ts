import crypto from 'crypto';
import { desc, eq, sql } from 'drizzle-orm';
import { db, usuarios, type RolUsuario } from '@/db';
import { requireAdmin, type AuthUser } from '@/lib/auth';
import { ApiError, zodToApiError } from '@/lib/errors';
import { createUsuarioSchema, updateUsuarioSchema } from '@/lib/schemas';
import { normalizeText, nowIso } from '@/lib/format';
import { hashPassword } from './auth.service';

export interface UsuarioDTO {
  id: number;
  email: string;
  nombre: string;
  rol: RolUsuario;
  activo: boolean;
  ultimoAccesoEn: string | null;
  creadoEn: string;
}

function toDto(row: typeof usuarios.$inferSelect): UsuarioDTO {
  return {
    id: row.id,
    email: row.email,
    nombre: row.nombre,
    rol: row.rol,
    activo: row.activo,
    ultimoAccesoEn: row.ultimoAccesoEn,
    creadoEn: row.creadoEn,
  };
}

function generateTempPassword(): string {
  return `Biblio-${crypto.randomBytes(4).toString('hex')}!`;
}

/**
 * RF-U2 / Regla 2: Listar usuarios (solo Admin) con búsqueda opcional y paginación.
 */
export async function listarUsuarios(
  actor: AuthUser,
  params?: { q?: string; rol?: string; estado?: string; page?: number; pageSize?: number }
): Promise<{ data: UsuarioDTO[]; page: number; pageSize: number; total: number }> {
  requireAdmin(actor);

  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params?.pageSize ?? 20));
  const q = (params?.q ?? '').trim().toLowerCase();

  const all = await db.select().from(usuarios).orderBy(desc(usuarios.id));

  const filtered = all.filter((u) => {
    if (params?.rol && params.rol !== 'todos' && u.rol !== params.rol) return false;
    if (params?.estado === 'activos' && !u.activo) return false;
    if (params?.estado === 'suspendidos' && u.activo) return false;
    if (
      q &&
      !u.nombre.toLowerCase().includes(q) &&
      !u.email.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const slice = filtered.slice(start, start + pageSize).map(toDto);

  return { data: slice, page, pageSize, total };
}

/**
 * RF-U2 / Regla 2, 7 y 12: Alta de usuario con contraseña temporal.
 */
export async function crearUsuario(
  actor: AuthUser,
  input: unknown
): Promise<{ usuario: UsuarioDTO; passwordTemporal: string }> {
  requireAdmin(actor);

  const parsed = createUsuarioSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const emailNorm = parsed.data.email.trim().toLowerCase();
  const nombreClean = normalizeText(parsed.data.nombre);

  // Regla 7: Unicidad normalizada de email
  const existing = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(sql`lower(${usuarios.email}) = ${emailNorm}`)
    .limit(1);

  if (existing.length > 0) {
    throw new ApiError(
      409,
      'EMAIL_DUPLICADO',
      'Ya existe una cuenta registrada con ese correo electrónico.'
    );
  }

  const passwordTemporal = parsed.data.passwordTemporal || generateTempPassword();
  const passwordHash = await hashPassword(passwordTemporal);
  const now = nowIso();

  const [created] = await db
    .insert(usuarios)
    .values({
      email: emailNorm,
      nombre: nombreClean,
      passwordHash,
      rol: parsed.data.rol,
      activo: true,
      ultimoAccesoEn: null,
      creadoEn: now,
    })
    .returning();

  return { usuario: toDto(created), passwordTemporal };
}

/**
 * RF-U2 / Regla 2, 3 y 6: Actualizar nombre, rol o estado activo (baja lógica).
 */
export async function actualizarUsuario(
  actor: AuthUser,
  targetId: number,
  input: unknown
): Promise<UsuarioDTO> {
  requireAdmin(actor);

  const parsed = updateUsuarioSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  // Regla 3: Auto-protección administrativa
  if (actor.id === targetId) {
    if (parsed.data.activo === false || (parsed.data.rol && parsed.data.rol !== 'admin')) {
      throw new ApiError(
        422,
        'OPERACION_SOBRE_SI_MISMO',
        'Un administrador no puede suspender su propia cuenta ni degradar su propio rol.'
      );
    }
  }

  const [existing] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.id, targetId))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  }

  const updates: Partial<typeof usuarios.$inferInsert> = {};
  if (parsed.data.nombre !== undefined) updates.nombre = normalizeText(parsed.data.nombre);
  if (parsed.data.rol !== undefined) updates.rol = parsed.data.rol;
  if (parsed.data.activo !== undefined) updates.activo = parsed.data.activo;

  const [updated] = await db
    .update(usuarios)
    .set(updates)
    .where(eq(usuarios.id, targetId))
    .returning();

  return toDto(updated);
}

/**
 * RF-U2 / Regla 2 y 12: Restablecer contraseña temporal (devuelta una sola vez).
 */
export async function resetPasswordUsuario(
  actor: AuthUser,
  targetId: number
): Promise<{ usuario: UsuarioDTO; passwordTemporal: string }> {
  requireAdmin(actor);

  const [existing] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.id, targetId))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  }

  const passwordTemporal = generateTempPassword();
  const passwordHash = await hashPassword(passwordTemporal);

  const [updated] = await db
    .update(usuarios)
    .set({ passwordHash })
    .where(eq(usuarios.id, targetId))
    .returning();

  return { usuario: toDto(updated), passwordTemporal };
}
