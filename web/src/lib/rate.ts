import { HttpError } from './http';

// Basic in-memory limiter (per server instance). Good enough to stop casual abuse of the public QR endpoints.
const buckets = new Map<string, { n: number; reset: number }>();

export function rateLimit(key: string, max: number, windowMs: number, message = 'Too many requests. Please wait a moment.') {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
  } else if (++b.n > max) {
    throw new HttpError(429, message, 'rate_limited');
  }
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
}
