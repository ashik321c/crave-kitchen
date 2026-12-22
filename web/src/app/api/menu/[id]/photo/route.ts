import { db } from '@/lib/db';
import { handle, json, readBody, HttpError } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { photoSchema } from '@/lib/schemas';
import { audit, actorOf } from '@/lib/orders';
import { decodePhoto } from '@/lib/dish-photo';
export const dynamic = 'force-dynamic';

/** Manager uploads a dish photo (already shrunk on the phone). Stored in the database. */
export const POST = handle(async (req, ctx) => {
  const me = await requireStaff('config.write');
  const { id } = await ctx.params;
  const { data } = await readBody(req, photoSchema);
  const { type, data: buf } = decodePhoto(data);
  const item = await db.menuItem.findUnique({ where: { id } });
  if (!item) throw new HttpError(404, 'Dish not found.', 'not_found');
  const updated = await db.$transaction(async (tx) => {
    const p = await tx.dishPhoto.upsert({ where: { id }, update: { type, data: buf }, create: { id, type, data: buf } });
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
