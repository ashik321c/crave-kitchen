import { db } from '@/lib/db';
import { handle, json, HttpError, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate';
export const dynamic = 'force-dynamic';

/** Public: status of the orders this phone sent (only orders of this table that came from QR). */
export const GET = handle(async (req) => {
  rateLimit('pub-status:' + clientIp(req), 120, 60_000);
  const sp = req.nextUrl.searchParams;
  const token = sp.get('token') || '';
  const ids = (sp.get('ids') || '').split(',').filter((x) => /^[a-z0-9]{10,40}$/.test(x)).slice(0, 10);
  const t = await db.diningTable.findUnique({ where: { token } });
  if (!t) throw new HttpError(404, 'This QR code is not valid.', 'bad_token');
  if (!ids.length) return json({ orders: [] });
  const rows = await db.order.findMany({ where: { id: { in: ids }, tableId: t.id, source: 'qr' }, include: { items: { select: { serveDirect: true, qty: true, name: true, size: true } } } });
  const parents = await db.order.findMany({ where: { id: { in: rows.map((r) => r.mergedInto).filter((x): x is string => !!x) } }, select: { id: true, status: true, ks: true, no: true } });
  const pm = new Map(parents.map((p) => [p.id, p]));
  return json({
    orders: rows.map((r) => {
      const p = r.mergedInto ? pm.get(r.mergedInto) : null;
      return { ref: r.id, directOnly: r.items.every(i => i.serveDirect), status: p ? p.status : r.status, ks: p ? p.ks : r.ks, bill: p ? p.no : r.no, merged: !!p, total: r.total, createdAt: r.createdAt.getTime(), items: r.items.map((i) => i.qty + '× ' + i.name + (i.size ? ' (' + i.size + ')' : '')) };
    }),
  });
});
