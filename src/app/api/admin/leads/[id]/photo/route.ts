import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { dataDir, listLeads } from '@/lib/server/store';
import { endpoint, HttpError, requireAdmin } from '@/lib/server/security';
import { imageFormat } from '@/lib/server/validation';
export const dynamic = 'force-dynamic';
export async function GET(_request: Request, context: { params: Promise<{id:string}> }) { return endpoint(async () => {
  await requireAdmin(); const {id} = await context.params;
  const lead = (await listLeads()).find(row => row.id === id);
  if (!lead?.photo || !/^[a-zA-Z0-9-]+\.(jpg|png|webp)$/.test(lead.photo)) throw new HttpError(404, 'Фотография не найдена.');
  const bytes = await readFile(path.join(dataDir, 'attachments', lead.photo));
  const format = imageFormat(bytes); if (!format) throw new HttpError(404, 'Фотография не найдена.');
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': format.type, 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff', 'Content-Disposition':'inline' } });
}); }
