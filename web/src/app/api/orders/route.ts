import { db } from '@/lib/db';
import { handle, json, readBody, HttpError } from '@/lib/http';
import { requireStaff, assertCan } from '@/lib/auth';
import { createOrderSchema, eraseSchema } from '@/lib/schemas';
import { createStaffOrder, toClient, audit, actorOf } from '@/lib/orders';
export const dynamic = 'force-dynamic';

export const POST = handle(async (req) => {
  const me = await requireStaff('order.create');
  const input = await readBody(req, createOrderSchema);
  if (input.discVal > 0) assertCan(me, 'order.discount');
  const o = await createStaffOrder(me, input);
  return json({ order: toClient(o) }, 201);
});

/** Manager-only: erase all sales data (after exporting a backup). */
export const DELETE = handle(async (req) => {
  const me = await requireStaff('data.erase');
  await readBody(req, eraseSchema);
  const n = await db.$transaction(async (tx) => {
    const c = await tx.order.count();
    await tx.order.deleteMany({});
    await tx.counter.update({ where: { id: 'main' }, data: { order: 0, kot: 0 } });
    await tx.setting.update({ where: { id: 1 }, data: { epoch: { increment: 1 } } });
    await audit(tx, actorOf(me), 'Sales data erased', 'orders', '', undefined, { removed: c });
    return c;
  });
  if (n < 0) throw new HttpError(500, 'unreachable');
  return json({ removed: n });
});
