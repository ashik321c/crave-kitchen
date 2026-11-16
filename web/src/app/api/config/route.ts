import { db } from '@/lib/db';
import { handle, json, readBody } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { configSchema } from '@/lib/schemas';
import { audit, actorOf } from '@/lib/orders';
export const dynamic = 'force-dynamic';

export const PUT = handle(async (req) => {
  const me = await requireStaff('config.write');
  const { settings: st, menu } = await readBody(req, configSchema);
  await db.$transaction(async (tx) => {
    const before = await tx.setting.findUnique({ where: { id: 1 } });
    await tx.setting.update({ where: { id: 1 }, data: { name: st.name, address: st.address, phone: st.phone, gstin: st.gstin.toUpperCase(), gstBp: Math.round(st.gstRate * 100), currency: st.currency, ...(st.requireApproval === undefined ? {} : { requireApproval: st.requireApproval }) } });
    const existing = new Map((await tx.menuItem.findMany()).map((m) => [m.id, m]));
    const changes: string[] = [];
    for (const [i, m] of menu.entries()) {
      const e = existing.get(m.id);
      if (!e) { await tx.menuItem.create({ data: { ...m, sort: i } }); changes.push('added ' + m.name); }
      else if (e.name !== m.name || e.price !== m.price || e.cat !== m.cat || e.veg !== m.veg) {
        await tx.menuItem.update({ where: { id: m.id }, data: { name: m.name, price: m.price, cat: m.cat, veg: m.veg } });
        if (e.price !== m.price) changes.push(`${m.name} ₹${e.price}→₹${m.price}`); else changes.push('edited ' + m.name);
      }
    }
    await audit(tx, actorOf(me), 'Settings/menu updated', 'config', '', { gstBp: before?.gstBp, requireApproval: before?.requireApproval }, { gstBp: Math.round(st.gstRate * 100), requireApproval: st.requireApproval, menu: changes.slice(0, 20) });
  });
  return json({ ok: true });
});
