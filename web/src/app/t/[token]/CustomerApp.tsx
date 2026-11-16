'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type Dish = { id: string; name: string; price: number; cat: string; veg: boolean; avail: boolean };
type TableInfo = { restaurant: string; currency: string; gstRate: number; requireApproval: boolean; table: { name: string; zone: string }; menu: Dish[] };
type Line = { mid: string; qty: number; note: string };
type Sent = { ref: string; status: string; ks: string; bill: number | null; merged: boolean; total: number; createdAt: number; items: string[] };

const CAT_ORDER = ['Starters', 'Main Course', 'Breads', 'Rice & Biryani', 'Chinese', 'Desserts', 'Beverages'];

function storeKey(token: string) { return 'crev_qr_' + token; }
function readRefs(token: string): string[] {
  try { const v = JSON.parse(localStorage.getItem(storeKey(token)) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(-10) : []; } catch { return []; }
}
function writeRefs(token: string, refs: string[]) { try { localStorage.setItem(storeKey(token), JSON.stringify(refs.slice(-10))); } catch { /* private mode */ } }

function statusLabel(o: Sent, approval: boolean) {
  if (o.status === 'pending') return { text: approval ? 'Waiting for staff to confirm' : 'Received', tone: 'warn' };
  if (o.status === 'rejected' || o.status === 'cancelled') return { text: 'Not accepted. Please ask a staff member.', tone: 'bad' };
  if (o.status === 'paid') return { text: 'Paid. Thank you!', tone: 'ok' };
  if (o.ks === 'new') return { text: 'Sent to the kitchen', tone: 'ok' };
  if (o.ks === 'preparing') return { text: 'Being prepared', tone: 'warn' };
  if (o.ks === 'ready') return { text: 'Ready, coming to your table', tone: 'ok' };
  return { text: 'Served. Enjoy your meal!', tone: 'ok' };
}

export default function CustomerApp({ token }: { token: string }) {
  const [info, setInfo] = useState<TableInfo | null>(null);
  const [error, setError] = useState('');
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [cart, setCart] = useState<Line[]>([]);
  const [sheet, setSheet] = useState(false);
  const [name, setName] = useState('');
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState('');
  const [sent, setSent] = useState<Sent[]>([]);
  const [refs, setRefs] = useState<string[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const say = useCallback((m: string) => { setToast(m); if (toastTimer.current) clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(''), 3200); }, []);

  const loadMenu = useCallback(async () => {
    try {
      const r = await fetch('/api/public/table/' + encodeURIComponent(token), { cache: 'no-store' });
      const j = await r.json();
      if (!r.ok) { setError(j.error || 'This QR code is not valid.'); return; }
      setInfo(j); setError('');
    } catch { setError('No internet connection. Please check your connection and try again.'); }
  }, [token]);

  useEffect(() => { loadMenu(); setRefs(readRefs(token)); const t = setInterval(loadMenu, 60_000); return () => clearInterval(t); }, [loadMenu, token]);

  // Order status polling
  useEffect(() => {
    if (!refs.length) { setSent([]); return; }
    let stop = false;
    const tick = async () => {
      try {
        const r = await fetch(`/api/public/orders?token=${encodeURIComponent(token)}&ids=${refs.join(',')}`, { cache: 'no-store' });
        if (r.ok && !stop) { const j = await r.json(); setSent((j.orders as Sent[]).sort((a, b) => b.createdAt - a.createdAt)); }
      } catch { /* try again next tick */ }
    };
    tick();
    const t = setInterval(tick, 4000);
    return () => { stop = true; clearInterval(t); };
  }, [refs, token]);

  const byId = useMemo(() => new Map((info?.menu || []).map((m) => [m.id, m])), [info]);
  const cats = useMemo(() => { const set = new Set((info?.menu || []).map((m) => m.cat)); return ['All', ...CAT_ORDER.filter((c) => set.has(c)), ...[...set].filter((c) => !CAT_ORDER.includes(c))]; }, [info]);
  const list = useMemo(() => (info?.menu || []).filter((m) => (cat === 'All' || m.cat === cat) && (!q.trim() || m.name.toLowerCase().includes(q.trim().toLowerCase()))), [info, cat, q]);
  const qtyOf = (id: string) => cart.filter((l) => l.mid === id).reduce((s, l) => s + l.qty, 0);
  const count = cart.reduce((s, l) => s + l.qty, 0);
  const sub = cart.reduce((s, l) => s + (byId.get(l.mid)?.price || 0) * l.qty, 0);
  const tax = info ? Math.round((sub * info.gstRate) / 100 + 1e-9) : 0;
  const money = (n: number) => (info?.currency || '₹') + Math.round(n).toLocaleString('en-IN');

  function add(id: string) { setCart((c) => { const i = c.findIndex((l) => l.mid === id); if (i >= 0) { const n = [...c]; n[i] = { ...n[i], qty: Math.min(20, n[i].qty + 1) }; return n; } return [...c, { mid: id, qty: 1, note: '' }]; }); }
  function dec(id: string) { setCart((c) => { const i = c.findIndex((l) => l.mid === id); if (i < 0) return c; const n = [...c]; if (n[i].qty <= 1) n.splice(i, 1); else n[i] = { ...n[i], qty: n[i].qty - 1 }; return n; }); }

  async function send() {
    if (!cart.length || sending) return;
    const soldOut = cart.find((l) => !byId.get(l.mid)?.avail);
    if (soldOut) { say(`${byId.get(soldOut.mid)?.name || 'A dish'} just sold out. Please remove it.`); return; }
    setSending(true);
    try {
      const r = await fetch('/api/public/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, items: cart.map((l) => ({ mid: l.mid, qty: l.qty, note: l.note.trim() })), name: name.trim() }) });
      const j = await r.json();
      if (!r.ok) { say(j.error || 'Could not send the order. Please try again.'); if (j.code === 'sold_out') loadMenu(); return; }
      const next = [...refs, j.ref as string]; setRefs(next); writeRefs(token, next);
      setCart([]); setSheet(false); window.scrollTo({ top: 0, behavior: 'smooth' });
      say(info?.requireApproval ? 'Order sent! A staff member will confirm it shortly.' : 'Order sent to the kitchen!');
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

  if (!info) return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center justify-center p-6 text-muted">Opening the menu…</main>
  );

  return (
    <main className="mx-auto max-w-xl pb-32">
      <header className="bg-brand-dark px-4 pb-5 pt-[calc(16px+env(safe-area-inset-top))] text-white">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-white text-sm font-extrabold text-brand-dark">CK</div>
            <div>
              <div className="text-base font-bold tracking-[.06em]">{info.restaurant}</div>
              <div className="text-xs text-white/70">Order from your table</div>
            </div>
          </div>
          <div className="rounded-xl bg-white/15 px-3 py-1.5 text-right">
            <div className="text-[10px] uppercase tracking-[.1em] text-white/70">Table</div>
            <div className="text-lg font-extrabold leading-tight">{info.table.name}</div>
          </div>
        </div>
      </header>

      {sent.length > 0 && (
        <section className="mx-4 -mt-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
          <h2 className="mb-2 text-sm font-bold">Your orders</h2>
          <ul className="grid gap-3">
            {sent.map((o) => {
              const s = statusLabel(o, info.requireApproval);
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
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes" aria-label="Search dishes" className="mb-3 h-11 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-brand" />
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist">
          {cats.map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={`h-9 flex-none rounded-full border px-4 text-sm font-semibold ${cat === c ? 'border-brand bg-brand text-white' : 'border-line bg-white'}`}>{c}</button>
          ))}
        </div>
      </div>

      <ul className="grid gap-2 px-4">
        {list.length === 0 && <li className="py-10 text-center text-muted">No dishes match your search.</li>}
        {list.map((m) => {
          const n = qtyOf(m.id);
          return (
            <li key={m.id} className={`flex items-center gap-3 rounded-2xl border bg-white p-3 ${n ? 'border-brand' : 'border-line'} ${m.avail ? '' : 'opacity-50'}`}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><span className={`vm ${m.veg ? '' : 'nv'}`} aria-label={m.veg ? 'Veg' : 'Non-veg'} /><span className="font-semibold leading-tight">{m.name}</span></div>
                <div className="mt-1 text-sm font-bold tnum">{money(m.price)}{!m.avail && <span className="ml-2 text-xs font-bold uppercase text-bad">Sold out</span>}</div>
              </div>
              {m.avail && (n === 0 ? (
                <button onClick={() => add(m.id)} className="h-10 rounded-xl border-2 border-brand px-5 font-bold text-brand">Add</button>
              ) : (
                <div className="flex h-10 items-center overflow-hidden rounded-xl bg-brand text-white">
                  <button onClick={() => dec(m.id)} className="h-full w-10 text-lg font-bold" aria-label={'Less ' + m.name}>−</button>
                  <span className="w-6 text-center font-bold tnum">{n}</span>
                  <button onClick={() => add(m.id)} className="h-full w-10 text-lg font-bold" aria-label={'More ' + m.name}>+</button>
                </div>
              ))}
            </li>
          );
        })}
      </ul>

      {count > 0 && !sheet && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
          <button onClick={() => setSheet(true)} className="mx-auto flex h-14 w-full max-w-xl items-center justify-between rounded-2xl bg-brand px-5 font-bold text-white">
            <span>{count} item{count > 1 ? 's' : ''} · {money(sub)}</span><span>View order →</span>
          </button>
        </div>
      )}

      {sheet && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/45" onClick={(e) => { if (e.target === e.currentTarget) setSheet(false); }}>
          <div role="dialog" aria-modal="true" aria-label="Your order" className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Your order · Table {info.table.name}</h2>
              <button onClick={() => setSheet(false)} className="h-9 w-9 rounded-full bg-canvas text-xl" aria-label="Close">×</button>
            </div>
            {cart.length === 0 && <p className="py-6 text-center text-muted">Your order is empty.</p>}
            <ul className="grid gap-3">
              {cart.map((l, i) => {
                const m = byId.get(l.mid);
                if (!m) return null;
                return (
                  <li key={l.mid + i} className="grid gap-2 rounded-xl border border-line p-3">
                    <div className="flex items-center gap-2">
                      <span className={`vm ${m.veg ? '' : 'nv'}`} />
                      <span className="flex-1 font-semibold">{m.name}</span>
                      <span className="font-bold tnum">{money(m.price * l.qty)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 items-center overflow-hidden rounded-lg border border-line">
                        <button onClick={() => dec(m.id)} className="h-full w-9 bg-canvas font-bold" aria-label="Less">−</button>
                        <span className="w-8 text-center font-bold tnum">{l.qty}</span>
                        <button onClick={() => add(m.id)} className="h-full w-9 bg-canvas font-bold" aria-label="More">+</button>
                      </div>
                      <input value={l.note} maxLength={80} onChange={(e) => setCart((c) => c.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} placeholder="Note, e.g. less spicy" aria-label={'Note for ' + m.name} className="h-9 min-w-0 flex-1 rounded-lg border border-line px-2 text-sm outline-none focus:border-brand" />
                    </div>
                  </li>
                );
              })}
            </ul>
            <label className="mt-4 grid gap-1 text-sm font-semibold text-muted">Your name (optional)
              <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} className="h-11 rounded-xl border border-line px-3 font-normal text-ink outline-none focus:border-brand" />
            </label>
            <div className="mt-4 grid gap-1 text-sm tnum">
              <div className="flex justify-between"><span>Dishes</span><span>{money(sub)}</span></div>
              <div className="flex justify-between text-muted"><span>GST {info.gstRate}%</span><span>{money(tax)}</span></div>
              <div className="mt-1 flex justify-between border-t border-dashed border-line pt-2 text-lg font-extrabold"><span>Total</span><span>{money(sub + tax)}</span></div>
              <p className="text-xs text-muted">You pay at the counter or to your waiter after your meal.</p>
            </div>
            <button disabled={!cart.length || sending} onClick={send} className="mt-4 h-14 w-full rounded-2xl bg-brand text-lg font-bold text-white disabled:opacity-50">{sending ? 'Sending…' : 'Send order to kitchen'}</button>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-md rounded-xl bg-ink px-4 py-3 text-center text-sm font-semibold text-white shadow-lg">{toast}</div>
      )}
    </main>
  );
}
