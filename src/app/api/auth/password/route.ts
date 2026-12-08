import { NextResponse } from 'next/server';
import { apiHandler, parseJsonBody } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { cambiarPasswordPropia } from '@/services/auth.service';

export async function PUT(req: Request) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const body = await parseJsonBody(req);
    const result = await cambiarPasswordPropia(actor, body);
    return NextResponse.json(result, { status: 200 });
  });
}
