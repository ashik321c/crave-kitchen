import { NextResponse, type NextRequest } from 'next/server';
import type { ZodType } from 'zod';

export class HttpError extends Error {
  constructor(public status: number, message: string, public code = 'error') {
    super(message);
  }
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'cache-control': 'no-store' } });
}

type Ctx = { params: Promise<Record<string, string>> };
type Handler = (req: NextRequest, ctx: Ctx) => Promise<Response>;

/** Wraps every API route: origin check + size cap on writes, consistent error responses, no stack traces to clients. */
export function handle(fn: Handler, opts: { maxBytes?: number } = {}) {
  const cap = opts.maxBytes ?? 64 * 1024;
  return async (req: NextRequest, ctx: Ctx) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        checkOrigin(req);
        const len = Number(req.headers.get('content-length') || 0);
        if (len > cap) throw new HttpError(413, 'Request too large.', 'too_large');
      }
      return await fn(req, ctx);
    } catch (e: unknown) {
      if (e instanceof HttpError) return json({ error: e.message, code: e.code }, e.status);
      const err = e as { code?: string; cause?: { code?: string }; message?: string };
      if (err?.code === 'P2002' || err?.cause?.code === '23505' || /one_open_bill_per_table/.test(String(err?.message))) {
        return json({ error: 'That table already has an open bill.', code: 'table_busy' }, 409);
      }
      console.error('[api]', req.method, req.nextUrl.pathname, e);
      return json({ error: 'Something went wrong. Please try again.', code: 'server' }, 500);
    }
  };
}

function checkOrigin(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (!origin) return;
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  let oh = '';
  try { oh = new URL(origin).host; } catch { throw new HttpError(403, 'Request blocked.', 'origin'); }
  if (oh !== host) throw new HttpError(403, 'Cross-site request blocked.', 'origin');
}

export async function readBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try { raw = await req.json(); } catch { throw new HttpError(400, 'Invalid request body.', 'bad_json'); }
  const r = schema.safeParse(raw);
  if (!r.success) {
    const msg = r.error.issues.slice(0, 3).map((i) => (i.path.join('.') || 'body') + ': ' + i.message).join('; ');
    throw new HttpError(400, 'Invalid input — ' + msg, 'invalid');
  }
  return r.data;
}

export function clientIp(req: NextRequest) {
  return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
}
