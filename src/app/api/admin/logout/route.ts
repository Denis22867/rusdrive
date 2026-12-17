import { NextResponse } from 'next/server';
import { COOKIE, endpoint, requireOrigin } from '@/lib/server/security';
export async function POST(request: Request) { return endpoint(async () => {
  requireOrigin(request); const response = NextResponse.json({ ok: true }); response.cookies.set(COOKIE, '', { path: '/', maxAge: 0, httpOnly: true, sameSite: 'strict' }); return response;
}); }
