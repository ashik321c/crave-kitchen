// Runs once when the server starts. On Render (an always-on server) it replaces Vercel's daily cron:
// a tiny query every 12 hours keeps the free Supabase database from pausing for inactivity.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || !process.env.RENDER) return;
  const { db } = await import('./lib/db');
  const ping = () => db.$queryRaw`select 1`.catch((e: unknown) => console.error('keep-awake failed', e));
  setTimeout(ping, 60_000);
  setInterval(ping, 12 * 60 * 60 * 1000);
}
