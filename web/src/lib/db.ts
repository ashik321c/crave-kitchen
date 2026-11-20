import { PrismaClient } from '@/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const g = globalThis as unknown as { __ckPrisma?: PrismaClient };

function make() {
  const url = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL (or SUPABASE_DATABASE_URL) is not set');
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url, max: Number(process.env.DB_POOL_MAX || 5) }) });
}

export const db: PrismaClient = g.__ckPrisma ?? make();
g.__ckPrisma = db;

export type Tx = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];
