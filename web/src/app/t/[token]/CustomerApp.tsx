'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type Size = { n: string; p: number };
type Dish = { id: string; name: string; price: number; cat: string; veg: boolean; avail: boolean; photo: string; sizes: Size[] };
export type MenuInfo = {
  restaurant: string; currency: string; gstRate: number; requireApproval: boolean;
  address?: string; phone?: string; table?: { name: string; zone: string }; menu: Dish[];
};
type Line = { mid: string; size: string; qty: number; note: string };
type Sent = { ref: string; status: string; ks: string; bill: number | null; merged: boolean; total: number; createdAt: number; items: string[] };
export type Mode = { kind: 'table'; token: string } | { kind: 'take' };

const CAT_ORDER = ['Mandi & Madfoon', 'Al Faham & Grills', 'Shawarma & Rolls', 'Arabic Starters', 'Breads & Rice', 'Desserts', 'Juices & Shakes', 'Mojitos', 'Tea & Drinks'];
const CAT_ICON: Record<string, string> = { 'Mandi & Madfoon': '🍗', 'Al Faham & Grills': '🔥', 'Shawarma & Rolls': '🌯', 'Arabic Starters': '🧆', 'Breads & Rice': '🍚', Desserts: '🍮', 'Juices & Shakes': '🥤', Mojitos: '🍹', 'Tea & Drinks': '☕' };
const billNo = (n: number | null) => 'B' + String(n ?? 0).padStart(4, '0');

function storeKey(mode: Mode) { return mode.kind === 'table' ? 'crev_qr_' + mode.token : 'crev_take'; }
function readRefs(mode: Mode): string[] {
  try { const v = JSON.parse(localStorage.getItem(storeKey(mode)) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(-10) : []; } catch { return []; }
}
function writeRefs(mode: Mode, refs: string[]) { try { localStorage.setItem(storeKey(mode), JSON.stringify(refs.slice(-10))); } catch { /* private mode */ } }

function statusLabel(o: Sent, mode: Mode, approval: boolean) {
  const take = mode.kind === 'take';
  if (o.status === 'pending') return { text: take ? 'Waiting for us to confirm' : approval ? 'Waiting for staff to confirm' : 'Received', tone: 'warn' };
  if (o.status === 'rejected' || o.status === 'cancelled') return { text: take ? 'Not accepted. Please call us.' : 'Not accepted. Please ask a staff member.', tone: 'bad' };
  if (o.status === 'paid') return { text: 'Paid. Thank you!', tone: 'ok' };
  const ref = take && o.bill ? ` · Order ${billNo(o.bill)}` : '';
  if (o.ks === 'new') return { text: (take ? 'Confirmed, sent to the kitchen' : 'Sent to the kitchen') + ref, tone: 'ok' };
  if (o.ks === 'preparing') return { text: 'Being prepared' + ref, tone: 'warn' };
  if (o.ks === 'ready') return { text: (take ? 'Ready for pickup' : 'Ready, coming to your table') + ref, tone: 'ok' };
  return { text: take ? 'Collected. Enjoy your meal!' : 'Served. Enjoy your meal!', tone: 'ok' };
}

function Photo({ d, className }: { d: Dish; className: string }) {
  const [bad, setBad] = useState(false);
  if (!d.photo || bad) return <div className={`grid place-items-center bg-brand-soft text-3xl ${className}`} aria-hidden="true">{CAT_ICON[d.cat] || '🍽️'}</div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={d.photo} alt={d.name} loading="lazy" decoding="async" onError={() => setBad(true)} className={`object-cover ${className}`} />;
}

export default function CustomerApp({ mode, initial }: { mode: Mode; initial?: MenuInfo }) {
  const [info, setInfo] = useState<MenuInfo | null>(initial || null);
  const [error, setError] = useState('');
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [cart, setCart] = useState<Line[]>([]);
  const [sheet, setSheet] = useState(false);
  const [dish, setDish] = useState<{ d: Dish; size: string; qty: number; note: string } | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState('');
  const [sent, setSent] = useState<Sent[]>([]);
  const [refs, setRefs] = useState<string[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const take = mode.kind === 'take';
  const token = mode.kind === 'table' ? mode.token : '';

  const say = useCallback((m: string) => { setToast(m); if (toastTimer.current) clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(''), 3500); }, []);

  const loadMenu = useCallback(async () => {
    try {
      const r = await fetch(take ? '/api/public/menu' : '/api/public/table/' + encodeURIComponent(token), { cache: 'no-store' });
      const j = await r.json();
      if (!r.ok) { setError(j.error || 'This QR code is not valid.'); return; }
      setInfo(take ? { ...j, requireApproval: true } : j); setError('');
    } catch { setError('No internet connection. Please check your connection and try again.'); }
  }, [take, token]);

  useEffect(() => {
    if (!initial) loadMenu();
    setRefs(readRefs(mode));
    try { const saved = JSON.parse(localStorage.getItem('crev_me') || '{}'); if (typeof saved.name === 'string') setName(saved.name); if (typeof saved.phone === 'string') setPhone(saved.phone); } catch { /* ignore */ }
    const t = setInterval(loadMenu, 60_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadMenu]);

  // Order status polling
  useEffect(() => {
    if (!refs.length) { setSent([]); return; }
    let stop = false;
    const url = take ? `/api/public/takeaway?o=${encodeURIComponent(refs.join(','))}` : `/api/public/orders?token=${encodeURIComponent(token)}&ids=${refs.join(',')}`;
    const tick = async () => {
      try {
        const r = await fetch(url, { cache: 'no-store' });
        if (r.ok && !stop) { const j = await r.json(); setSent((j.orders as Sent[]).sort((a, b) => b.createdAt - a.createdAt)); }
      } catch { /* try again next tick */ }
    };
    tick();
    const t = setInterval(tick, 4000);
    return () => { stop = true; clearInterval(t); };
  }, [refs, take, token]);

  const byId = useMemo(() => new Map((info?.menu || []).map((m) => [m.id, m])), [info]);
  const cats = useMemo(() => { const set = new Set((info?.menu || []).map((m) => m.cat)); return ['All', ...CAT_ORDER.filter((c) => set.has(c)), ...[...set].filter((c) => !CAT_ORDER.includes(c))]; }, [info]);
  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (info?.menu || []).filter((m) => (cat === 'All' || m.cat === cat) && (!vegOnly || m.veg) && (!term || m.name.toLowerCase().includes(term)));
  }, [info, cat, q, vegOnly]);

  const priceOf = (l: Line) => { const m = byId.get(l.mid); if (!m) return 0; return m.sizes.length ? m.sizes.find((s) => s.n === l.size)?.p ?? 0 : m.price; };
  const qtyOf = (id: string) => cart.filter((l) => l.mid === id).reduce((s, l) => s + l.qty, 0);
  const count = cart.reduce((s, l) => s + l.qty, 0);
  const sub = cart.reduce((s, l) => s + priceOf(l) * l.qty, 0);
  const tax = info ? Math.round((sub * info.gstRate) / 100 + 1e-9) : 0;
  const money = (n: number) => (info?.currency || '₹') + Math.round(n).toLocaleString('en-IN');

  function addLine(mid: string, size: string, qty: number, note: string) {
    setCart((c) => {
      const i = c.findIndex((l) => l.mid === mid && l.size === size);
      if (i >= 0) { const n = [...c]; n[i] = { ...n[i], qty: Math.min(20, n[i].qty + qty), note: note || n[i].note }; return n; }
      return [...c, { mid, size, qty: Math.min(20, qty), note }];
    });
  }
  function bump(i: number, d: number) { setCart((c) => { const n = [...c]; const q2 = n[i].qty + d; if (q2 <= 0) n.splice(i, 1); else n[i] = { ...n[i], qty: Math.min(20, q2) }; return n; }); }
  function quickDec(id: string) { const i = cart.findIndex((l) => l.mid === id); if (i >= 0) bump(i, -1); }
  function openDish(d: Dish) { if (!d.avail) return; setDish({ d, size: d.sizes[0]?.n || '', qty: 1, note: '' }); }
  function quickAdd(d: Dish) { if (d.sizes.length) openDish(d); else addLine(d.id, '', 1, ''); }

  async function send() {
    if (!cart.length || sending) return;
    const soldOut = cart.find((l) => !byId.get(l.mid)?.avail);
    if (soldOut) { say(`${byId.get(soldOut.mid)?.name || 'A dish'} just sold out. Please remove it.`); return; }
    if (take) {
      if (name.trim().length < 2) { say('Please enter your name.'); return; }
      if (!/^[6-9]\d{9}$/.test(phone.replace(/[\s-]/g, '').replace(/^(\+91|0)/, ''))) { say('Please enter a 10-digit mobile number.'); return; }
    }
    setSending(true);
    try {
      const items = cart.map((l) => ({ mid: l.mid, size: l.size, qty: l.qty, note: l.note.trim() }));
      const r = await fetch(take ? '/api/public/takeaway' : '/api/public/order', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify(take ? { items, name: name.trim(), phone } : { token, items, name: name.trim() }),
      });
      const j = await r.json();
      if (!r.ok) { say(j.error || 'Could not send the order. Please try again.'); if (j.code === 'sold_out' || j.code === 'need_size' || j.code === 'bad_size') loadMenu(); return; }
      const next = [...refs, take ? `${j.ref}.${j.key}` : (j.ref as string)]; setRefs(next); writeRefs(mode, next);
      try { localStorage.setItem('crev_me', JSON.stringify({ name: name.trim(), phone: take ? phone : '' })); } catch { /* ignore */ }
      setCart([]); setSheet(false); window.scrollTo({ top: 0, behavior: 'smooth' });
      say(take ? 'Order sent! We will confirm it shortly.' : info?.requireApproval ? 'Order sent! A staff member will confirm it shortly.' : 'Order sent to the kitchen!');
    } catch { say('No internet connection. Your order was not sent.'); }
    finally { setSending(false); }
  }

  if (error) return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand text-lg font-extrabold text-white">CK</div>
      <h1 className="text-xl font-bold">We could not open the menu</h1>
      <p className="text-muted">{error}</p>
      <button onClick={loadMenu} className="mt-2 rounded-xl bg-brand px-5 py-3 font-semibold text-white">Try again</button>
    </main>
  );

  if (!info) return <main className="mx-auto flex min-h-dvh max-w-md items-center justify-center p-6 text-muted">Opening the menu…</main>;

  const dishPrice = dish ? (dish.d.sizes.length ? dish.d.sizes.find((s) => s.n === dish.size)?.p ?? 0 : dish.d.price) : 0;

  return (
    <main className="mx-auto max-w-xl pb-32">
      <header className="bg-brand-dark px-4 pb-5 pt-[calc(16px+env(safe-area-inset-top))] text-white">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-white text-sm font-extrabold text-brand-dark">CK</div>
            <div className="min-w-0">
              <div className="truncate text-base font-bold tracking-[.06em]">{info.restaurant}</div>
              <div className="text-xs text-white/70">{take ? 'Order for takeaway · pay at pickup' : 'Order from your table'}</div>
            </div>
          </div>
          {info.table ? (
            <div className="flex-none rounded-xl bg-white/15 px-3 py-1.5 text-right">
              <div className="text-[10px] uppercase tracking-[.1em] text-white/70">Table</div>
              <div className="text-lg font-extrabold leading-tight">{info.table.name}</div>
            </div>
          ) : (
            <div className="flex-none rounded-xl bg-white/15 px-3 py-1.5 text-sm font-bold">🛍️ Takeaway</div>
          )}
        </div>
        {take && (info.address || info.phone) && (
          <div className="mt-3 grid gap-0.5 text-xs text-white/80">
            {info.address && <div>{info.address}</div>}
            {info.phone && <a href={'tel:' + info.phone.replace(/[^\d+]/g, '')} className="underline underline-offset-2">{info.phone}</a>}
          </div>
        )}
      </header>

      {sent.length > 0 && (
        <section className="mx-4 -mt-3 rounded-2xl border border-line bg-white p-4 shadow-sm" aria-live="polite">
          <h2 className="mb-2 text-sm font-bold">Your orders</h2>
          <ul className="grid gap-3">
            {sent.map((o) => {
              const s = statusLabel(o, mode, info.requireApproval);
              const tone = s.tone === 'ok' ? 'bg-ok-soft text-ok' : s.tone === 'bad' ? 'bg-bad-soft text-bad' : 'bg-warn-soft text-warn';
              return (
                <li key={o.ref} className="grid gap-1">
                  <div className={`rounded-lg px-3 py-2 text-sm font-bold ${tone}`}>{s.text}</div>
                  <div className="text-xs text-muted">{o.items.join(', ')} · {money(o.total)}</div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="sticky top-0 z-10 bg-canvas/95 px-4 pb-2 pt-4 backdrop-blur">
        <div className="mb-3 flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes" aria-label="Search dishes" className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 outline-none focus:border-brand" />
          <button onClick={() => setVegOnly((v) => !v)} aria-pressed={vegOnly} className={`flex h-11 flex-none items-center gap-2 rounded-xl border px-3 text-sm font-semibold ${vegOnly ? 'border-veg bg-ok-soft text-ok' : 'border-line bg-white'}`}>
            <span className="vm" aria-hidden="true" />Veg
          </button>
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Categories">
          {cats.map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={`h-9 flex-none rounded-full border px-4 text-sm font-semibold ${cat === c ? 'border-brand bg-brand text-white' : 'border-line bg-white'}`}>{c}</button>
          ))}
        </div>
      </div>

      <ul className="grid gap-3 px-4">
        {list.length === 0 && <li className="py-10 text-center text-muted">No dishes match your search.</li>}
        {list.map((m) => {
          const n = qtyOf(m.id);
          return (
            <li key={m.id} className={`flex gap-3 rounded-2xl border bg-white p-3 ${n ? 'border-brand' : 'border-line'} ${m.avail ? '' : 'opacity-55'}`}>
              <button type="button" onClick={() => openDish(m)} disabled={!m.avail} className="min-w-0 flex-1 text-left">
                <div className="flex items-start gap-2"><span className={`vm mt-1 ${m.veg ? '' : 'nv'}`} aria-label={m.veg ? 'Veg' : 'Non-veg'} /><span className="font-semibold leading-tight">{m.name}</span></div>
                <div className="mt-1.5 text-[15px] font-bold tnum">{m.sizes.length > 1 ? 'from ' : ''}{money(m.price)}</div>
                {m.sizes.length > 0 && <div className="mt-1 text-xs text-muted">{m.sizes.map((s) => s.n).join(' · ')}</div>}
                {!m.avail && <div className="mt-1 text-xs font-bold uppercase text-bad">Sold out</div>}
                {n > 0 && m.sizes.length > 0 && <div className="mt-1 text-xs font-bold text-brand">{n} in your order</div>}
              </button>
              <div className="relative w-28 flex-none pb-4">
                <button type="button" onClick={() => openDish(m)} disabled={!m.avail} className="block w-full overflow-hidden rounded-xl" aria-label={'See ' + m.name}>
                  <Photo d={m} className="aspect-square w-full rounded-xl" />
                </button>
                {m.avail && (n === 0 || m.sizes.length > 0 ? (
                  <button onClick={() => quickAdd(m)} className="absolute inset-x-2 bottom-0 h-9 rounded-lg border-2 border-brand bg-white text-sm font-extrabold text-brand shadow-sm">ADD{m.sizes.length ? ' +' : ''}</button>
                ) : (
                  <div className="absolute inset-x-2 bottom-0 flex h-9 items-center overflow-hidden rounded-lg bg-brand text-white shadow-sm">
                    <button onClick={() => quickDec(m.id)} className="h-full flex-1 text-lg font-bold" aria-label={'Less ' + m.name}>−</button>
                    <span className="w-6 text-center font-bold tnum">{n}</span>
                    <button onClick={() => addLine(m.id, '', 1, '')} className="h-full flex-1 text-lg font-bold" aria-label={'More ' + m.name}>+</button>
                  </div>
                ))}
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-6 px-4 text-center text-xs text-muted">
        <span className="vm mr-1 align-middle" aria-hidden="true" /> Veg · <span className="vm nv mr-1 align-middle" aria-hidden="true" /> Non-veg · Prices exclude {info.gstRate}% GST · Photos are for illustration · <a href="/credits" className="underline">Photo credits</a> · <a href="/privacy" className="underline">Privacy</a>
      </p>

      {count > 0 && !sheet && !dish && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
          <button onClick={() => setSheet(true)} className="mx-auto flex h-14 w-full max-w-xl items-center justify-between rounded-2xl bg-brand px-5 font-bold text-white">
            <span>{count} item{count > 1 ? 's' : ''} · {money(sub)}</span><span>View order →</span>
          </button>
        </div>
      )}

      {dish && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/45" onClick={(e) => { if (e.target === e.currentTarget) setDish(null); }}>
          <div role="dialog" aria-modal="true" aria-label={dish.d.name} className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white pb-[calc(16px+env(safe-area-inset-bottom))]">
            <div className="relative">
              <Photo d={dish.d} className="aspect-[16/10] w-full rounded-t-3xl" />
              <button onClick={() => setDish(null)} className="absolute right-3 top-3 h-9 w-9 rounded-full bg-white/90 text-xl shadow" aria-label="Close">×</button>
            </div>
            <div className="grid gap-4 p-4">
              <div>
                <div className="flex items-center gap-2"><span className={`vm ${dish.d.veg ? '' : 'nv'}`} /><h2 className="text-xl font-bold leading-tight">{dish.d.name}</h2></div>
                <div className="mt-1 text-sm text-muted">{dish.d.cat}</div>
              </div>
              {dish.d.sizes.length > 0 && (
                <fieldset className="grid gap-2">
                  <legend className="mb-2 text-sm font-bold">Choose size</legend>
                  {dish.d.sizes.map((s) => (
                    <label key={s.n} className={`flex h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 ${dish.size === s.n ? 'border-brand bg-brand-soft' : 'border-line'}`}>
                      <input type="radio" name="size" checked={dish.size === s.n} onChange={() => setDish({ ...dish, size: s.n })} className="h-4 w-4 accent-[var(--color-brand)]" />
                      <span className="flex-1 font-semibold">{s.n}</span>
                      <span className="font-bold tnum">{money(s.p)}</span>
                    </label>
                  ))}
                </fieldset>
              )}
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">Quantity</span>
                <div className="flex h-11 items-center overflow-hidden rounded-xl border border-line">
                  <button onClick={() => setDish({ ...dish, qty: Math.max(1, dish.qty - 1) })} className="h-full w-11 bg-canvas text-lg font-bold" aria-label="Less">−</button>
                  <span className="w-10 text-center text-lg font-bold tnum">{dish.qty}</span>
                  <button onClick={() => setDish({ ...dish, qty: Math.min(20, dish.qty + 1) })} className="h-full w-11 bg-canvas text-lg font-bold" aria-label="More">+</button>
                </div>
              </div>
              <input value={dish.note} maxLength={80} onChange={(e) => setDish({ ...dish, note: e.target.value })} placeholder="Note for the kitchen, e.g. less spicy" aria-label="Note for the kitchen" className="h-11 rounded-xl border border-line px-3 text-sm outline-none focus:border-brand" />
              <button onClick={() => { addLine(dish.d.id, dish.size, dish.qty, dish.note.trim()); setDish(null); say(`${dish.qty}× ${dish.d.name}${dish.size ? ' (' + dish.size + ')' : ''} added`); }} className="h-14 rounded-2xl bg-brand text-lg font-bold text-white">
                Add {dish.qty} · {money(dishPrice * dish.qty)}
              </button>
            </div>
          </div>
        </div>
      )}

      {sheet && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/45" onClick={(e) => { if (e.target === e.currentTarget) setSheet(false); }}>
          <div role="dialog" aria-modal="true" aria-label="Your order" className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">{take ? 'Your takeaway order' : `Your order · Table ${info.table?.name || ''}`}</h2>
              <button onClick={() => setSheet(false)} className="h-9 w-9 rounded-full bg-canvas text-xl" aria-label="Close">×</button>
            </div>
            {cart.length === 0 && <p className="py-6 text-center text-muted">Your order is empty.</p>}
            <ul className="grid gap-3">
              {cart.map((l, i) => {
                const m = byId.get(l.mid);
                if (!m) return null;
                return (
                  <li key={l.mid + '|' + l.size} className="grid gap-2 rounded-xl border border-line p-3">
                    <div className="flex items-center gap-3">
                      <Photo d={m} className="h-12 w-12 flex-none rounded-lg text-xl" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2"><span className={`vm ${m.veg ? '' : 'nv'}`} /><span className="truncate font-semibold">{m.name}</span></div>
                        {l.size && <div className="text-xs font-semibold text-muted">{l.size}</div>}
                      </div>
                      <span className="font-bold tnum">{money(priceOf(l) * l.qty)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 items-center overflow-hidden rounded-lg border border-line">
                        <button onClick={() => bump(i, -1)} className="h-full w-9 bg-canvas font-bold" aria-label="Less">−</button>
                        <span className="w-8 text-center font-bold tnum">{l.qty}</span>
                        <button onClick={() => bump(i, 1)} className="h-full w-9 bg-canvas font-bold" aria-label="More">+</button>
                      </div>
                      <input value={l.note} maxLength={80} onChange={(e) => setCart((c) => c.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} placeholder="Note, e.g. less spicy" aria-label={'Note for ' + m.name} className="h-9 min-w-0 flex-1 rounded-lg border border-line px-2 text-sm outline-none focus:border-brand" />
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 grid gap-3">
              <label className="grid gap-1 text-sm font-semibold text-muted">Your name{take ? '' : ' (optional)'}
                <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoComplete="name" className="h-11 rounded-xl border border-line px-3 font-normal text-ink outline-none focus:border-brand" />
              </label>
              {take && (
                <label className="grid gap-1 text-sm font-semibold text-muted">Mobile number (we call you if needed)
                  <input value={phone} maxLength={14} inputMode="tel" autoComplete="tel" onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s-]/g, ''))} placeholder="10-digit mobile" className="h-11 rounded-xl border border-line px-3 font-normal text-ink outline-none focus:border-brand" />
                </label>
              )}
            </div>
            <div className="mt-4 grid gap-1 text-sm tnum">
              <div className="flex justify-between"><span>Dishes</span><span>{money(sub)}</span></div>
              <div className="flex justify-between text-muted"><span>GST {info.gstRate}%</span><span>{money(tax)}</span></div>
              <div className="mt-1 flex justify-between border-t border-dashed border-line pt-2 text-lg font-extrabold"><span>Total</span><span>{money(sub + tax)}</span></div>
              <p className="text-xs text-muted">{take ? 'You pay when you pick up your order.' : 'You pay at the counter or to your waiter after your meal.'}</p>
              <p className="text-xs text-muted">{take ? 'We use your name and number only for this order. ' : ''}<a href="/privacy" className="underline">Privacy notice</a></p>
            </div>
            <button disabled={!cart.length || sending} onClick={send} className="mt-4 h-14 w-full rounded-2xl bg-brand text-lg font-bold text-white disabled:opacity-50">{sending ? 'Sending…' : take ? 'Send takeaway order' : 'Send order to kitchen'}</button>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-md rounded-xl bg-ink px-4 py-3 text-center text-sm font-semibold text-white shadow-lg">{toast}</div>
      )}
    </main>
  );
}
