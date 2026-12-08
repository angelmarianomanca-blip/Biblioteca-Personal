import { eq, sql } from 'drizzle-orm';
import { db, disciplinas, libros, usuarios } from '@/db';
import type { AuthUser } from '@/lib/auth';
import { listarLibros, type LibroDTO } from './libros.service';
import {
  listarProgresoUsuario,
  type ProgresoConLibroDTO,
} from './progreso.service';

export interface KpisAdminDTO {
  volumenes: number;
  disciplinasActivas: number;
  lectoresActivos: number;
  almacenamientoGb: number;
  cuotaGb: number;
  porcentajeCuota: number;
  alertaCuota: boolean;
}

export interface SantuarioDTO {
  usuario: AuthUser;
  continuarLectura: ProgresoConLibroDTO | null;
  recientes: LibroDTO[];
  kpisAdmin: KpisAdminDTO | null;
}

/**
 * RF-B1 y RF-B2 / Regla 2: Resumen del Espacio Interno.
 * kpisAdmin es estrictamente null para rol lector.
 */
export async function obtenerSantuario(actor: AuthUser): Promise<SantuarioDTO> {
  const [progresos, catalogoReciente] = await Promise.all([
    listarProgresoUsuario(actor),
    listarLibros({ orden: 'recent', page: 1, pageSize: 6 }),
  ]);

  const continuarLectura = progresos[0] ?? null;

  let kpisAdmin: KpisAdminDTO | null = null;
  if (actor.rol === 'admin') {
    const [volRow, discRow, usrRow] = await Promise.all([
      db
        .select({
          total: sql<number>`count(*)`,
          totalMb: sql<number>`coalesce(sum(${libros.tamanoMb}), 0)`,
        })
        .from(libros)
        .where(eq(libros.activo, true)),
      db
        .select({ total: sql<number>`count(*)` })
        .from(disciplinas)
        .where(eq(disciplinas.activa, true)),
      db
        .select({ total: sql<number>`count(*)` })
        .from(usuarios)
        .where(eq(usuarios.activo, true)),
    ]);

    const cuotaGb = Math.max(1, Number(process.env.MAX_STORAGE_GB || 10));
    const totalMb = Number(volRow[0]?.totalMb ?? 0);
    const almacenamientoGb = Number((totalMb / 1024).toFixed(2));
    const porcentajeCuota = Math.min(
      100,
      Math.round((almacenamientoGb / cuotaGb) * 100)
    );

    kpisAdmin = {
      volumenes: Number(volRow[0]?.total ?? 0),
      disciplinasActivas: Number(discRow[0]?.total ?? 0),
      lectoresActivos: Number(usrRow[0]?.total ?? 0),
      almacenamientoGb,
      cuotaGb,
      porcentajeCuota,
      alertaCuota: porcentajeCuota >= 85,
    };
  }

  return {
    usuario: actor,
    continuarLectura,
    recientes: catalogoReciente.data.slice(0, 3),
    kpisAdmin,
  };
}
