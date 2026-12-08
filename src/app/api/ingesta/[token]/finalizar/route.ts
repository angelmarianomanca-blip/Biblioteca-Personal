import { NextResponse } from 'next/server';
import { apiHandler, parseJsonBody } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { finalizarIngestaPdf } from '@/services/ingesta.service';

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const { token } = await context.params;
    const body = await parseJsonBody(req);
    const libro = await finalizarIngestaPdf(actor, token, body);
    return NextResponse.json({ libro }, { status: 201 });
  });
}
