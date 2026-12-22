import { sizesOf } from './orders';

type Row = { id: string; name: string; price: number; cat: string; veg: boolean; avail: boolean; serveDirect: boolean; photo: string; sizes: unknown };

/** Menu as sent to staff screens and customer pages. No cost or internal fields. */
export function menuOut(m: Row) {
  const sizes = sizesOf(m.sizes);
  return { id: m.id, name: m.name, price: sizes.length ? Math.min(...sizes.map((s) => s.p)) : m.price, cat: m.cat, veg: m.veg, avail: m.avail, serveDirect: m.serveDirect, photo: m.photo, sizes };
}
