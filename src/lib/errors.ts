export interface ApiErrorDetail {
  campo: string;
  mensaje: string;
}

export type ErrorCode =
  | 'JSON_INVALIDO'
  | 'NO_AUTENTICADO'
  | 'CREDENCIALES_INVALIDAS'
  | 'SIN_PERMISO'
  | 'NO_ENCONTRADO'
  | 'EMAIL_DUPLICADO'
  | 'DISCIPLINA_DUPLICADA'
  | 'DISCIPLINA_EN_USO'
  | 'BLOQUES_INCOMPLETOS'
  | 'VALIDACION'
  | 'ARCHIVO_NO_VALIDO'
  | 'PDF_SIN_TEXTO_EXTRAIBLE'
  | 'CONTRASENA_ACTUAL_INCORRECTA'
  | 'OPERACION_SOBRE_SI_MISMO'
  | 'ERROR_INTERNO';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly details?: ApiErrorDetail[];

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    details?: ApiErrorDetail[]
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function zodToApiError(zodError: {
  issues: Array<{ path: (string | number)[]; message: string }>;
}): ApiError {
  const details: ApiErrorDetail[] = zodError.issues.map((issue) => ({
    campo: issue.path.join('.') || 'general',
    mensaje: issue.message,
  }));
  return new ApiError(422, 'VALIDACION', 'Hay campos con errores.', details);
}
