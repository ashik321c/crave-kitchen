import { appearance } from '@/lib/appearance';
import { db } from '@/lib/db';
import { handle, json, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate';
export const dynamic = 'force-dynamic';
// Login screen list: names and roles only.
export const GET = handle(async (req) => {
  rateLimit('staff-list:' + clientIp(req), 60, 60_000);
  const s = await db.setting.findUnique({ where: { id: 1 } });
  const staff = await db.staff.findMany({ where: { active: true }, select: { id: true, name: true, role: true }, orderBy: [{ role: 'asc' }, { name: 'asc' }] });
  return json({ appearance: appearance(s), restaurant: s?.name || 'CRAVE KITCHEN', staff });
});
