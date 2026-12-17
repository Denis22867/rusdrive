import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

const globalDb = globalThis as unknown as { rusdriveDb?: PrismaClient };
export function database() {
  if (!process.env.DATABASE_URL) return null;
  if (!globalDb.rusdriveDb) globalDb.rusdriveDb = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  return globalDb.rusdriveDb;
}
