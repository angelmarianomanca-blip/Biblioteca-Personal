import { NextResponse } from 'next/server';
import { apiHandler, parseJsonBody } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { iniciarIngestaPdf } from '@/services/ingesta.service';

export async function POST(req: Request) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const body = await parseJsonBody(req);
    const result = await iniciarIngestaPdf(actor, body);
    return NextResponse.json(result, { status: 201 });
  });
}
