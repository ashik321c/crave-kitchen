import { appearance } from '@/lib/appearance';
import { db } from '@/lib/db';
import { handle, json, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate';
import { menuOut } from '@/lib/menu';
export const dynamic = 'force-dynamic';

/** Public menu for the takeaway / menu link. Menu prices only, no bills, no staff data. */
export const GET = handle(async (req) => {
  rateLimit('pub-menu:' + clientIp(req), 120, 60_000);
  const [s, menu] = await Promise.all([db.setting.findUnique({ where: { id: 1 } }), db.menuItem.findMany({ orderBy: [{ sort: 'asc' }, { id: 'asc' }] })]);
  return json({
    appearance: appearance(s), restaurant: s?.name || 'CRAVE KITCHEN', address: s?.address || '', phone: s?.phone || '', currency: s?.currency || '₹', gstRate: (s?.gstBp ?? 500) / 100,
    menu: menu.map(menuOut),
  });
});
