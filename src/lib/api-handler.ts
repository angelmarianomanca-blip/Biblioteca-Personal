import { NextResponse } from 'next/server';
import { ApiError } from './errors';

export function errorToResponse(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          ...(err.details && err.details.length > 0 ? { details: err.details } : {}),
        },
      },
      { status: err.status }
    );
  }

  console.error('[LUMEN API ERROR]', err);
  return NextResponse.json(
    {
      error: {
        code: 'ERROR_INTERNO',
        message: 'Ocurrió un error inesperado en el servidor.',
      },
    },
    { status: 500 }
  );
}

export async function parseJsonBody<T = unknown>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new ApiError(400, 'JSON_INVALIDO', 'El cuerpo de la solicitud no es JSON válido.');
  }
}

export function parseIntParam(value: string, label = 'id'): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new ApiError(422, 'VALIDACION', `Parámetro ${label} inválido.`, [
      { campo: label, mensaje: 'Debe ser un entero positivo.' },
    ]);
  }
  return num;
}

export async function apiHandler(
  fn: () => Promise<NextResponse | Response>
): Promise<NextResponse | Response> {
  try {
    return await fn();
  } catch (err) {
    return errorToResponse(err);
  }
}
