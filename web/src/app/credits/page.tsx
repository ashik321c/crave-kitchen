import type { Metadata } from 'next';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Photo credits · CRAVE KITCHEN' };

type Credit = { file: string; author: string; license: string; url: string };

/** Attribution for the demo dish photos (Wikimedia Commons, open licences). Only photos still in use are listed. */
export default async function Credits() {
  let credits: Record<string, Credit> = {};
  try { credits = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/dishes/credits.json'), 'utf8')); } catch { /* none */ }
  const menu = await db.menuItem.findMany({ where: { photo: { startsWith: '/dishes/' } }, orderBy: [{ sort: 'asc' }, { id: 'asc' }], select: { name: true, photo: true } });
  const rows = menu.map((m) => ({ name: m.name, c: credits[m.photo.replace(/^\/dishes\/|\.jpg$/g, '')] })).filter((r) => r.c);
  return (
    <main className="mx-auto max-w-2xl p-4 sm:p-8">
      <a href="/menu" className="text-sm font-semibold text-brand underline">← Back to the menu</a>
      <h1 className="mt-3 text-2xl font-bold">Photo credits</h1>
      <p className="mt-1 text-sm text-muted">Sample dish photos from Wikimedia Commons, used under their open licences. Photos are for illustration; dishes may look different.</p>
      <ul className="mt-5 grid gap-2">
        {rows.map((r) => (
          <li key={r.name} className="rounded-xl border border-line bg-white p-3 text-sm">
            <div className="font-semibold">{r.name}</div>
            <div className="text-muted">“{r.c.file}” by {r.c.author} · {r.c.license} · <a href={r.c.url} className="text-brand underline" rel="noopener noreferrer" target="_blank">source</a></div>
          </li>
        ))}
        {rows.length === 0 && <li className="text-muted">No sample photos in use.</li>}
      </ul>
    </main>
  );
}
