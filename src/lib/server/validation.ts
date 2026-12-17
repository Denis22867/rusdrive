import type { Content } from '@/lib/content';
import { HttpError } from './security';

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown, limit = 1000): v is string => typeof v === 'string' && v.length <= limit;
const texts = (v: unknown): v is string[] => Array.isArray(v) && v.length <= 30 && v.every(x => text(x, 1000));
export function safeImage(v: unknown) { return text(v, 2000) && (/^\/images\/[a-zA-Z0-9_/-]+\.(jpg|jpeg|png|webp)$/.test(v) && !v.includes('..') || /^\/api\/media\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(v)); }
const fields = (row: Record<string, unknown>, names: string[]) => names.every(k => text(row[k], 5000));
export function validateContent(value: unknown): Content {
  if (!object(value)) throw new HttpError(400, 'Ожидается объект настроек сайта.');
  for (const key of ['cars', 'services', 'reviews', 'works']) if (!Array.isArray(value[key]) || (value[key] as unknown[]).length > 200) throw new HttpError(400, 'Проверьте разделы сайта.');
  const rows = (key: string) => value[key] as unknown[];
  const validIds = (key: string) => { const ids = rows(key).map(r => object(r) && r.id); return ids.every(id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id)) && new Set(ids).size === ids.length; };
  const valid = ['cars','services','reviews','works'].every(validIds)
    && rows('cars').every(c => object(c) && fields(c, ['slug','brand','name','description','price','duration','compatibility']) && /^[a-z0-9-]+$/.test(c.slug as string) && safeImage(c.image) && texts(c.gallery) && c.gallery.every(safeImage) && texts(c.features))
    && new Set(rows('cars').map(c => (c as Record<string,unknown>).slug)).size === rows('cars').length
    && rows('services').every(c => object(c) && fields(c,['title','description','icon']))
    && rows('reviews').every(c => object(c) && fields(c,['name','model','text']) && safeImage(c.image) && typeof c.rating === 'number' && c.rating >= 1 && c.rating <= 5 && typeof c.demo === 'boolean')
    && rows('works').every(c => object(c) && fields(c,['brand','title']) && safeImage(c.image) && ['photo','video'].includes(c.kind as string) && typeof c.demo === 'boolean' && (c.kind !== 'video' || text(c.video,2000) && /^https:\/\/[^\s<>]+\.(mp4|webm)(\?[^\s<>]*)?$/i.test(c.video)))
    && object(value.contacts) && fields(value.contacts,['phone','telegram','whatsapp','address','hours','mapUrl','company','privacyEmail']);
  if (!valid) throw new HttpError(400, 'Проверьте заполнение полей, ссылки на изображения и уникальность адресов моделей.');
  const contacts = value.contacts as Record<string,string>;
  if (['telegram','whatsapp','mapUrl'].some(k => contacts[k] && !/^https:\/\/[^\s<>]+$/.test(contacts[k]))) throw new HttpError(400, 'Ссылки контактов должны начинаться с https://.');
  return value as unknown as Content;
}
export function imageFormat(bytes: Buffer): { type: string; extension: string } | null {
  if (bytes.length >= 12 && bytes.subarray(0,4).toString() === 'RIFF' && bytes.subarray(8,12).toString() === 'WEBP') return { type: 'image/webp', extension: 'webp' };
  if (bytes.length >= 8 && bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return { type: 'image/png', extension: 'png' };
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return { type: 'image/jpeg', extension: 'jpg' };
  return null;
}
