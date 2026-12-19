import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

/** Supabase's transaction pooler (port 6543) cannot run migrations; the same pooler serves session mode on 5432. */
function sessionMode(url?: string) {
  if (!url) return undefined;
  try { const u = new URL(url); if (u.hostname.endsWith('.pooler.supabase.com') && u.port === '6543') { u.port = '5432'; return u.toString(); } } catch { /* leave as is */ }
  return url;
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  // Migrations use the direct (unpooled) connection. Supabase vars win when set (database moved from Neon to Supabase).
  datasource: { url: sessionMode(process.env.SUPABASE_DIRECT_URL || process.env.SB2_POSTGRES_URL_NON_POOLING || process.env.SB_POSTGRES_URL_NON_POOLING || process.env.SUPABASE_DATABASE_URL) || process.env.DATABASE_URL_UNPOOLED || env('DATABASE_URL') },
});
