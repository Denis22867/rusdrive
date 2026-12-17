import { NextResponse } from 'next/server';
import { clientKey, configured, COOKIE, createSession, endpoint, HttpError, jsonBody, passwordMatches, rateLimit, requireOrigin, SESSION_SECONDS } from '@/lib/server/security';
export const runtime = 'nodejs';
export async function POST(request: Request) { return endpoint(async () => {
  requireOrigin(request); rateLimit(`login:${clientKey(request)}`, 8, 15 * 60 * 1000);
  if (!configured()) throw new HttpError(503, 'Вход ещё не настроен. Выполните pnpm admin:setup на сервере.');
  const body = await jsonBody(request, 2048) as { password?: unknown };
  if (!body || typeof body.password !== 'string' || body.password.length > 256 || !passwordMatches(body.password)) throw new HttpError(401, 'Неверный пароль.');
  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE, createSession(), { httpOnly: true, sameSite: 'strict', secure: new URL(request.url).protocol === 'https:' || process.env.COOKIE_SECURE === 'true', maxAge: SESSION_SECONDS, path: '/' });
  return response;
}); }
