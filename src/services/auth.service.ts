import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db, disciplinas, tokensRecuperacion, usuarios } from '@/db';
import { ensureAppSchema } from '@/db/ensure-schema';
import { ApiError, zodToApiError } from '@/lib/errors';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '@/lib/schemas';
import { createSessionToken, type AuthUser } from '@/lib/auth';
import { normalizeText, nowIso, slugify } from '@/lib/format';

const BCRYPT_ROUNDS = 10;
const STARTER_DISCIPLINAS = ['Personal', 'Estudio', 'Literatura', 'Espiritualidad'];

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

/**
 * Autenticación con email/contraseña verificando cuenta activa.
 */
export async function loginConCredenciales(input: unknown): Promise<{
  usuario: AuthUser;
  token: string;
}> {
  await ensureAppSchema();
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
 * Registro público de cuenta nueva: crea el usuario y sus disciplinas iniciales
 * propias para que cada persona tenga su biblioteca privada desde el primer momento.
 */
export async function registrarUsuario(input: unknown): Promise<{
  usuario: AuthUser;
  token: string;
}> {
  await ensureAppSchema();
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const emailNorm = parsed.data.email.trim().toLowerCase();
  const nombreClean = normalizeText(parsed.data.nombre);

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

  const passwordHash = await hashPassword(parsed.data.password);
  const now = nowIso();

  const created = await db.transaction(async (tx) => {
    const [newUser] = await tx
      .insert(usuarios)
      .values({
        email: emailNorm,
        nombre: nombreClean,
        passwordHash,
        rol: 'lector',
        activo: true,
        ultimoAccesoEn: now,
        creadoEn: now,
      })
      .returning();

    for (const discName of STARTER_DISCIPLINAS) {
      await tx.insert(disciplinas).values({
        usuarioId: newUser.id,
        nombre: discName,
        slug: slugify(discName),
        activa: true,
        creadoEn: now,
      });
    }

    return newUser;
  });

  const token = await createSessionToken(created.id);
  const authUser: AuthUser = {
    id: created.id,
    email: created.email,
    nombre: created.nombre,
    rol: created.rol,
    activo: created.activo,
    ultimoAccesoEn: now,
    creadoEn: created.creadoEn,
  };

  return { usuario: authUser, token };
}

/**
 * Solicitar recuperación de contraseña: emite código de 6 dígitos válido por 15 minutos.
 * Si RESEND_API_KEY está configurada en entorno, envía el código por correo electrónico;
 * caso contrario, devuelve el código en pantalla para permitir recuperación sin SMTP.
 */
export async function solicitarRecuperacionPassword(input: unknown): Promise<{
  ok: true;
  emailEnviado: boolean;
  codigoRecuperacion?: string;
  mensaje: string;
}> {
  await ensureAppSchema();
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const emailNorm = parsed.data.email.trim().toLowerCase();
  const [user] = await db
    .select()
    .from(usuarios)
    .where(sql`lower(${usuarios.email}) = ${emailNorm}`)
    .limit(1);

  if (!user || !user.activo) {
    throw new ApiError(
      404,
      'NO_ENCONTRADO',
      'No encontramos una cuenta activa asociada a ese correo electrónico.'
    );
  }

  const codigo = String(crypto.randomInt(100000, 999999));
  const now = nowIso();
  const expiraEn = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  await db.insert(tokensRecuperacion).values({
    usuarioId: user.id,
    codigo,
    expiraEn,
    usado: false,
    creadoEn: now,
  });

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromAddr =
    process.env.EMAIL_FROM?.trim() || 'Biblioteca <onboarding@resend.dev>';

  if (resendKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [user.email],
          subject: 'Código de recuperación — Biblioteca',
          html: `<div style="font-family:Georgia,serif;background:#100D0A;color:#F4EFE6;padding:32px;border-radius:16px;">
            <p style="color:#D86928;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;">BIBLIOTECA</p>
            <h2 style="margin:8px 0 16px;">Recuperación de contraseña</h2>
            <p>Hola ${user.nombre}, usá este código de 6 dígitos (válido por 15 minutos):</p>
            <p style="font-size:32px;letter-spacing:0.25em;color:#E5A962;font-weight:bold;margin:20px 0;">${codigo}</p>
          </div>`,
        }),
      });
      if (res.ok) {
        return {
          ok: true,
          emailEnviado: true,
          mensaje: `Te enviamos un código de 6 dígitos a ${user.email}.`,
        };
      }
    } catch {
      // Fallback directo si falla el proveedor de correo
    }
  }

  return {
    ok: true,
    emailEnviado: false,
    codigoRecuperacion: codigo,
    mensaje:
      'Código de recuperación generado (válido por 15 minutos). Ingresalo abajo junto con tu nueva contraseña.',
  };
}

/**
 * Confirmar recuperación de contraseña usando email + código de 6 dígitos + nueva clave.
 */
export async function confirmarRecuperacionPassword(
  input: unknown
): Promise<{ ok: true }> {
  await ensureAppSchema();
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) throw zodToApiError(parsed.error);

  const emailNorm = parsed.data.email.trim().toLowerCase();
  const [user] = await db
    .select()
    .from(usuarios)
    .where(sql`lower(${usuarios.email}) = ${emailNorm}`)
    .limit(1);

  if (!user || !user.activo) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Cuenta no encontrada.');
  }

  const [tokenRow] = await db
    .select()
    .from(tokensRecuperacion)
    .where(
      and(
        eq(tokensRecuperacion.usuarioId, user.id),
        eq(tokensRecuperacion.codigo, parsed.data.codigo),
        eq(tokensRecuperacion.usado, false)
      )
    )
    .orderBy(desc(tokensRecuperacion.id))
    .limit(1);

  if (!tokenRow || new Date(tokenRow.expiraEn).getTime() < Date.now()) {
    throw new ApiError(
      422,
      'VALIDACION',
      'El código de recuperación es inválido o venció. Solicitá uno nuevo.',
      [{ campo: 'codigo', mensaje: 'Código inválido o expirado.' }]
    );
  }

  const newHash = await hashPassword(parsed.data.passwordNueva);
  await db.transaction(async (tx) => {
    await tx
      .update(usuarios)
      .set({ passwordHash: newHash })
      .where(eq(usuarios.id, user.id));
    await tx
      .update(tokensRecuperacion)
      .set({ usado: true })
      .where(eq(tokensRecuperacion.id, tokenRow.id));
  });

  return { ok: true };
}

/**
 * Cambio de contraseña propia validando la actual.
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
