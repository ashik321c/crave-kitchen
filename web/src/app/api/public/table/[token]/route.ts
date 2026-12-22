import { appearance } from '@/lib/appearance';
import { db } from '@/lib/db';
import { handle, json, HttpError, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate';
import { menuOut } from '@/lib/menu';
export const dynamic = 'force-dynamic';

/** Public: what a customer needs to order at this table. No prices other than menu prices, no bills, no staff data. */
export const GET = handle(async (req, ctx) => {
  rateLimit('pub-table:' + clientIp(req), 120, 60_000);
  const { token } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(token)) throw new HttpError(404, 'This QR code is not valid.', 'bad_token');
  const t = await db.diningTable.findUnique({ where: { token } });
  if (!t) throw new HttpError(404, 'This QR code is not valid any more. Please ask a staff member.', 'bad_token');
  const [s, menu] = await Promise.all([db.setting.findUnique({ where: { id: 1 } }), db.menuItem.findMany({ orderBy: [{ sort: 'asc' }, { id: 'asc' }] })]);
  return json({
    appearance: appearance(s), restaurant: s?.name || 'CRAVE KITCHEN', currency: s?.currency || '₹', gstRate: (s?.gstBp ?? 500) / 100, requireApproval: s?.requireApproval ?? true,
    table: { name: t.name, zone: t.zone },
    menu: menu.map(menuOut),
  });
});
