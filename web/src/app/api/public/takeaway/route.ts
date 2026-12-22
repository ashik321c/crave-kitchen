import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { handle, json, readBody, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate';
import { takeawaySchema } from '@/lib/schemas';
import { createTakeawayOrder, sha256 } from '@/lib/orders';
export const dynamic = 'force-dynamic';

/** Customer places a takeaway order from the public menu link. Always waits for staff approval. */
export const POST = handle(async (req) => {
  const ip = clientIp(req);
  rateLimit('pub-take-ip:' + ip, 4, 10 * 60_000, 'You have sent several orders. Please wait a few minutes or call us.');
  const { items, name, phone } = await readBody(req, takeawaySchema);
  rateLimit('pub-take-phone:' + phone, 3, 30 * 60_000, 'Several orders were sent with this phone number. Please wait or call us.');
  const { o, key } = await createTakeawayOrder(items, name, phone);
  return json({ ref: o.id, key, status: o.status }, 201);
});

/** Status of this phone's takeaway orders. Each order needs its private key (?o=ref.key,ref.key). */
export const GET = handle(async (req) => {
  rateLimit('pub-take-status:' + clientIp(req), 120, 60_000);
  const pairs = (req.nextUrl.searchParams.get('o') || '').split(',').map((x) => x.split('.')).filter((p) => p.length === 2 && /^[a-z0-9]{10,40}$/.test(p[0]) && /^[A-Za-z0-9_-]{20,40}$/.test(p[1])).slice(0, 5);
  if (!pairs.length) return json({ orders: [] });
  const rows = await db.order.findMany({ where: { id: { in: pairs.map((p) => p[0]) }, type: 'take', source: 'qr' }, include: { items: { select: { serveDirect: true, qty: true, name: true, size: true } } } });
  const keyOf = new Map(pairs.map((p) => [p[0], sha256(p[1])]));
  const same = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
  return json({
    orders: rows.filter((r) => r.pickKey && same(r.pickKey, keyOf.get(r.id) || '')).map((r) => ({
      ref: r.id, directOnly: r.items.every(i => i.serveDirect), status: r.status, ks: r.ks, bill: r.no, merged: false, total: r.total, createdAt: r.createdAt.getTime(),
      items: r.items.map((i) => i.qty + '× ' + i.name + (i.size ? ' (' + i.size + ')' : '')),
    })),
  });
});
