import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { ApiError } from '@/lib/errors';
import { recibirBloquePdf } from '@/services/ingesta.service';

export async function PUT(
  req: Request,
  context: { params: Promise<{ token: string; indice: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { token, indice } = await context.params;
    const idxNum = Number(indice);
    if (!Number.isInteger(idxNum) || idxNum < 0) {
      throw new ApiError(422, 'VALIDACION', 'Índice de bloque inválido.', [
        { campo: 'indice', mensaje: 'Debe ser un entero mayor o igual a 0.' },
      ]);
    }

    const contentType = req.headers.get('content-type') || '';
    let buffer: Buffer;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('chunk') || formData.get('file');
      if (!file || typeof file === 'string') {
        throw new ApiError(422, 'ARCHIVO_NO_VALIDO', 'Falta el binario del bloque.');
      }
      buffer = Buffer.from(await file.arrayBuffer());
    } else {
      const ab = await req.arrayBuffer();
      buffer = Buffer.from(ab);
    }

    const res = await recibirBloquePdf(actor, token, idxNum, buffer);
    return NextResponse.json(res, { status: 200 });
  });
}
