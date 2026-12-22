import { db } from '@/lib/db';
import { HttpError, handle } from '@/lib/http';
export const dynamic = 'force-dynamic';

/** Serves an uploaded dish photo. The URL carries ?v=<timestamp>, so browsers may cache it for a year. */
export const GET = handle(async (_req, ctx) => {
  const { id } = await ctx.params;
  if (id !== 'logo' && !/^m\d{1,5}$/.test(id)) throw new HttpError(404, 'Not found.', 'not_found');
  const p = await db.dishPhoto.findUnique({ where: { id } });
  if (!p) throw new HttpError(404, 'Not found.', 'not_found');
  return new Response(new Uint8Array(p.data), { headers: { 'content-type': p.type, 'cache-control': 'public, max-age=31536000, immutable', 'content-disposition': 'inline' } });
});
