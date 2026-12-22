import { appearance } from '@/lib/appearance';
import { db } from '@/lib/db';
import { handle, json } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { toClient, withItems } from '@/lib/orders';
export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  await requireStaff('data.export');
  const [s, menu, tables, orders, counter] = await Promise.all([
    db.setting.findUnique({ where: { id: 1 } }),
    db.menuItem.findMany({ orderBy: { sort: 'asc' } }),
    db.diningTable.findMany({ orderBy: { sort: 'asc' }, select: { id: true, name: true, zone: true, seats: true } }),
    db.order.findMany({ where: { status: { in: ['running', 'paid', 'cancelled'] } }, include: withItems, orderBy: { createdAt: 'asc' } }),
    db.counter.findUnique({ where: { id: 'main' } }),
  ]);
  return json({
    v: 1,
    settings: { appearance: appearance(s), name: s?.name, address: s?.address, phone: s?.phone, gstin: s?.gstin, gstRate: (s?.gstBp ?? 500) / 100, currency: s?.currency },
    menu: menu.map((m) => ({ id: m.id, name: m.name, price: m.price, cat: m.cat, veg: m.veg, avail: m.avail, serveDirect: m.serveDirect })),
    tables, orders: orders.map(toClient), counters: { order: counter?.order ?? 0, kot: counter?.kot ?? 0 }, audit: [],
  });
});
