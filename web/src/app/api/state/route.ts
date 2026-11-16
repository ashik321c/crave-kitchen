import { db } from '@/lib/db';
import { handle, json } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { can, permissionsFor } from '@/lib/policy';
import { toClient, withItems } from '@/lib/orders';
export const dynamic = 'force-dynamic';

const LIVE = ['running', 'paid', 'cancelled'];

/** Polled every ~2.5 s by every staff screen. `since` makes it incremental; `cv` skips unchanged menu/config. */
export const GET = handle(async (req) => {
  const me = await requireStaff('state.read');
  const sp = req.nextUrl.searchParams;
  const since = Number(sp.get('since') || 0);
  const now = Date.now();
  const [s, menuMax, tableMax, counter] = await Promise.all([
    db.setting.findUnique({ where: { id: 1 } }),
    db.menuItem.aggregate({ _max: { updatedAt: true } }),
    db.diningTable.aggregate({ _max: { updatedAt: true } }),
    db.counter.findUnique({ where: { id: 'main' } }),
  ]);
  const cv = [s?.updatedAt?.getTime() || 0, menuMax._max.updatedAt?.getTime() || 0, tableMax._max.updatedAt?.getTime() || 0].join('.');
  let config: unknown = undefined;
  if (sp.get('cv') !== cv) {
    const [menu, tables] = await Promise.all([
      db.menuItem.findMany({ orderBy: [{ sort: 'asc' }, { id: 'asc' }] }),
      db.diningTable.findMany({ orderBy: [{ sort: 'asc' }, { id: 'asc' }], select: { id: true, name: true, zone: true, seats: true } }),
    ]);
    config = {
      settings: { name: s?.name || 'CREV KITCHEN', address: s?.address || '', phone: s?.phone || '', gstin: s?.gstin || '', gstRate: (s?.gstBp ?? 500) / 100, currency: s?.currency || '₹', requireApproval: s?.requireApproval ?? true },
      menu: menu.map((m) => ({ id: m.id, name: m.name, price: m.price, cat: m.cat, veg: m.veg, avail: m.avail })),
      tables,
    };
  }
  const where = since > 0
    ? { updatedAt: { gt: new Date(since) }, status: { in: LIVE } }
    : { status: { in: LIVE }, OR: [{ createdAt: { gte: new Date(now - 62 * 86400_000) } }, { status: 'running' }] };
  const [orders, pending, staff] = await Promise.all([
    db.order.findMany({ where, include: withItems, orderBy: { createdAt: 'asc' } }),
    db.order.findMany({ where: { status: 'pending' }, include: withItems, orderBy: { createdAt: 'asc' } }),
    db.staff.findMany({ select: { id: true, name: true } }),
  ]);
  const auditRows = sp.get('audit') === '1' && can(me.role, 'audit.read')
    ? await db.auditLog.findMany({ orderBy: { at: 'desc' }, take: 80 })
    : undefined;
  return json({
    now, cv, epoch: s?.epoch ?? 0, me, permissions: permissionsFor(me.role), config,
    orders: orders.map(toClient), pending: pending.map(toClient),
    counters: { order: counter?.order ?? 0, kot: counter?.kot ?? 0 },
    staff,
    audit: auditRows?.map((a) => ({ at: a.at.getTime(), action: a.action, ref: a.ref, actor: a.actor, detail: a.after ? JSON.stringify(a.after).slice(0, 140) : '' })),
  });
});
