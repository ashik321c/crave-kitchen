import { handle, json, readBody } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { addItemsSchema } from '@/lib/schemas';
import { addItems, toClient } from '@/lib/orders';
export const dynamic = 'force-dynamic';

export const POST = handle(async (req, ctx) => {
  const me = await requireStaff('order.addItems');
  const { id } = await ctx.params;
  const { items } = await readBody(req, addItemsSchema);
  const o = await addItems(me, id, items);
  return json({ order: toClient(o) });
});
