import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { handle, json, readBody, HttpError, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate';
import { createSession } from '@/lib/auth';
import { permissionsFor } from '@/lib/policy';
import { loginSchema } from '@/lib/schemas';
import { audit } from '@/lib/orders';
export const dynamic = 'force-dynamic';

export const POST = handle(async (req) => {
  rateLimit('login:' + clientIp(req), 20, 10 * 60_000, 'Too many login attempts. Wait 10 minutes.');
  const { staffId, pin } = await readBody(req, loginSchema);
  const st = await db.staff.findUnique({ where: { id: staffId } });
  if (!st || !st.active) throw new HttpError(401, 'Wrong name or PIN.', 'bad_login');
  if (st.lockedUntil && st.lockedUntil > new Date()) throw new HttpError(429, 'Too many wrong PINs. Try again in a few minutes.', 'locked');
  const ok = await bcrypt.compare(pin, st.pinHash);
  if (!ok) {
    const failed = st.failed + 1;
    await db.staff.update({ where: { id: st.id }, data: { failed: failed >= 5 ? 0 : failed, lockedUntil: failed >= 5 ? new Date(Date.now() + 5 * 60_000) : null } });
    if (failed >= 5) await db.$transaction((tx) => audit(tx, { id: st.id, name: st.name }, 'Login locked (5 wrong PINs)', 'staff', st.name));
    throw new HttpError(401, failed >= 5 ? 'Too many wrong PINs. Locked for 5 minutes.' : 'Wrong name or PIN.', 'bad_login');
  }
  await db.staff.update({ where: { id: st.id }, data: { failed: 0, lockedUntil: null } });
  await createSession(st.id);
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  return json({ permissions: permissionsFor(st.role), me: { id: st.id, name: st.name, role: st.role } });
});
