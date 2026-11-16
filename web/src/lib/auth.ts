import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { db } from './db';
import { HttpError } from './http';
import { can, type Action, type Role } from './policy';

export const COOKIE = 'ck_session';
const TTL_HOURS = 14; // one working day

export type StaffCtx = { id: string; name: string; role: Role };

export const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

export async function createSession(staffId: string) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + TTL_HOURS * 3600_000);
  await db.session.create({ data: { id: sha256(token), staffId, expiresAt } });
  const jar = await cookies();
  jar.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', expires: expiresAt });
}

export async function destroySession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await db.session.deleteMany({ where: { id: sha256(t) } });
  jar.delete(COOKIE);
}

export async function currentStaff(): Promise<StaffCtx | null> {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (!t || t.length > 128) return null;
  const s = await db.session.findUnique({ where: { id: sha256(t) }, include: { staff: true } });
  if (!s || s.expiresAt < new Date() || !s.staff.active) return null;
  return { id: s.staff.id, name: s.staff.name, role: s.staff.role as Role };
}

/** Server-side guard used by every staff API route (UI hiding is never the only guard). */
export async function requireStaff(action?: Action): Promise<StaffCtx> {
  const s = await currentStaff();
  if (!s) throw new HttpError(401, 'Please log in again.', 'auth');
  if (action && !can(s.role, action)) throw new HttpError(403, `Your role (${s.role}) is not allowed to do this.`, 'forbidden');
  return s;
}

export function assertCan(s: StaffCtx, action: Action) {
  if (!can(s.role, action)) throw new HttpError(403, `Your role (${s.role}) is not allowed to do this.`, 'forbidden');
}
