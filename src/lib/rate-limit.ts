/**
 * Simpleng limitasyon sa dami ng subok (nasa memory ng server).
 * Sapat para sa isang shop na may isang server; nare-reset kapag nag-restart ang app.
 */
type Entry = { count: number; resetAt: number };
const buckets = new Map<string, Entry>();

export type Limit = { max: number; windowMs: number };

/** Itala ang isang subok. `ok: false` kapag lampas na; `retryAfter` sa segundo. */
export function hit(key: string, limit: Limit, now = Date.now()): { ok: boolean; retryAfter: number } {
  // Linisin paminsan-minsan para hindi lumaki ang memory
  if (buckets.size > 5000) for (const [k, e] of buckets) if (e.resetAt <= now) buckets.delete(k);

  const e = buckets.get(key);
  if (!e || e.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + limit.windowMs });
    return { ok: true, retryAfter: 0 };
  }
  e.count += 1;
  return e.count > limit.max ? { ok: false, retryAfter: Math.ceil((e.resetAt - now) / 1000) } : { ok: true, retryAfter: 0 };
}

export function clear(key: string) {
  buckets.delete(key);
}

/** IP ng bisita (galing sa proxy headers ng hosting) */
export function clientIp(h: Headers) {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

export function minutesLabel(seconds: number) {
  const m = Math.ceil(seconds / 60);
  return m <= 1 ? "1 minuto" : `${m} minuto`;
}

export const LIMITS = {
  /** Maling login para sa isang email mula sa isang IP */
  loginPerAccount: { max: 5, windowMs: 15 * 60_000 },
  /** Maling login sa isang email mula sa kahit saang IP (kung sakaling pineke ang IP) */
  loginPerEmail: { max: 20, windowMs: 15 * 60_000 },
  /** Lahat ng login mula sa isang IP */
  loginPerIp: { max: 30, windowMs: 15 * 60_000 },
  /** Online booking mula sa isang IP */
  bookingPerIp: { max: 5, windowMs: 60 * 60_000 },
} satisfies Record<string, Limit>;
