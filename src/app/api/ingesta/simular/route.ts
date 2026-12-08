import { NextResponse } from 'next/server';
import { apiHandler, parseJsonBody } from '@/lib/api-handler';
import { requireAuth } from '@/lib/auth';
import { simularIngestaDemo } from '@/services/ingesta.service';

export async function POST(req: Request) {
  return apiHandler(async () => {
    const actor = await requireAuth();
    const body = await parseJsonBody(req);
    const libro = await simularIngestaDemo(actor, body);
    return NextResponse.json({ libro }, { status: 201 });
  });
}
