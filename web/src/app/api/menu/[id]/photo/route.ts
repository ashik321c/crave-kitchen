import { db } from '@/lib/db';
import { handle, json, readBody, HttpError } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { photoSchema } from '@/lib/schemas';
import { audit, actorOf } from '@/lib/orders';
export const dynamic = 'force-dynamic';

const TYPES: Record<string, (b: Buffer) => boolean> = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
};

/** Manager uploads a dish photo (already shrunk on the phone). Stored in the database. */
export const POST = handle(async (req, ctx) => {
  const me = await requireStaff('config.write');
  const { id } = await ctx.params;
  const { data } = await readBody(req, photoSchema);
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(data);
  if (!m) throw new HttpError(400, 'Please choose a JPG, PNG or WebP photo.', 'bad_photo');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 400_000) throw new HttpError(413, 'That photo is too large. Please choose a smaller one.', 'too_large');
  if (!TYPES[m[1]](buf)) throw new HttpError(400, 'That file is not a valid photo.', 'bad_photo');
  const item = await db.menuItem.findUnique({ where: { id } });
  if (!item) throw new HttpError(404, 'Dish not found.', 'not_found');
  const updated = await db.$transaction(async (tx) => {
    const p = await tx.dishPhoto.upsert({ where: { id }, update: { type: m[1], data: buf }, create: { id, type: m[1], data: buf } });
    const photo = `/api/photo/${id}?v=${p.updatedAt.getTime()}`;
    await tx.menuItem.update({ where: { id }, data: { photo } });
    await audit(tx, actorOf(me), 'Dish photo changed', 'menu', item.name, undefined, { bytes: buf.length });
    return photo;
  });
  return json({ photo: updated });
}, { maxBytes: 600_000 });

/** Remove the photo (the dish shows a placeholder). */
export const DELETE = handle(async (_req, ctx) => {
  const me = await requireStaff('config.write');
  const { id } = await ctx.params;
  const item = await db.menuItem.findUnique({ where: { id } });
  if (!item) throw new HttpError(404, 'Dish not found.', 'not_found');
  await db.$transaction(async (tx) => {
    await tx.dishPhoto.deleteMany({ where: { id } });
    await tx.menuItem.update({ where: { id }, data: { photo: '' } });
    await audit(tx, actorOf(me), 'Dish photo removed', 'menu', item.name);
  });
  return json({ photo: '' });
});
