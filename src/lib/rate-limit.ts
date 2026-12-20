import "server-only";
import { db } from "./db";

/**
 * Limitasyon sa dami ng subok (login, online booking).
 * Nasa database ang bilang, dahil sa Netlify ay maraming maliliit na server na walang pinagsasaluhang memory.
 */
export type Limit = { max: number; windowMs: number };
export type Verdict = { ok: boolean; retryAfter: number };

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

/** Pasya batay sa bilang matapos itala ang subok; `retryAfter` sa segundo */
export function verdict(count: number, resetAt: Date, limit: Limit, now = Date.now()): Verdict {
  return count > limit.max ? { ok: false, retryAfter: Math.max(1, Math.ceil((resetAt.getTime() - now) / 1000)) } : { ok: true, retryAfter: 0 };
}

/** Itala ang isang subok at alamin kung lampas na (atomic, kaya ligtas kahit sabay-sabay) */
export async function hit(key: string, limit: Limit): Promise<Verdict> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + limit.windowMs);
  const rows = await db.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;
  // Linisin paminsan-minsan ang mga luma na
  if (Math.random() < 0.02) await db.rateLimit.deleteMany({ where: { resetAt: { lt: now } } });
  return verdict(rows[0].count, rows[0].resetAt, limit, now.getTime());
}

export async function clear(key: string) {
  await db.rateLimit.deleteMany({ where: { key } });
}

/** IP ng bisita. Sa Netlify, ang x-nf-client-connection-ip ang hindi napepeke. */
export function clientIp(h: Headers) {
  return (
    h.get("x-nf-client-connection-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "local"
  );
}

export function minutesLabel(seconds: number) {
  const m = Math.ceil(seconds / 60);
  return m <= 1 ? "1 minuto" : `${m} minuto`;
}
