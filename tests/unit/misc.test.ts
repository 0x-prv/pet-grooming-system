import { afterEach, describe, expect, it, vi } from "vitest";
import { csvCell } from "@/lib/csv";
import { LIMITS, clear, clientIp, hit } from "@/lib/rate-limit";
import { parsePeriod } from "@/lib/reports";
import { canMove } from "@/lib/status-flow";

describe("canMove", () => {
  const admin = { id: "a", role: "ADMIN" as const };
  const joy = { id: "joy", role: "GROOMER" as const };
  it("pasulong at pabalik lang, isang hakbang", () => {
    expect(canMove(admin, { status: "CONFIRMED", groomerId: null }, "CHECKED_IN")).toBe(true);
    expect(canMove(admin, { status: "CHECKED_IN", groomerId: null }, "CONFIRMED")).toBe(true);
    expect(canMove(admin, { status: "CONFIRMED", groomerId: null }, "DONE")).toBe(false);
    expect(canMove(admin, { status: "PENDING", groomerId: null }, "CONFIRMED")).toBe(false);
  });
  it("ang groomer: sariling booking lang, at hindi check-in o pickup", () => {
    expect(canMove(joy, { status: "CHECKED_IN", groomerId: "joy" }, "IN_PROGRESS")).toBe(true);
    expect(canMove(joy, { status: "CHECKED_IN", groomerId: "mark" }, "IN_PROGRESS")).toBe(false);
    expect(canMove(joy, { status: "CONFIRMED", groomerId: "joy" }, "CHECKED_IN")).toBe(false);
    expect(canMove(joy, { status: "DONE", groomerId: "joy" }, "PICKED_UP")).toBe(false);
  });
});

describe("csvCell", () => {
  it("nilalagyan ng quotes ang may comma o quote", () => {
    expect(csvCell("Cruz, Ana")).toBe('"Cruz, Ana"');
    expect(csvCell('sabi "hi"')).toBe('"sabi ""hi"""');
    expect(csvCell(null)).toBe("");
    expect(csvCell(500)).toBe("500");
  });
  it("hinaharangan ang formula injection sa Excel", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("@cmd")).toBe("'@cmd");
  });
});

describe("parsePeriod", () => {
  afterEach(() => vi.useRealTimers());
  it("ayos ang presets batay sa petsa ngayon (Manila)", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-20T02:00:00Z"));
    expect(parsePeriod({})).toMatchObject({ from: "2026-12-01", to: "2026-12-20", preset: "month" });
    expect(parsePeriod({ p: "7d" })).toMatchObject({ from: "2026-12-14", to: "2026-12-20", days: 7 });
    expect(parsePeriod({ p: "lastmonth" })).toMatchObject({ from: "2026-11-01", to: "2026-11-30" });
  });
  it("pinagpapalit kapag baligtad, at may limitasyon ang haba", () => {
    expect(parsePeriod({ from: "2026-12-10", to: "2026-12-01" })).toMatchObject({ from: "2026-12-01", to: "2026-12-10", preset: null });
    expect(parsePeriod({ from: "2020-01-01", to: "2026-12-31" }).days).toBe(366);
  });
});

describe("rate limit", () => {
  it("hinaharang pagkalampas ng max, at bumabalik pagkatapos ng window", () => {
    const lim = { max: 2, windowMs: 1000 };
    expect(hit("t1", lim, 0).ok).toBe(true);
    expect(hit("t1", lim, 10).ok).toBe(true);
    const blocked = hit("t1", lim, 20);
    expect(blocked).toEqual({ ok: false, retryAfter: 1 });
    expect(hit("t1", lim, 1001).ok).toBe(true);
  });
  it("clear ay nire-reset ang bilang", () => {
    for (let i = 0; i < LIMITS.loginPerAccount.max; i++) hit("t2", LIMITS.loginPerAccount);
    expect(hit("t2", LIMITS.loginPerAccount).ok).toBe(false);
    clear("t2");
    expect(hit("t2", LIMITS.loginPerAccount).ok).toBe(true);
  });
  it("kinukuha ang IP mula sa proxy headers", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
    expect(clientIp(new Headers({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
    expect(clientIp(new Headers())).toBe("local");
  });
});
