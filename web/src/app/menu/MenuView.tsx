'use client';

import { useMemo, useState } from 'react';

type Dish = { id: string; name: string; price: number; cat: string; veg: boolean; avail: boolean };
type Props = { restaurant: string; address: string; phone: string; currency: string; gstRate: number; menu: Dish[] };

const CAT_ORDER = ['Starters', 'Main Course', 'Breads', 'Rice & Biryani', 'Chinese', 'Desserts', 'Beverages'];

export default function MenuView({ restaurant, address, phone, currency, gstRate, menu }: Props) {
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  const cats = useMemo(() => {
    const set = new Set(menu.map((m) => m.cat));
    return [...CAT_ORDER.filter((c) => set.has(c)), ...[...set].filter((c) => !CAT_ORDER.includes(c))];
  }, [menu]);

  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = menu.filter((m) => (!vegOnly || m.veg) && (!term || m.name.toLowerCase().includes(term)) && (cat === 'All' || m.cat === cat));
    return cats.map((c) => ({ cat: c, items: list.filter((m) => m.cat === c) })).filter((g) => g.items.length);
  }, [menu, cats, cat, q, vegOnly]);

  const money = (n: number) => currency + Math.round(n).toLocaleString('en-IN');

  return (
    <main className="mx-auto max-w-2xl pb-16">
      <header className="bg-brand-dark px-4 pb-6 pt-[calc(20px+env(safe-area-inset-top))] text-white">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-white text-base font-extrabold text-brand-dark">CK</div>
          <div>
            <h1 className="text-xl font-bold tracking-[.06em]">{restaurant}</h1>
            <div className="text-sm text-white/75">Our menu</div>
          </div>
        </div>
        {(address || phone) && (
          <div className="mt-3 grid gap-0.5 text-sm text-white/80">
            {address && <div>{address}</div>}
            {phone && <a href={'tel:' + phone.replace(/[^\d+]/g, '')} className="underline underline-offset-2">{phone}</a>}
          </div>
        )}
      </header>

      <div className="sticky top-0 z-10 bg-canvas/95 px-4 pb-2 pt-4 backdrop-blur">
        <div className="mb-3 flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes" aria-label="Search dishes" className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 outline-none focus:border-brand" />
          <button onClick={() => setVegOnly((v) => !v)} aria-pressed={vegOnly} className={`flex h-11 flex-none items-center gap-2 rounded-xl border px-3 text-sm font-semibold ${vegOnly ? 'border-veg bg-ok-soft text-ok' : 'border-line bg-white'}`}>
            <span className="vm" aria-hidden="true" />Veg only
          </button>
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Categories">
          {['All', ...cats].map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={`h-9 flex-none rounded-full border px-4 text-sm font-semibold ${cat === c ? 'border-brand bg-brand text-white' : 'border-line bg-white'}`}>{c}</button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 px-4 pt-2">
        {groups.length === 0 && <p className="py-12 text-center text-muted">No dishes match your search.</p>}
        {groups.map((g) => (
          <section key={g.cat} aria-labelledby={'cat-' + g.cat}>
            <h2 id={'cat-' + g.cat} className="mb-2 text-xs font-bold uppercase tracking-[.12em] text-brand">{g.cat}</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
              {g.items.map((m) => (
                <li key={m.id} className={`flex items-center gap-3 px-4 py-3 ${m.avail ? '' : 'opacity-55'}`}>
                  <span className={`vm ${m.veg ? '' : 'nv'}`} aria-label={m.veg ? 'Veg' : 'Non-veg'} />
                  <span className="min-w-0 flex-1 font-semibold leading-tight">{m.name}{!m.avail && <span className="ml-2 text-xs font-bold uppercase text-bad">Sold out today</span>}</span>
                  <span className="font-bold tnum">{money(m.price)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p className="text-center text-xs text-muted">
          <span className="vm mr-1 align-middle" aria-hidden="true" /> Veg &nbsp;·&nbsp; <span className="vm nv mr-1 align-middle" aria-hidden="true" /> Non-veg &nbsp;·&nbsp; Prices exclude {gstRate}% GST
        </p>
        <p className="text-center text-xs text-muted">At the restaurant? Scan the QR code on your table to order.</p>
      </div>
    </main>
  );
}
