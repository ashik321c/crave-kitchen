import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { handle, json, readBody, HttpError } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { staffPatchSchema } from '@/lib/schemas';
import { audit, actorOf } from '@/lib/orders';
export const dynamic = 'force-dynamic';

export const PATCH = handle(async (req, ctx) => {
  const me = await requireStaff('staff.manage');
  const { id } = await ctx.params;
  const p = await readBody(req, staffPatchSchema);
  await db.$transaction(async (tx) => {
    // Serialize access changes before counting owners, including simultaneous demotions.
    await tx.$queryRaw`SELECT id FROM "Staff" WHERE role = 'manager' ORDER BY id FOR UPDATE`;
    const actor = await tx.staff.findUnique({ where: { id: me.id } });
    if (!actor?.active || actor.role !== 'manager') throw new HttpError(403, 'Owner access required.', 'forbidden');
    const st = await tx.staff.findUnique({ where: { id } });
    if (!st) throw new HttpError(404, 'Staff member not found.', 'not_found');
    const demoting = (p.active === false || (p.role && p.role !== 'manager')) && st.role === 'manager';
    if (demoting && st.active) {
      const managers = await tx.staff.count({ where: { role: 'manager', active: true } });
      if (managers <= 1) throw new HttpError(409, 'Keep at least one active Owner/Admin.', 'last_manager');
    }
    await tx.staff.update({ where: { id }, data: { name: p.name, role: p.role, active: p.active, ...(p.pin ? { pinHash: await bcrypt.hash(p.pin, 10), failed: 0, lockedUntil: null } : {}) } });
    if (p.pin || p.active === false || p.role) await tx.session.deleteMany({ where: { staffId: id } });
    await audit(tx, actorOf(me), 'Staff updated', 'staff', st.name, { role: st.role, active: st.active }, { role: p.role ?? st.role, active: p.active ?? st.active, pinReset: !!p.pin });
  });
  return json({ ok: true });
});
