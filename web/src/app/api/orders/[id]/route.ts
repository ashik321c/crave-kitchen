import { handle, json, readBody } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { can } from '@/lib/policy';
import { opSchema } from '@/lib/schemas';
import { applyOp, forWorker, toClient } from '@/lib/orders';
export const dynamic = 'force-dynamic';

export const PATCH = handle(async (req, ctx) => {
  const me = await requireStaff('state.read');
  const { id } = await ctx.params;
  const input = await readBody(req, opSchema);
  const o = await applyOp(me, id, input, (a) => can(me.role, a));
  return json({ order: me.role === 'worker' ? forWorker(o) : toClient(o) });
});
