import { db } from '@/lib/db';
import { handle, json, readBody, HttpError } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { availSchema } from '@/lib/schemas';
import { audit, actorOf } from '@/lib/orders';
export const dynamic = 'force-dynamic';

export const POST = handle(async (req, ctx) => {
  const me = await requireStaff('menu.avail');
  const { id } = await ctx.params;
  const { avail } = await readBody(req, availSchema);
  await db.$transaction(async (tx) => {
    const m = await tx.menuItem.findUnique({ where: { id } });
    if (!m) throw new HttpError(404, 'Dish not found.', 'not_found');
    if (avail && m.price <= 0) throw new HttpError(409, 'An owner must enter a price first.', 'price_required');
    await tx.menuItem.update({ where: { id }, data: { avail } });
    await audit(tx, actorOf(me), avail ? 'Dish back on menu' : 'Dish sold out', 'menu', m.name);
  });
  return json({ ok: true });
});
