import { handle, json, readBody, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate';
import { publicOrderSchema } from '@/lib/schemas';
import { createCustomerOrder } from '@/lib/orders';
export const dynamic = 'force-dynamic';

export const POST = handle(async (req) => {
  const ip = clientIp(req);
  rateLimit('pub-order-ip:' + ip, 8, 10 * 60_000, 'You have sent several orders. Please wait a few minutes or ask a staff member.');
  const { token, items, name } = await readBody(req, publicOrderSchema);
  rateLimit('pub-order-table:' + token, 1, 15_000, 'An order was just sent from this table. Please wait a few seconds.');
  const o = await createCustomerOrder(token, items, name);
  return json({ ref: o.id, status: o.status }, 201);
});
