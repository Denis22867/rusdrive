import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { dataDir } from '@/lib/server/store';
import { endpoint, HttpError } from '@/lib/server/security';
import { imageFormat } from '@/lib/server/validation';
export const runtime = 'nodejs';
export async function GET(_request: Request, context: { params: Promise<{file:string}> }) { return endpoint(async () => {
  const {file} = await context.params;
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(file)) throw new HttpError(404,'Изображение не найдено.');
  let bytes: Buffer;
  try { bytes = await readFile(path.join(dataDir,'media',file)); } catch { throw new HttpError(404,'Изображение не найдено.'); }
  const format = imageFormat(bytes); if (!format) throw new HttpError(404,'Изображение не найдено.');
  return new Response(new Uint8Array(bytes), {headers:{ 'Content-Type':format.type, 'Cache-Control':'public, max-age=31536000, immutable', 'X-Content-Type-Options':'nosniff' }});
}); }
