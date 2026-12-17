import { NextResponse } from 'next/server';
import { listLeads, updateLead } from '@/lib/server/store';
import { endpoint, HttpError, jsonBody, requireAdmin, requireOrigin } from '@/lib/server/security';
export const dynamic = 'force-dynamic';
export async function GET() { return endpoint(async () => { await requireAdmin(); return NextResponse.json({ leads: await listLeads() }, { headers: { 'Cache-Control': 'no-store' } }); }); }
export async function PATCH(request: Request) { return endpoint(async () => {
  requireOrigin(request); await requireAdmin();
  const body = await jsonBody(request, 4096) as { id?: unknown; status?: unknown };
  if (!body || typeof body.id !== 'string' || typeof body.status !== 'string' || !['new','contacted','completed','archived'].includes(body.status)) throw new HttpError(400, 'Некорректный статус заявки.');
  if (!await updateLead(body.id, { status: body.status })) throw new HttpError(404, 'Заявка не найдена.');
  return NextResponse.json({ ok: true });
}); }
