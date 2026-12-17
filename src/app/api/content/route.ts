import { NextResponse } from 'next/server';
import { getContent, setContent } from '@/lib/server/store';
import { endpoint, jsonBody, requireAdmin, requireOrigin } from '@/lib/server/security';
import { validateContent } from '@/lib/server/validation';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET() { return endpoint(async () => NextResponse.json(await getContent(), { headers: { 'Cache-Control': 'no-store' } })); }
export async function PUT(request: Request) { return endpoint(async () => {
  requireOrigin(request); await requireAdmin(); const content = validateContent(await jsonBody(request)); await setContent(content); return NextResponse.json({ ok: true });
}); }
