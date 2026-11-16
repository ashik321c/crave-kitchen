// Identical to calcTotals() in the staff app (restaurant-erp.html) so server and client always agree.
// Whole rupees; discount rounded to the rupee first, then tax = round((sub − disc) × GST%).
export type Line = { price: number; qty: number };

export function calcTotals(items: Line[], discType: 'pct' | 'flat', discVal: number, gstPct: number) {
  let sub = 0;
  for (const it of items) sub += it.price * it.qty;
  const v = Number(discVal) || 0;
  let disc = 0;
  if (v > 0) disc = discType === 'pct' ? Math.round((sub * Math.min(v, 100)) / 100) : Math.round(v);
  disc = Math.max(0, Math.min(disc, sub));
  const tax = Math.round(((sub - disc) * gstPct) / 100 + 1e-9);
  return { sub, disc, tax, total: sub - disc + tax };
}
