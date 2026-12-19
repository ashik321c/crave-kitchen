// One-time move of all CREV KITCHEN data from Neon to Supabase, run inside the Vercel build
// (the Supabase address is a Vercel "Secret", readable only there). Runs only when:
//   MOVE_FROM_NEON=1, SUPABASE_DATABASE_URL is set, a Neon address is set, and Supabase has no staff yet
// (a fresh database). It never overwrites a Supabase database that is already in use.
// Any mismatch throws, which fails the build, so the current live site stays as it is.
process.env.TZ = 'UTC';
const { default: pg } = await import('pg');
const fs = await import('node:fs');
const CA = fs.readFileSync(new URL('../certs/supabase-root-2021.pem', import.meta.url), 'utf8');
/** Strict TLS against the pinned Supabase root CA for Supabase hosts (same rule as src/lib/pgssl.ts). */
function cfg(url) { const u = new URL(url); if (!/\.supabase\.(com|co)$/.test(u.hostname)) return { connectionString: url }; for (const k of ['sslmode', 'supa', 'pgbouncer']) u.searchParams.delete(k); return { connectionString: u.toString(), ssl: { ca: CA, rejectUnauthorized: true, servername: u.hostname } }; }

// Use session mode (5432) for the copy transaction when the transaction pooler (6543) is configured.
const TARGET = (() => { const v = process.env.SUPABASE_DIRECT_URL || process.env.SB2_POSTGRES_URL_NON_POOLING || process.env.SB_POSTGRES_URL_NON_POOLING || process.env.SUPABASE_DATABASE_URL; if (!v) return v; try { const u = new URL(v); if (u.hostname.endsWith('.pooler.supabase.com') && u.port === '6543') u.port = '5432'; return u.toString(); } catch { return v; } })();
const SOURCE = process.env.NEON_SOURCE_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const log = (...a) => console.log('[move-to-supabase]', ...a);

if (process.env.MOVE_FROM_NEON !== '1') { log('skipped (MOVE_FROM_NEON is not 1)'); process.exit(0); }
if (!TARGET || !SOURCE) { log('skipped (missing Supabase or Neon address)'); process.exit(0); }
if (TARGET === SOURCE) throw new Error('source and target are the same database');

// Parents first. Sessions are copied so staff stay logged in.
const TABLES = ['Setting', 'Counter', 'Staff', 'Session', 'MenuItem', 'DishPhoto', 'DiningTable', 'Order', 'OrderItem', 'AuditLog'];
const JSON_TYPES = new Set([114, 3802]);

const src = new pg.Client(cfg(SOURCE));
const dst = new pg.Client(cfg(TARGET));
await src.connect();
await dst.connect();
try {
  const staffThere = Number((await dst.query('select count(*)::int n from "Staff"')).rows[0].n);
  if (staffThere > 0) { log(`skipped: Supabase already has ${staffThere} staff (database in use)`); process.exit(0); }

  await dst.query('BEGIN');
  await dst.query(`TRUNCATE ${TABLES.map((t) => `"${t}"`).join(', ')} CASCADE`);
  const counts = {};
  for (const t of TABLES) {
    const r = await src.query(`select * from "${t}"`);
    counts[t] = r.rows.length;
    if (!r.rows.length) continue;
    const cols = r.fields.map((f) => f.name);
    const isJson = r.fields.map((f) => JSON_TYPES.has(f.dataTypeID));
    const per = Math.max(1, Math.floor(30000 / cols.length));
    for (let i = 0; i < r.rows.length; i += per) {
      const chunk = r.rows.slice(i, i + per);
      const vals = [];
      const tuples = chunk.map((row) => '(' + cols.map((c, j) => { const v = row[c]; vals.push(isJson[j] && v !== null ? JSON.stringify(v) : v); return '$' + vals.length; }).join(', ') + ')');
      await dst.query(`insert into "${t}" (${cols.map((c) => `"${c}"`).join(', ')}) values ${tuples.join(', ')}`, vals);
    }
  }
  await dst.query(`select setval(pg_get_serial_sequence('"AuditLog"', 'id'), greatest((select coalesce(max(id), 0) from "AuditLog"), 1), (select count(*) > 0 from "AuditLog"))`);

  // Verify inside the transaction: same row counts, same money totals, same counters.
  for (const t of TABLES) {
    const n = Number((await dst.query(`select count(*)::int n from "${t}"`)).rows[0].n);
    if (n !== counts[t]) throw new Error(`count mismatch on ${t}: ${counts[t]} → ${n}`);
  }
  const sum = (c) => c.query('select coalesce(sum(total),0)::bigint s, coalesce(max(no),0)::int m from "Order"').then((r) => r.rows[0].s + '/' + r.rows[0].m);
  const cnt = (c) => c.query('select "order", kot from "Counter" order by id').then((r) => JSON.stringify(r.rows));
  if ((await sum(src)) !== (await sum(dst))) throw new Error('order totals differ after copy');
  if ((await cnt(src)) !== (await cnt(dst))) throw new Error('bill counters differ after copy');
  await dst.query('COMMIT');
  log('done:', TABLES.map((t) => `${t} ${counts[t]}`).join(', '), '· order totals and counters match');
} catch (e) {
  await dst.query('ROLLBACK').catch(() => {});
  console.error('[move-to-supabase] FAILED:', e.message);
  process.exit(1);
} finally {
  await src.end().catch(() => {});
  await dst.end().catch(() => {});
}
