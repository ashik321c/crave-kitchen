import { z } from 'zod';
import { Prisma } from '@/generated/prisma/client';
import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { decodePhoto } from '@/lib/dish-photo';
import { handle, HttpError, json, readBody } from '@/lib/http';
import { menuOut } from '@/lib/menu';
import { actorOf, audit } from '@/lib/orders';
import { configSchema, photoSchema } from '@/lib/schemas';

const itemSchema = configSchema.shape.menu.element.extend({
  id: configSchema.shape.menu.element.shape.id.optional(),
  version: z.number().int().optional(),
  serveDirect: z.boolean(),
  avail: z.boolean(),
  cat: z.string().trim().min(1).max(30),
  photo: photoSchema.shape.data.nullable().optional(),
});

// Save only the edited dish. An omitted photo keeps the original, null removes it.
export const PUT = handle(async req => {
  const me = await requireStaff('config.write');
  const input = await readBody(req, itemSchema);
  const image = typeof input.photo === 'string' ? decodePhoto(input.photo) : null;
  const item = await db.$transaction(async tx => {
    // Serialize menu edits with the existing bulk config writer before allocating IDs.
    await tx.$queryRaw`SELECT id FROM "Setting" WHERE id = 1 FOR UPDATE`;
    const menu = await tx.menuItem.findMany({ select: { id: true, name: true, sort: true } });
    if (menu.some(m => m.id !== input.id && m.name.trim().toLowerCase() === input.name.toLowerCase())) {
      throw new HttpError(409, 'Another item already has this name.');
    }
    const id = input.id ?? 'm' + (1 + Math.max(0, ...menu.map(m => Number(m.id.slice(1)) || 0)));
    if (!input.id && (menu.length >= 500 || id.length > 6)) throw new HttpError(409, 'Menu limit reached.');
    const sizes = input.sizes?.length ? input.sizes : null;
    const data = {
      name: input.name, cat: input.cat, veg: input.veg, avail: input.avail, serveDirect: input.serveDirect,
      price: sizes ? Math.min(...sizes.map(s => s.p)) : input.price, sizes: sizes ?? Prisma.DbNull,
    };
    if (input.id) {
      if (input.version === undefined) throw new HttpError(409, 'Refresh the menu before editing.');
      const changed = await tx.menuItem.updateMany({ where: { id, updatedAt: new Date(input.version) }, data });
      if (!changed.count) throw new HttpError(409, 'This item changed on another screen. Reopen it to review the latest details.');
    } else {
      await tx.menuItem.create({ data: { id, ...data, sort: 1 + Math.max(-1, ...menu.map(m => m.sort)) } });
    }
    if (input.photo !== undefined) {
      let photo = '';
      if (image) {
        const saved = await tx.dishPhoto.upsert({ where: { id }, create: { id, ...image }, update: image });
        photo = `/api/photo/${id}?v=${saved.updatedAt.getTime()}`;
      } else {
        await tx.dishPhoto.deleteMany({ where: { id } });
      }
      await tx.menuItem.update({ where: { id }, data: { photo } });
    }
    await audit(tx, actorOf(me), input.id ? 'Item updated' : 'Item added', 'menu', input.name, undefined, { id, ...data, sizes });
    return tx.menuItem.findUniqueOrThrow({ where: { id } });
  });
  return json({ item: { ...menuOut(item), version: item.updatedAt.getTime() } });
}, { maxBytes: 600_000 });
