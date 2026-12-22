import { z } from 'zod';
import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { handle, HttpError, json } from '@/lib/http';

export const dynamic = 'force-dynamic';

const query = z.object({
  from: z.iso.date(), to: z.iso.date(),
  compareFrom: z.iso.date(), compareTo: z.iso.date(),
  zone: z.string().max(80).regex(/^[A-Za-z_]+(?:\/[A-Za-z0-9_+\-]+)*$/),
});

export const GET = handle(async (req) => {
  await requireStaff('data.export');
  const parsed = query.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) throw new HttpError(400, 'Check the report dates and time zone.');
  const { from, to, compareFrom, compareTo, zone } = parsed.data;
  if (from > to || compareFrom > compareTo || compareTo >= from || compareFrom < '0001-01-01') {
    throw new HttpError(400, 'Invalid report interval.');
  }
  try { new Intl.DateTimeFormat('en', { timeZone: zone }); }
  catch { throw new HttpError(400, 'Unknown time zone.'); }

  // Prisma stores UTC in timestamp columns. Convert local midnights separately for DST.
  const result = await db.$transaction(async tx => {
    const [bounds] = await tx.$queryRaw<{ start: Date; end: Date; prior: Date; stop: Date }[]>`
      SELECT ${from}::date::timestamp AT TIME ZONE ${zone} AS start,
             (${to}::date + 1)::timestamp AT TIME ZONE ${zone} AS "end",
             ${compareFrom}::date::timestamp AT TIME ZONE ${zone} AS prior,
             (${compareTo}::date + 1)::timestamp AT TIME ZONE ${zone} AS stop`;
    const { start, end, prior, stop } = bounds;
    const days = await tx.$queryRaw`
      SELECT to_char("paidAt" AT TIME ZONE 'UTC' AT TIME ZONE ${zone},'YYYY-MM-DD') AS k,
             COUNT(*)::int AS bills, SUM(sub)::float8 AS gross, SUM(disc)::float8 AS disc,
             SUM(tax)::float8 AS tax, SUM(total)::float8 AS net,
             SUM(CASE WHEN method='Cash' THEN total ELSE 0 END)::float8 AS cash,
             SUM(CASE WHEN method='Card' THEN total ELSE 0 END)::float8 AS card,
             SUM(CASE WHEN method='UPI' THEN total ELSE 0 END)::float8 AS upi
      FROM "Order" WHERE status='paid'
        AND "paidAt" >= (${start}::timestamptz AT TIME ZONE 'UTC')
        AND "paidAt" < (${end}::timestamptz AT TIME ZONE 'UTC')
      GROUP BY 1 ORDER BY 1`;
    const items = await tx.$queryRaw`
      SELECT i.name, i.cat, SUM(i.qty)::float8 AS qty, SUM(i.price::bigint*i.qty)::float8 AS rev
      FROM "OrderItem" i JOIN "Order" o ON i."orderId"=o.id
      WHERE o.status='paid' AND o."paidAt" >= (${start}::timestamptz AT TIME ZONE 'UTC')
        AND o."paidAt" < (${end}::timestamptz AT TIME ZONE 'UTC')
      GROUP BY i.name, i.cat`;
    const previous = await tx.order.aggregate({
      where: { status: 'paid', paidAt: { gte: prior, lt: stop } }, _sum: { total: true }
    });
    return { days, items, previous: previous._sum.total ?? 0 };
  }, { isolationLevel: 'RepeatableRead' });
  return json(result);
});
