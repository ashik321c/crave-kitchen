import { handle, json, readBody } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { reviewSchema } from '@/lib/schemas';
import { acceptPending, rejectPending, toClient } from '@/lib/orders';
export const dynamic = 'force-dynamic';

export const POST = handle(async (req, ctx) => {
  const me = await requireStaff('order.review');
  const { id } = await ctx.params;
  const { decision } = await readBody(req, reviewSchema);
  if (decision === 'reject') { await rejectPending(me, id); return json({ ok: true }); }
  const o = await acceptPending(me, id);
  return json({ order: toClient(o) });
});
