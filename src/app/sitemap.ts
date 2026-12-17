import type { MetadataRoute } from 'next';
import { readContent } from '@/lib/server/store';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> { const content = await readContent(); const url = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'; return [{ url, changeFrequency: 'weekly', priority: 1 }, ...content.cars.map(car => ({ url: `${url}/cars/${car.slug}`, changeFrequency: 'monthly' as const, priority: .8 }))]; }
