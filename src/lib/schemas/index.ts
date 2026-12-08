import { z } from 'zod';

export const pielSchema = z.enum(['marfil', 'sepia', 'nocturna', 'bosque']);
export const rolSchema = z.enum(['admin', 'lector']);

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'El correo es obligatorio.' })
    .trim()
    .email('Ingresá un correo válido.'),
  password: z
    .string({ required_error: 'La contraseña es obligatoria.' })
    .min(4, 'Ingresá al menos 4 caracteres.'),
});

export const registerSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre es obligatorio.' })
    .trim()
    .min(2, 'Ingresá tu nombre (mínimo 2 caracteres).')
    .max(120),
  email: z
    .string({ required_error: 'El correo es obligatorio.' })
    .trim()
    .email('Ingresá un correo electrónico válido.'),
  password: z
    .string({ required_error: 'La contraseña es obligatoria.' })
    .min(8, 'La contraseña debe tener al menos 8 caracteres.')
    .max(100, 'La contraseña es demasiado larga.'),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string({ required_error: 'El correo es obligatorio.' })
    .trim()
    .email('Ingresá un correo electrónico válido.'),
});

export const resetPasswordSchema = z.object({
  email: z
    .string({ required_error: 'El correo es obligatorio.' })
    .trim()
    .email('Ingresá un correo electrónico válido.'),
  codigo: z
    .string({ required_error: 'El código es obligatorio.' })
    .trim()
    .regex(/^\d{6}$/, 'El código de recuperación debe tener 6 dígitos.'),
  passwordNueva: z
    .string({ required_error: 'La nueva contraseña es obligatoria.' })
    .min(8, 'La nueva contraseña debe tener al menos 8 caracteres.')
    .max(100, 'La contraseña es demasiado larga.'),
});

export const changePasswordSchema = z.object({
  passwordActual: z
    .string({ required_error: 'La contraseña actual es obligatoria.' })
    .min(4, 'Ingresá tu contraseña actual.'),
  passwordNueva: z
    .string({ required_error: 'La nueva contraseña es obligatoria.' })
    .min(8, 'La nueva contraseña debe tener al menos 8 caracteres.')
    .max(100, 'La contraseña es demasiado larga.'),
});

export const createUsuarioSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre es obligatorio.' })
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(120),
  email: z
    .string({ required_error: 'El correo es obligatorio.' })
    .trim()
    .email('Ingresá un correo electrónico válido.'),
  rol: rolSchema.default('lector'),
  passwordTemporal: z
    .string()
    .min(8, 'La contraseña temporal debe tener al menos 8 caracteres.')
    .max(100)
    .optional(),
});

export const updateUsuarioSchema = z
  .object({
    nombre: z.string().trim().min(2).max(120).optional(),
    rol: rolSchema.optional(),
    activo: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.nombre !== undefined ||
      data.rol !== undefined ||
      data.activo !== undefined,
    { message: 'Debés especificar al menos un campo para actualizar.' }
  );

export const createDisciplinaSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre de la disciplina es obligatorio.' })
    .trim()
    .min(2, 'Ingresá al menos 2 caracteres.')
    .max(80, 'Máximo 80 caracteres.'),
});

export const updateDisciplinaSchema = z
  .object({
    nombre: z.string().trim().min(2).max(80).optional(),
    activa: z.boolean().optional(),
  })
  .refine((d) => d.nombre !== undefined || d.activa !== undefined, {
    message: 'Debés indicar nombre o estado activa.',
  });

export const updateLibroSchema = z
  .object({
    titulo: z.string().trim().min(2, 'El título es obligatorio.').max(200).optional(),
    autor: z.string().trim().min(2, 'La autoría es obligatoria.').max(160).optional(),
    subtitulo: z.string().trim().max(400).optional(),
    disciplinaId: z.number().int().positive().optional(),
    pielPredeterminada: pielSchema.optional(),
    activo: z.boolean().optional(),
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), {
    message: 'Debés enviar al menos un campo para modificar.',
  });

export const iniciarIngestaSchema = z.object({
  nombreArchivo: z
    .string({ required_error: 'El nombre del archivo es obligatorio.' })
    .trim()
    .min(5, 'Nombre de archivo inválido.')
    .refine((name) => name.toLowerCase().endsWith('.pdf'), {
      message: 'Solo se admiten archivos con extensión .pdf.',
    }),
  tamanoBytes: z
    .number({ required_error: 'El tamaño del archivo es obligatorio.' })
    .int()
    .positive('El archivo está vacío.')
    .max(500 * 1024 * 1024, 'El tamaño máximo permitido es 500 MB.'),
  totalBloques: z.number().int().min(1).max(100).default(20),
});

export const finalizarIngestaSchema = z.object({
  titulo: z
    .string({ required_error: 'El título es obligatorio.' })
    .trim()
    .min(2, 'El título debe tener al menos 2 caracteres.')
    .max(200),
  autor: z
    .string({ required_error: 'La autoría es obligatoria.' })
    .trim()
    .min(2, 'La autoría debe tener al menos 2 caracteres.')
    .max(160),
  subtitulo: z.string().trim().max(400).optional().default(''),
  disciplinaId: z.number().int().positive('Seleccioná una disciplina válida.'),
  pielPredeterminada: pielSchema.default('marfil'),
  usarIA: z.boolean().optional().default(true),
});

export const upsertProgresoSchema = z.object({
  capituloIndex: z.number().int().min(0).default(0),
  renglonIndex: z.number().int().min(0),
  pielPreferida: pielSchema.optional(),
  tamanoFuente: z.number().int().min(17).max(31).optional(),
});

export const createNotaSchema = z.object({
  capituloIndex: z.number().int().min(0).default(0),
  renglonIndex: z.number().int().min(0),
  contenido: z.string().trim().max(2000).default(''),
  esMarcador: z.boolean().default(true),
});

export const updateNotaSchema = z
  .object({
    contenido: z.string().trim().max(2000).optional(),
    esMarcador: z.boolean().optional(),
  })
  .refine((d) => d.contenido !== undefined || d.esMarcador !== undefined, {
    message: 'Indicá el contenido o estado de marcador.',
  });
