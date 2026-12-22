import QRCode from 'qrcode';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { db } from '@/lib/db';
import { currentStaff } from '@/lib/auth';
import { can } from '@/lib/policy';
import PrintButton from './PrintButton';

export const dynamic = 'force-dynamic';

export default async function QrSheet() {
  const me = await currentStaff();
  if (!me || !can(me.role, 'config.write')) redirect('/staff');
  const h = await headers();
  const origin = process.env.APP_URL || `${h.get('x-forwarded-proto') || 'http'}://${h.get('host')}`;
  const [s, tables] = await Promise.all([db.setting.findUnique({ where: { id: 1 } }), db.diningTable.findMany({ orderBy: [{ sort: 'asc' }, { id: 'asc' }] })]);
  const cards = await Promise.all(tables.map(async (t) => ({ t, url: `${origin}/t/${t.token}`, svg: await QRCode.toString(`${origin}/t/${t.token}`, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#13241A', light: '#FFFFFF' } }) })));
  const menuUrl = `${origin}/menu`;
  const menuSvg = await QRCode.toString(menuUrl, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#13241A', light: '#FFFFFF' } });
  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Table QR codes</h1>
          <p className="text-sm text-muted">Print and place one card on each table. Customers scan to see the menu and order.</p>
        </div>
        <div className="flex gap-2"><a href="/staff#setup" className="rounded-lg border border-line bg-white px-4 py-2 font-semibold">Back</a><PrintButton /></div>
      </div>
      <section className="mb-6 flex break-inside-avoid flex-wrap items-center gap-4 rounded-2xl border-2 border-dashed border-brand bg-white p-4">
        <div className="w-28 flex-none" dangerouslySetInnerHTML={{ __html: menuSvg }} />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold uppercase tracking-[.12em] text-brand">{s?.name || 'CRAVE KITCHEN'}</div>
          <div className="text-2xl font-extrabold">Our menu</div>
          <div className="text-sm font-semibold">Scan to see the menu &amp; order takeaway</div>
          <a href={menuUrl} className="no-print mt-1 block break-all text-sm text-brand underline">{menuUrl}</a>
          <div className="no-print text-xs text-muted">Customers see photos and prices and can order takeaway (you accept each order). Share on WhatsApp, Instagram or Google, or print it for the door.</div>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 print:grid-cols-3">
        {cards.map(({ t, svg, url }) => (
          <section key={t.id} className="flex break-inside-avoid flex-col items-center gap-2 rounded-2xl border-2 border-brand bg-white p-4 text-center">
            <div className="text-xs font-bold uppercase tracking-[.12em] text-brand">{s?.name || 'CRAVE KITCHEN'}</div>
            <div className="w-full max-w-[180px]" dangerouslySetInnerHTML={{ __html: svg }} />
            <div className="text-3xl font-extrabold">{t.name}</div>
            <div className="text-sm font-semibold">Scan to see the menu &amp; order</div>
            <div className="no-print break-all text-[10px] text-muted">{url}</div>
          </section>
        ))}
      </div>
    </main>
  );
}
