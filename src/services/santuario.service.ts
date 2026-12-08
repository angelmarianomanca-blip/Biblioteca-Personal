import { and, eq, sql } from 'drizzle-orm';
import { db, disciplinas, libros } from '@/db';
import { ensureAppSchema } from '@/db/ensure-schema';
import type { AuthUser } from '@/lib/auth';
import { listarLibros, type LibroDTO } from './libros.service';
import {
  listarProgresoUsuario,
  type ProgresoConLibroDTO,
} from './progreso.service';

export interface ResumenBibliotecaDTO {
  volumenes: number;
  disciplinasActivas: number;
  almacenamientoGb: number;
  cuotaGb: number;
  porcentajeCuota: number;
  alertaCuota: boolean;
}

export interface SantuarioDTO {
  usuario: AuthUser;
  continuarLectura: ProgresoConLibroDTO | null;
  recientes: LibroDTO[];
  resumen: ResumenBibliotecaDTO;
}

/**
 * Resumen privado de la biblioteca personal del usuario autenticado.
 * Cada cuenta ve exclusivamente sus propios volúmenes, disciplinas y espacio usado.
 */
export async function obtenerSantuario(actor: AuthUser): Promise<SantuarioDTO> {
  await ensureAppSchema();

  const [progresos, catalogoReciente, volRow, discRow] = await Promise.all([
    listarProgresoUsuario(actor),
    listarLibros({ usuarioId: actor.id, orden: 'recent', page: 1, pageSize: 6 }),
    db
      .select({
        total: sql<number>`count(*)`,
        totalMb: sql<number>`coalesce(sum(${libros.tamanoMb}), 0)`,
      })
      .from(libros)
      .where(and(eq(libros.activo, true), eq(libros.creadoPorId, actor.id))),
    db
      .select({ total: sql<number>`count(*)` })
      .from(disciplinas)
      .where(and(eq(disciplinas.activa, true), eq(disciplinas.usuarioId, actor.id))),
  ]);

  const continuarLectura = progresos[0] ?? null;
  const cuotaGb = Math.max(1, Number(process.env.MAX_STORAGE_GB || 10));
  const totalMb = Number(volRow[0]?.totalMb ?? 0);
  const almacenamientoGb = Number((totalMb / 1024).toFixed(2));
  const porcentajeCuota = Math.min(
    100,
    Math.round((almacenamientoGb / cuotaGb) * 100)
  );

  return {
    usuario: actor,
    continuarLectura,
    recientes: catalogoReciente.data.slice(0, 3),
    resumen: {
      volumenes: Number(volRow[0]?.total ?? 0),
      disciplinasActivas: Number(discRow[0]?.total ?? 0),
      almacenamientoGb,
      cuotaGb,
      porcentajeCuota,
      alertaCuota: porcentajeCuota >= 85,
    },
  };
}
