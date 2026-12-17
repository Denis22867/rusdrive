import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
export const COOKIE = 'rusdrive_admin';
export const SESSION_SECONDS = 8 * 60 * 60;
export function configured() { return Boolean(process.env.ADMIN_PASSWORD_HASH && (process.env.ADMIN_SESSION_SECRET?.length ?? 0) >= 32); }
export function passwordMatches(password: string) {
  try {
    const [salt, expected] = (process.env.ADMIN_PASSWORD_HASH ?? '').split(':');
    if (!/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(expected)) return false;
    return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(expected, 'hex'));
  } catch { return false; }
}
function signature(payload: string) { return createHmac('sha256', process.env.ADMIN_SESSION_SECRET!).update(`${process.env.ADMIN_PASSWORD_HASH}:${payload}`).digest('base64url'); }
export function createSession() {
  const payload = `${Math.floor(Date.now() / 1000) + SESSION_SECONDS}.${randomBytes(16).toString('hex')}`;
  return `${payload}.${signature(payload)}`;
}
export function verifySession(value: string) {
  if (!configured()) return false;
  const parts = value.split('.');
  if (parts.length !== 3) return false;
  const [expires, nonce, hash] = parts;
  if (!/^\d{10,12}$/.test(expires) || !/^[a-f0-9]{32}$/.test(nonce) || !/^[A-Za-z0-9_-]{43}$/.test(hash)) return false;
  const expected = signature(`${expires}.${nonce}`);
  const expiry = Number(expires);
  return expiry > Date.now() / 1000 && expiry <= Date.now() / 1000 + SESSION_SECONDS + 5 && hash.length === expected.length && timingSafeEqual(Buffer.from(hash), Buffer.from(expected));
}
export async function authenticated() { return verifySession((await cookies()).get(COOKIE)?.value ?? ''); }
export async function requireAdmin() { if (!(await authenticated())) throw new HttpError(401, 'Войдите в административную панель.'); }
export function requireOrigin(request: Request) {
  const origin = request.headers.get('origin');
  // Next's internal URL can use localhost even when the browser uses 127.0.0.1.
  // Host is browser-controlled, unlike forwarded headers which require a trusted proxy.
  const url = new URL(request.url);
  const expected = process.env.APP_URL ? new URL(process.env.APP_URL).origin : `${url.protocol}//${request.headers.get('host') || url.host}`;
  if (!origin || origin !== expected) throw new HttpError(403, 'Запрос с другого сайта отклонён. Обновите страницу.');
}
const state = globalThis as unknown as { rusdriveLimits?: Map<string, { count: number; until: number }> };
export function rateLimit(key: string, maximum: number, windowMs: number) {
  const limits = state.rusdriveLimits ??= new Map();
  const now = Date.now();
  if (limits.size > 2000) for (const [k,v] of limits) if (v.until < now) limits.delete(k);
  let entry = limits.get(key);
  if (!entry || entry.until < now) { entry = { count: 0, until: now + windowMs }; limits.set(key, entry); }
  if (++entry.count > maximum) throw new HttpError(429, 'Слишком много попыток. Попробуйте позже.');
}
// Set TRUST_PROXY=true only behind a trusted reverse proxy that replaces client headers.
export function clientKey(request: Request) {
  return process.env.TRUST_PROXY === 'true' ? (request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown') : 'local';
}
export async function boundedBody(request: Request, limit: number) {
  if (Number(request.headers.get('content-length') ?? 0) > limit) throw new HttpError(413, 'Слишком большой файл или запрос.');
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, 'Пустой запрос.');
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > limit) { await reader.cancel(); throw new HttpError(413, 'Слишком большой файл или запрос.'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks);
}
export async function jsonBody(request: Request, limit = 1024 * 1024) {
  try { return JSON.parse((await boundedBody(request, limit)).toString('utf8')) as unknown; }
  catch(error) { if (error instanceof HttpError) throw error; throw new HttpError(400, 'Некорректный формат данных.'); }
}
export async function endpoint(action: () => Promise<Response>) {
  try { return await action(); }
  catch (error) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('RUSDRIVE: server operation failed', error instanceof Error ? error.name : 'UnknownError');
    return NextResponse.json({ error: 'Не удалось сохранить данные. Попробуйте позже или свяжитесь с сервисом.' }, { status: 500 });
  }
}
