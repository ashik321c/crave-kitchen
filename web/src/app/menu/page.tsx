import { appearance } from '@/lib/appearance';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { menuOut } from '@/lib/menu';
import CustomerApp from '../t/[token]/CustomerApp';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Menu & takeaway · CRAVE KITCHEN', description: 'See dishes, photos and prices, and order takeaway from CRAVE KITCHEN' };

/** Public menu link / door QR: photos, sizes, prices and takeaway ordering (staff approve every order). */
export default async function MenuPage() {
  const [s, menu] = await Promise.all([db.setting.findUnique({ where: { id: 1 } }), db.menuItem.findMany({ orderBy: [{ sort: 'asc' }, { id: 'asc' }] })]);
  return (
    <CustomerApp
      mode={{ kind: 'take' }}
      initial={{ appearance: appearance(s), restaurant: s?.name || 'CRAVE KITCHEN', address: s?.address || '', phone: s?.phone || '', currency: s?.currency || '₹', gstRate: (s?.gstBp ?? 500) / 100, requireApproval: true, menu: menu.map(menuOut) }}
    />
  );
}
