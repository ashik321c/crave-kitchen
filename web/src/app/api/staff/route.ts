import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { handle, json, readBody } from '@/lib/http';
import { requireStaff } from '@/lib/auth';
import { staffCreateSchema } from '@/lib/schemas';
import { audit, actorOf } from '@/lib/orders';
export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  await requireStaff('staff.manage');
  const staff = await db.staff.findMany({ select: { id: true, name: true, role: true, active: true, createdAt: true }, orderBy: [{ active: 'desc' }, { role: 'asc' }, { name: 'asc' }] });
  return json({ staff });
});

export const POST = handle(async (req) => {
  const me = await requireStaff('staff.manage');
  const { name, role, pin } = await readBody(req, staffCreateSchema);
  const pinHash = await bcrypt.hash(pin, 10);
  const st = await db.$transaction(async (tx) => {
    const s = await tx.staff.create({ data: { name, role, pinHash } });
    await audit(tx, actorOf(me), 'Staff added', 'staff', name, undefined, { role });
    return s;
  });
  return json({ staff: { id: st.id, name: st.name, role: st.role, active: st.active } }, 201);
});
