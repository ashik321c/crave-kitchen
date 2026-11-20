import type { Metadata } from 'next';
import { db } from '@/lib/db';
import MenuView from './MenuView';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Menu · CREV KITCHEN', description: 'Dishes and prices at CREV KITCHEN' };

/** Public, view-only menu. Sends only dish name, price, category, veg and availability. */
export default async function MenuPage() {
  const [s, menu] = await Promise.all([
    db.setting.findUnique({ where: { id: 1 } }),
    db.menuItem.findMany({ orderBy: [{ sort: 'asc' }, { id: 'asc' }] }),
  ]);
  return (
    <MenuView
      restaurant={s?.name || 'CREV KITCHEN'}
      address={s?.address || ''}
      phone={s?.phone || ''}
      currency={s?.currency || '₹'}
      gstRate={(s?.gstBp ?? 500) / 100}
      menu={menu.map((m) => ({ id: m.id, name: m.name, price: m.price, cat: m.cat, veg: m.veg, avail: m.avail }))}
    />
  );
}
