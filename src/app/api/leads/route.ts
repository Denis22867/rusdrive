import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { addLead, dataDir, type LeadRecord, updateLead } from '@/lib/server/store';
import { boundedBody, clientKey, endpoint, HttpError, rateLimit, requireOrigin } from '@/lib/server/security';
import { imageFormat } from '@/lib/server/validation';
import { notifyTelegram } from '@/lib/server/telegram';
export const runtime = 'nodejs';
export async function POST(request: Request) { return endpoint(async () => {
  requireOrigin(request); rateLimit(`leads:${clientKey(request)}`, 5, 10 * 60 * 1000);
  const bytes = await boundedBody(request, 5 * 1024 * 1024 + 64 * 1024);
  let form: FormData;
  try { form = await new Request(request.url, { method: 'POST', headers: { 'Content-Type': request.headers.get('content-type') ?? '' }, body: new Uint8Array(bytes) }).formData(); }
  catch { throw new HttpError(400, 'Не удалось прочитать форму.'); }
  if (form.get('website')) throw new HttpError(400, 'Не удалось отправить форму.');
  const started = Number(form.get('startedAt'));
  if (!started || Date.now() - started < 1500 || Date.now() - started > 24 * 60 * 60 * 1000) throw new HttpError(400, 'Обновите страницу и заполните форму ещё раз.');
  if (!['on','true','1'].includes(String(form.get('consent')))) throw new HttpError(400, 'Подтвердите согласие на обработку персональных данных.');
  function field(key: string, maximum: number, required = false) {
    const value = form.get(key); if (value !== null && typeof value !== 'string') throw new HttpError(400, 'Проверьте поля формы.');
    const clean = (value ?? '').trim();
    if (clean.length > maximum || (required && !clean)) throw new HttpError(400, 'Проверьте заполнение обязательных полей.');
    return clean;
  }
  const payload = { name: field('name',100,true), phone: field('phone',32,true), model:field('model',150,true), year:field('year',4), city:field('city',150), comment:field('comment',3000) };
  const digits = payload.phone.replace(/\D/g,'');
  if (digits.length < 10 || digits.length > 15 || !/^[+\d\s()-]+$/.test(payload.phone)) throw new HttpError(400, 'Укажите корректный номер телефона.');
  if (payload.year && (!/^\d{4}$/.test(payload.year) || Number(payload.year) < 1990 || Number(payload.year) > new Date().getFullYear() + 1)) throw new HttpError(400, 'Проверьте год выпуска.');
  const lead: LeadRecord = { id:randomUUID(), payload, status:'new', photo:null, notification:'not_configured', createdAt: new Date().toISOString() };
  const file = form.get('photo'); let attachment: {bytes:Buffer;type:string;name:string}|undefined;
  if (file instanceof File && file.size) {
    if (file.size > 5 * 1024 * 1024) throw new HttpError(413, 'Фотография должна быть не больше 5 МБ.');
    const photoBytes = Buffer.from(await file.arrayBuffer()); const format = imageFormat(photoBytes);
    if (!format) throw new HttpError(400, 'Фотография должна быть в формате JPG, PNG или WebP.');
    lead.photo = `${lead.id}.${format.extension}`;
    await mkdir(path.join(dataDir,'attachments'),{recursive:true});
    await writeFile(path.join(dataDir,'attachments',lead.photo),photoBytes,{mode:0o600});
    attachment = { bytes:photoBytes, type:format.type, name:lead.photo };
  }
  try { await addLead(lead); }
  catch(error) {
    if (lead.photo) await unlink(path.join(dataDir,'attachments',lead.photo)).catch(() => undefined);
    throw error;
  }
  const notification = await notifyTelegram(lead,attachment);
  // Telegram is secondary: a failed notification must never reject a saved request.
  try { await updateLead(lead.id,{notification}); } catch { /* The lead is already safely stored. */ }
  return NextResponse.json({ ok:true, id:lead.id },{status:201});
}); }
