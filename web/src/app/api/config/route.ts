import { db } from '@/lib/db';
import { handle, json, readBody } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { configSchema, SIZE_NAMES } from '@/lib/schemas';
import { Prisma } from '@/generated/prisma/client';
import { audit, actorOf, sizesOf } from '@/lib/orders';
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
      const sizes = m.sizes && m.sizes.length ? SIZE_NAMES.map((n) => m.sizes!.find((x) => x.n === n)).filter((x): x is { n: (typeof SIZE_NAMES)[number]; p: number } => !!x) : null;
      const price = sizes ? Math.min(...sizes.map((x) => x.p)) : m.price;
      const serveDirect = m.serveDirect ?? e?.serveDirect ?? false;
      const data = { serveDirect, name: m.name, price, cat: m.cat, veg: m.veg, sizes: sizes ?? Prisma.DbNull };
      if (!e) { await tx.menuItem.create({ data: { id: m.id, ...data, sort: i } }); changes.push('added ' + m.name); }
      else if (e.serveDirect !== serveDirect || e.name !== m.name || e.price !== price || e.cat !== m.cat || e.veg !== m.veg || JSON.stringify(sizesOf(e.sizes)) !== JSON.stringify(sizes ?? [])) {
        await tx.menuItem.update({ where: { id: m.id }, data });
        if (JSON.stringify(sizesOf(e.sizes)) !== JSON.stringify(sizes ?? [])) changes.push(`${m.name} sizes ${sizes ? sizes.map((x) => x.n[0] + ' ₹' + x.p).join(' / ') : 'off'}`);
        else if (e.price !== price) changes.push(`${m.name} ₹${e.price}→₹${price}`); else changes.push('edited ' + m.name);
      }
    }
    await audit(tx, actorOf(me), 'Settings/menu updated', 'config', '', { gstBp: before?.gstBp, requireApproval: before?.requireApproval }, { gstBp: Math.round(st.gstRate * 100), requireApproval: st.requireApproval, menu: changes.slice(0, 20) });
  });
  return json({ ok: true });
});
