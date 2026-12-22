import { z } from 'zod';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { handle, json, readBody } from '@/lib/http';
import { audit, actorOf } from '@/lib/orders';
import { decodePhoto } from '@/lib/dish-photo';
import { appearance } from '@/lib/appearance';

const schema = z.object({
  font: z.enum(['default', 'modern', 'classic', 'rounded', 'mono']),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  logo: z.string().max(550000).nullable().optional(),
});

export const PUT = handle(async req => {
  const me = await requireStaff('config.write');
  const input = await readBody(req, schema);
  const image = typeof input.logo === 'string' ? decodePhoto(input.logo) : null;
  const result = await db.$transaction(async tx => {
    // Omitting the logo preserves it when another device only changes colors or type.
    let logo: string | undefined;
    if (image) {
      const p = await tx.dishPhoto.upsert({ where: { id: 'logo' }, create: { id: 'logo', ...image }, update: image });
      logo = '/api/photo/logo?v=' + p.updatedAt.getTime();
    } else if (input.logo === null) {
      await tx.dishPhoto.deleteMany({ where: { id: 'logo' } });
      logo = '';
    }
    const s = await tx.setting.update({ where: { id: 1 }, data: {
      brandFont: input.font, brandColor: input.color.toLowerCase(), logo,
    } });
    await audit(tx, actorOf(me), 'Appearance updated', 'config', s.name, undefined, appearance(s));
    return appearance(s);
  });
  return json({ appearance: result });
}, { maxBytes: 600000 });
