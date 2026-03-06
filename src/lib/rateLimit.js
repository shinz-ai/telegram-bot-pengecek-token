const buckets = new Map();

export function rateLimit({ key, windowMs = 4000, max = 1 }) {
  const now = Date.now();
  const b = buckets.get(key) || { count: 0, resetAt: now + windowMs };

  if (now > b.resetAt) {
    b.count = 0;
    b.resetAt = now + windowMs;
  }

  b.count += 1;
  buckets.set(key, b);

  const ok = b.count <= max;
  const retryAfterMs = ok ? 0 : Math.max(0, b.resetAt - now);

  return { ok, retryAfterMs };
}
