import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { boundedBody, endpoint, HttpError, requireAdmin, requireOrigin } from '@/lib/server/security';
import { imageFormat } from '@/lib/server/validation';
import { dataDir } from '@/lib/server/store';
export async function POST(request: Request) { return endpoint(async () => {
  requireOrigin(request); await requireAdmin();
  const bytes = await boundedBody(request, 5 * 1024 * 1024 + 64 * 1024);
  let form: FormData;
  try { form = await new Request(request.url, { method: 'POST', headers: { 'Content-Type': request.headers.get('content-type') ?? '' }, body: new Uint8Array(bytes) }).formData(); }
  catch { throw new HttpError(400, 'Выберите изображение JPG, PNG или WebP до 5 МБ.'); }
  const file = form.get('photo') ?? form.get('file');
  if (!(file instanceof File) || !file.size || file.size > 5 * 1024 * 1024) throw new HttpError(400, 'Выберите изображение JPG, PNG или WebP до 5 МБ.');
  const content = Buffer.from(await file.arrayBuffer()); const format = imageFormat(content);
  if (!format) throw new HttpError(400, 'Разрешены только JPG, PNG и WebP.');
  const name = `${randomUUID()}.${format.extension}`;
  const target = path.join(dataDir, 'media'); await mkdir(target, { recursive: true }); await writeFile(path.join(target,name), content);
  return NextResponse.json({ url: `/api/media/${name}` });
}); }
