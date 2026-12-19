import type { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { json } from '@/lib/http';
export const dynamic = 'force-dynamic';

/**
 * Health check. With ?db=1 it also runs one tiny database query. A daily Vercel cron calls that,
 * so the free Supabase database never counts as idle (free projects pause after ~7 days without use).
 */
export async function GET(req: NextRequest) {
  if (req.nextUrl.searchParams.get('db') !== '1') return json({ ok: true, at: Date.now() });
  try {
    await db.$queryRaw`select 1`;
    return json({ ok: true, db: true, at: Date.now() });
  } catch {
    return json({ ok: false, db: false, at: Date.now() }, 503);
  }
}
