import type { Metadata } from 'next';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Privacy notice · CRAVE KITCHEN' };

/** Plain-language privacy notice for customers who order by QR code or the menu link. */
export default async function Privacy() {
  const s = await db.setting.findUnique({ where: { id: 1 } });
  const name = s?.name || 'CRAVE KITCHEN';
  const contact = [s?.phone, s?.address].filter(Boolean).join(' · ');
  return (
    <main className="mx-auto max-w-2xl p-4 pb-12 sm:p-8">
      <a href="/menu" className="text-sm font-semibold text-brand underline">← Back to the menu</a>
      <h1 className="mt-3 text-2xl font-bold">Privacy notice</h1>
      <p className="mt-1 text-sm text-muted">How {name} uses your details when you order from your phone.</p>
      <div className="mt-6 grid gap-5 text-[15px] leading-relaxed">
        <section>
          <h2 className="font-bold">What we collect</h2>
          <ul className="mt-1 list-disc pl-5">
            <li>The dishes you order, sizes, notes and the total.</li>
            <li>Your name, if you type it.</li>
            <li>For takeaway: your mobile number.</li>
            <li>Your phone keeps a small note of your recent orders so it can show their status. You can clear it by clearing your browser data.</li>
          </ul>
          <p className="mt-2">We do not ask for card or bank details. You pay at the restaurant.</p>
        </section>
        <section>
          <h2 className="font-bold">Why we use it</h2>
          <p className="mt-1">Only to prepare your order, call you if there is a question about it, and keep our sales and tax records.</p>
        </section>
        <section>
          <h2 className="font-bold">Who can see it</h2>
          <p className="mt-1">Only {name} staff, through the restaurant&apos;s order system. We do not sell your details or use them for advertising. The order system is hosted by Vercel and Supabase, who store the data for us.</p>
        </section>
        <section>
          <h2 className="font-bold">How long we keep it</h2>
          <p className="mt-1">Order records are kept with our sales records for as long as the law requires for billing and tax.</p>
        </section>
        <section>
          <h2 className="font-bold">Your choices</h2>
          <p className="mt-1">You can order without giving your name at the table. To see, correct or remove your details, ask our staff{contact ? ' or contact us: ' + contact : ''}.</p>
        </section>
      </div>
    </main>
  );
}
