import crypto from 'node:crypto';
import { db, type Tx } from './db';
import { HttpError } from './http';
import { calcTotals } from './money';
import type { StaffCtx } from './auth';

export type LineIn = { mid: string; qty: number; note?: string; size?: string };
export type Size = { n: string; p: number };

/** Sizes stored on a menu item (JSON). Anything malformed is ignored. */
export function sizesOf(v: unknown): Size[] {
  return Array.isArray(v) ? v.filter((x): x is Size => !!x && typeof x.n === 'string' && Number.isInteger(x.p) && x.p > 0) : [];
}
export const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
type Actor = { id: string | null; name: string };

export const actorOf = (s: StaffCtx | null): Actor => (s ? { id: s.id, name: s.name } : { id: null, name: 'Customer (QR)' });

const withItems = { items: { orderBy: { pos: 'asc' as const } } };
type OrderFull = NonNullable<Awaited<ReturnType<typeof loadOrder>>>;

async function loadOrder(tx: Tx, id: string) {
  // Serialize all mutations before reading lines or computing totals.
  await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${id} FOR UPDATE`;
  return tx.order.findUnique({ where: { id }, include: withItems });
}

/** Shape the staff app expects (timestamps in ms, gst as %). */
export function toClient(o: OrderFull) {
  return {
    id: o.id,
    no: o.no,
    kotNo: o.kotNo,
    type: o.type,
    tableId: o.tableId,
    customer: o.customer,
    phone: o.phone,
    status: o.status,
    ks: o.ks,
    source: o.source,
    createdAt: o.createdAt.getTime(),
    paidAt: o.paidAt ? o.paidAt.getTime() : null,
    cancelledAt: o.cancelledAt ? o.cancelledAt.getTime() : null,
    method: o.method,
    sub: o.sub,
    disc: o.disc,
    discLabel: o.discLabel,
    tax: o.tax,
    total: o.total,
    gst: o.gstBp / 100,
    by: o.byId || '',
    byName: o.byName,
    items: o.items.map((i) => ({ mid: i.mid, name: i.name, size: i.size, price: i.price, cat: i.cat, veg: i.veg, qty: i.qty, note: i.note, serveDirect: i.serveDirect, done: i.done, kot: i.kot })),
  };
}

/** A prepaid ticket remains on the kitchen board until served. */
export function forWorker(o: OrderFull) {
  const ticket = toClient(o);
  if (o.status !== 'paid') return ticket;
  const { id, no, kotNo, type, tableId, customer, status, ks, createdAt, by, byName } = ticket;
  return { id, no, kotNo, type, tableId, customer, status, ks, createdAt, by, byName,
    items: ticket.items.map(({ mid, name, size, qty, note, serveDirect, done, kot, veg }) =>
      ({ mid, name, size, qty, note, serveDirect, done, kot, veg })) };
}

export async function audit(tx: Tx, actor: Actor, action: string, entity: string, ref: string, before?: unknown, after?: unknown) {
  await tx.auditLog.create({
    data: {
      actor: actor.name,
      staffId: actor.id,
      action,
      entity,
      ref,
      before: before === undefined ? undefined : (JSON.parse(JSON.stringify(before)) as object),
      after: after === undefined ? undefined : (JSON.parse(JSON.stringify(after)) as object),
    },
  });
}

export const billNo = (n: number | null) => 'B' + String(n ?? 0).padStart(4, '0');
export const kotNo = (n: number | null) => 'K' + String(n ?? 0).padStart(4, '0');

/** Prices always come from the database, never from the client. */
async function buildLines(tx: Tx, lines: LineIn[]) {
  const ids = [...new Set(lines.map((l) => l.mid))];
  const menu = await tx.menuItem.findMany({ where: { id: { in: ids } } });
  const byId = new Map(menu.map((m) => [m.id, m]));
  return lines.map((l) => {
    const m = byId.get(l.mid);
    if (!m) throw new HttpError(400, 'A dish in this order no longer exists. Refresh the menu.', 'bad_item');
    if (!m.avail || m.price <= 0) throw new HttpError(409, `${m.name} is sold out. Remove it to continue.`, 'sold_out');
    const sz = sizesOf(m.sizes);
    let price = m.price, size = '';
    if (sz.length) {
      const pick = sz.find((x) => x.n === l.size);
      if (!pick) throw new HttpError(400, `Choose a size for ${m.name}.`, 'need_size');
      price = pick.p; size = pick.n;
    } else if (l.size) throw new HttpError(400, `${m.name} has no sizes any more. Refresh the menu.`, 'bad_size');
    return { mid: m.id, name: m.name, size, price, cat: m.cat, veg: m.veg, qty: l.qty, note: (l.note || '').trim(), serveDirect: m.serveDirect, done: m.serveDirect };
  });
}

async function settings(tx: Tx) {
  const s = await tx.setting.findUnique({ where: { id: 1 } });
  if (!s) throw new HttpError(503, 'The restaurant is not set up yet.', 'not_setup');
  return s;
}

async function nextNumbers(tx: Tx, bill: boolean) {
  // Row-locked atomic increment inside the transaction: no duplicates, and a rolled-back order gives its number back.
  const c = await tx.counter.update({ where: { id: 'main' }, data: bill ? { order: { increment: 1 }, kot: { increment: 1 } } : { kot: { increment: 1 } } });
  return c;
}

async function openBillFor(tx: Tx, tableId: string) {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Order" WHERE "tableId" = ${tableId}
    AND status = 'running' AND type = 'dine' FOR UPDATE`;
  return rows.length ? loadOrder(tx, rows[0].id) : null;
}

export type CreateIn = {
  type: 'dine' | 'take' | 'del';
  tableId?: string | null;
  customer?: string;
  phone?: string;
  items: LineIn[];
  discType?: 'pct' | 'flat';
  discVal?: number;
};

export async function createStaffOrder(staff: StaffCtx, input: CreateIn) {
  const actor = actorOf(staff);
  return db.$transaction(async (tx) => {
    const s = await settings(tx);
    let tableName = '';
    if (input.type === 'dine') {
      if (!input.tableId) throw new HttpError(400, 'Choose a table for this dine-in order.', 'no_table');
      const t = await tx.diningTable.findUnique({ where: { id: input.tableId } });
      if (!t) throw new HttpError(400, 'Unknown table.', 'bad_table');
      tableName = t.name;
      if (await openBillFor(tx, t.id)) throw new HttpError(409, `Table ${t.name} already has an open bill.`, 'table_busy');
    } else if (!input.customer?.trim()) {
      throw new HttpError(400, 'Enter the customer name.', 'no_customer');
    }
    const items = await buildLines(tx, input.items);
    const gst = s.gstBp / 100;
    const dt = input.discType || 'pct';
    const dv = Number(input.discVal) || 0;
    const t = calcTotals(items, dt, dv, gst);
    if (dt === 'flat' && dv > t.sub) throw new HttpError(400, 'Flat discount cannot be more than the subtotal.', 'bad_discount');
    const n = await nextNumbers(tx, true);
    const o = await tx.order.create({
      data: {
        no: n.order, kotNo: n.kot, type: input.type, tableId: input.type === 'dine' ? input.tableId! : null,
        customer: input.type === 'dine' ? '' : (input.customer || '').trim(), phone: input.type === 'dine' ? '' : (input.phone || '').trim(),
        status: 'running', ks: items.every(i => i.serveDirect) ? 'served' : 'new', source: 'staff', sub: t.sub, disc: t.disc, discLabel: t.disc ? (dt === 'pct' ? dv + '%' : '₹' + t.disc) : '',
        tax: t.tax, total: t.total, gstBp: s.gstBp, byId: staff.id, byName: staff.name,
        items: { create: items.map((it, i) => ({ ...it, pos: i, kot: n.kot })) },
      },
      include: withItems,
    });
    await audit(tx, actor, 'Order placed', 'order', billNo(o.no), undefined, { table: tableName || o.customer, total: o.total, kot: kotNo(o.kotNo), lines: items.length });
    return o;
  });
}

/** Customer QR order: stored as "pending" (no bill number yet) unless approval is switched off. */
export async function createCustomerOrder(tableToken: string, lines: LineIn[], name: string) {
  const res = await db.$transaction(async (tx) => {
    const s = await settings(tx);
    const t = await tx.diningTable.findUnique({ where: { token: tableToken } });
    if (!t) throw new HttpError(404, 'This QR code is not valid any more. Please ask a staff member.', 'bad_token');
    const pendingCount = await tx.order.count({ where: { tableId: t.id, status: 'pending' } });
    if (pendingCount >= 5) throw new HttpError(429, 'This table already has orders waiting for staff. Please wait a moment.', 'too_many_pending');
    const items = await buildLines(tx, lines);
    const tt = calcTotals(items, 'pct', 0, s.gstBp / 100);
    const o = await tx.order.create({
      data: {
        type: 'dine', tableId: t.id, customer: name.trim().slice(0, 40), status: 'pending', ks: 'new', source: 'qr',
        sub: tt.sub, disc: 0, tax: tt.tax, total: tt.total, gstBp: s.gstBp, byName: 'Customer (QR)',
        items: { create: items.map((it, i) => ({ ...it, pos: i })) },
      },
      include: withItems,
    });
    await audit(tx, actorOf(null), 'QR order received', 'order', o.id, undefined, { table: t.name, total: o.total, lines: items.length });
    return { o, requireApproval: s.requireApproval };
  });
  if (!res.requireApproval) return acceptPending(null, res.o.id);
  return res.o;
}

/** Customer takeaway order from the public menu link. Always waits for staff approval. */
export async function createTakeawayOrder(lines: LineIn[], name: string, phone: string) {
  return db.$transaction(async (tx) => {
    const s = await settings(tx);
    const waiting = await tx.order.count({ where: { type: 'take', source: 'qr', status: 'pending' } });
    if (waiting >= 15) throw new HttpError(429, 'We have many takeaway orders waiting right now. Please try again in a few minutes or call us.', 'busy');
    const mine = await tx.order.count({ where: { type: 'take', source: 'qr', status: 'pending', phone } });
    if (mine >= 2) throw new HttpError(429, 'You already have orders waiting for us to confirm. Please wait a moment.', 'too_many_pending');
    const items = await buildLines(tx, lines);
    const tt = calcTotals(items, 'pct', 0, s.gstBp / 100);
    const key = crypto.randomBytes(18).toString('base64url');
    const o = await tx.order.create({
      data: {
        type: 'take', tableId: null, customer: name.trim().slice(0, 40), phone, status: 'pending', ks: 'new', source: 'qr', pickKey: sha256(key),
        sub: tt.sub, disc: 0, tax: tt.tax, total: tt.total, gstBp: s.gstBp, byName: 'Customer (QR takeaway)',
        items: { create: items.map((it, i) => ({ ...it, pos: i })) },
      },
      include: withItems,
    });
    await audit(tx, actorOf(null), 'QR takeaway order received', 'order', o.id, undefined, { customer: o.customer, total: o.total, lines: items.length });
    return { o, key };
  });
}

/** Accept a pending QR order: joins the table's open bill (new KOT) or opens a new bill. */
export async function acceptPending(staff: StaffCtx | null, id: string) {
  const actor = actorOf(staff);
  return db.$transaction(async (tx) => {
    const p = await loadOrder(tx, id);
    if (!p || p.status !== 'pending') throw new HttpError(409, 'This customer order was already handled.', 'handled');
    const ids = [...new Set(p.items.map(i => i.mid))];
    const available = await tx.menuItem.count({ where: { id: { in: ids }, avail: true, price: { gt: 0 } } });
    if (available !== ids.length) {
      throw new HttpError(409, 'An item is no longer available. Check the order before accepting.', 'sold_out');
    }
    const directOnly = p.items.every(i => i.serveDirect);
    const open = p.tableId ? await openBillFor(tx, p.tableId) : null;
    if (open) {
      const n = await nextNumbers(tx, false);
      const base = open.items.length;
      await tx.orderItem.createMany({ data: p.items.map((it, i) => ({ orderId: open.id, pos: base + i, mid: it.mid, name: it.name, size: it.size, price: it.price, cat: it.cat, veg: it.veg, qty: it.qty, note: it.note, serveDirect: it.serveDirect, done: it.serveDirect, kot: n.kot })) });
      const all = [...open.items, ...p.items];
      const pct = /%$/.test(open.discLabel);
      const t = calcTotals(all, pct ? 'pct' : 'flat', pct ? parseFloat(open.discLabel) : open.disc, open.gstBp / 100);
      await tx.order.update({ where: { id: open.id }, data: { sub: t.sub, disc: t.disc, tax: t.tax, total: t.total, kotNo: n.kot, ...(directOnly ? {} : { ks: 'new' }) } });
      await tx.order.update({ where: { id: p.id }, data: { status: 'merged', mergedInto: open.id } });
      await audit(tx, actor, 'QR order accepted (added to bill)', 'order', billNo(open.no), { total: open.total }, { total: t.total, kot: kotNo(n.kot) });
      return (await loadOrder(tx, open.id))!;
    }
    const n = await nextNumbers(tx, true);
    await tx.orderItem.updateMany({ where: { orderId: p.id }, data: { kot: n.kot } });
    await tx.order.update({ where: { id: p.id }, data: { status: 'running', ks: directOnly ? 'served' : 'new', no: n.order, kotNo: n.kot, createdAt: new Date(), byId: staff?.id ?? null, byName: staff ? staff.name + ' (QR)' : 'Customer (QR)' } });
    await audit(tx, actor, 'QR order accepted', 'order', billNo(n.order), { status: 'pending' }, { status: 'running', kot: kotNo(n.kot) });
    return (await loadOrder(tx, p.id))!;
  });
}

export async function rejectPending(staff: StaffCtx, id: string) {
  return db.$transaction(async (tx) => {
    const r = await tx.order.updateMany({ where: { id, status: 'pending' }, data: { status: 'rejected' } });
    if (!r.count) throw new HttpError(409, 'This customer order was already handled.', 'handled');
    await audit(tx, actorOf(staff), 'QR order rejected', 'order', id);
    return true;
  });
}

export async function addItems(staff: StaffCtx, id: string, lines: LineIn[]) {
  return db.$transaction(async (tx) => {
    const o = await loadOrder(tx, id);
    if (!o || o.status !== 'running') throw new HttpError(409, 'That bill is closed. Start a new order.', 'closed');
    const items = await buildLines(tx, lines);
    const n = await nextNumbers(tx, false);
    const base = o.items.length;
    await tx.orderItem.createMany({ data: items.map((it, i) => ({ ...it, orderId: o.id, pos: base + i, kot: n.kot })) });
    const all = [...o.items, ...items];
    const pct = /%$/.test(o.discLabel);
    const t = calcTotals(all, pct ? 'pct' : 'flat', pct ? parseFloat(o.discLabel) : o.disc, o.gstBp / 100);
    await tx.order.update({ where: { id }, data: { sub: t.sub, disc: t.disc, tax: t.tax, total: t.total, kotNo: n.kot, ...(items.every(i => i.serveDirect) ? {} : { ks: 'new' }) } });
    await audit(tx, actorOf(staff), 'Items added', 'order', billNo(o.no), { total: o.total }, { total: t.total, kot: kotNo(n.kot), lines: items.length });
    return (await loadOrder(tx, id))!;
  });
}

const NEXT: Record<string, string> = { new: 'preparing', preparing: 'ready', ready: 'served' };

export type OpIn =
  | { op: 'ks'; ks: 'preparing' | 'ready' | 'served' }
  | { op: 'done'; index: number; done: boolean }
  | { op: 'settle'; expectedTotal: number; expectedKot: number; method: 'Cash' | 'Card' | 'UPI' }
  | { op: 'cancel' };

export async function applyOp(staff: StaffCtx, id: string, input: OpIn, can: (a: 'order.kitchen' | 'order.serve' | 'order.settle' | 'order.cancel') => boolean) {
  const actor = actorOf(staff);
  return db.$transaction(async (tx) => {
    const o = await loadOrder(tx, id);
    if (!o) throw new HttpError(404, 'Order not found.', 'not_found');
    if (staff.role === 'worker' && (input.op === 'ks' || input.op === 'done') &&
        o.status !== 'running' && !(o.status === 'paid' && o.ks !== 'served')) {
      throw new HttpError(409, 'This ticket is no longer active.', 'closed');
    }
    if (input.op === 'ks') {
      if (o.status === 'cancelled') throw new HttpError(409, 'This order was cancelled.', 'cancelled');
      if (NEXT[o.ks] !== input.ks) throw new HttpError(409, `This ticket is already ${o.ks}. Refreshing.`, 'stale');
      if (!(input.ks === 'served' ? can('order.serve') : can('order.kitchen'))) throw new HttpError(403, 'Your role cannot move this ticket.', 'forbidden');
      const r = await tx.order.updateMany({ where: { id, ks: o.ks }, data: { ks: input.ks } });
      if (!r.count) throw new HttpError(409, 'Someone else just updated this ticket.', 'stale');
      if (input.ks === 'served') await tx.orderItem.updateMany({ where: { orderId: id }, data: { done: true } });
      await audit(tx, actor, 'Kitchen: ' + input.ks, 'order', billNo(o.no), { ks: o.ks }, { ks: input.ks });
    } else if (input.op === 'done') {
      if (!can('order.kitchen')) throw new HttpError(403, 'Only the kitchen can tick dishes.', 'forbidden');
      const it = o.items[input.index];
      if (!it || it.serveDirect) throw new HttpError(400, 'Unknown kitchen line.', 'bad_index');
      await tx.orderItem.update({ where: { id: it.id }, data: { done: input.done } });
      await tx.order.update({ where: { id }, data: { updatedAt: new Date() } });
    } else if (input.op === 'settle') {
      if (!can('order.settle')) throw new HttpError(403, 'Only a cashier or owner can settle bills.', 'forbidden');
      if (o.total !== input.expectedTotal || o.kotNo !== input.expectedKot) {
        throw new HttpError(409, 'Bill changed. Reopen and review the amount before payment.', 'stale');
      }
      const r = await tx.order.updateMany({ where: { id, status: 'running' }, data: { status: 'paid', paidAt: new Date(), method: input.method } });
      if (!r.count) throw new HttpError(409, 'This bill is already closed.', 'closed');
      await audit(tx, actor, 'Bill settled', 'order', billNo(o.no), { status: 'running' }, { status: 'paid', method: input.method, total: o.total });
    } else if (input.op === 'cancel') {
      if (!can('order.cancel')) throw new HttpError(403, 'Only an owner can cancel bills.', 'forbidden');
      const r = await tx.order.updateMany({ where: { id, status: 'running' }, data: { status: 'cancelled', cancelledAt: new Date() } });
      if (!r.count) throw new HttpError(409, 'Only open bills can be cancelled.', 'closed');
      await audit(tx, actor, 'Order cancelled', 'order', billNo(o.no), { status: 'running', total: o.total }, { status: 'cancelled' });
    }
    return (await loadOrder(tx, id))!;
  });
}

export { withItems };
