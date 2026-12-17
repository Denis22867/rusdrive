import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { initialContent, type Content } from '@/lib/content';
import { database } from './db';
import type { Prisma } from '@/generated/prisma/client';

export type LeadRecord = {
  id: string; payload: { name: string; phone: string; model: string; year: string; city: string; comment: string };
  status: string; photo: string | null; notification: string; createdAt: string;
};
type Store = { content: Content; leads: LeadRecord[] };
// Runtime storage is mounted separately; never trace personal data into the build.
export const dataDir = path.resolve(/* turbopackIgnore: true */ process.env.RUSDRIVE_DATA_DIR || path.join(process.cwd(), '.data'));
const storePath = path.join(dataDir, 'store.json');
const shared = globalThis as unknown as { rusdriveQueue?: Promise<unknown> };

async function localStore(): Promise<Store> {
  try { return JSON.parse(await readFile(storePath, 'utf8')) as Store; }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return { content: structuredClone(initialContent), leads: [] };
  }
}
async function mutate<T>(fn: (store: Store) => T): Promise<T> {
  const task = (shared.rusdriveQueue ?? Promise.resolve()).then(async () => {
    const store = await localStore();
    const result = fn(store);
    await mkdir(dataDir, { recursive: true });
    const temporary = `${storePath}.${randomUUID()}.tmp`;
    await writeFile(temporary, JSON.stringify(store, null, 2), { mode: 0o600 });
    await rename(temporary, storePath);
    return result;
  });
  shared.rusdriveQueue = task.catch(() => undefined);
  return task;
}
export async function getContent(): Promise<Content> {
  const db = database();
  if (!db) return (await localStore()).content;
  const row = await db.siteContent.findUnique({ where: { id: 'main' } });
  return row ? row.data as unknown as Content : structuredClone(initialContent);
}
export const readContent = getContent;
export async function setContent(content: Content) {
  const db = database();
  if (db) await db.siteContent.upsert({ where: { id: 'main' }, create: { id: 'main', data: content as unknown as Prisma.InputJsonValue }, update: { data: content as unknown as Prisma.InputJsonValue } });
  else await mutate(store => { store.content = content; });
}
export async function addLead(lead: LeadRecord) {
  const db = database();
  if (db) await db.lead.create({ data: { ...lead, createdAt: new Date(lead.createdAt) } });
  else await mutate(store => { store.leads.unshift(lead); });
}
export async function listLeads(): Promise<LeadRecord[]> {
  const db = database();
  if (!db) return (await localStore()).leads;
  return (await db.lead.findMany({ orderBy: { createdAt: 'desc' } })).map(row => ({ ...row, payload: row.payload as unknown as LeadRecord['payload'], createdAt: row.createdAt.toISOString() }));
}
export async function updateLead(id: string, patch: { status?: string; notification?: string }) {
  const db = database();
  if (db) { const result = await db.lead.updateMany({ where: { id }, data: patch }); return result.count > 0; }
  return mutate(store => {
    const lead = store.leads.find(item => item.id === id);
    if (!lead) return false;
    Object.assign(lead, patch); return true;
  });
}
