import "server-only";
import { addDays, dayStart, isYmd, ymdOf } from "./availability";
import { db } from "./db";

export const PRESETS = [
  { id: "7d", label: "Huling 7 araw" },
  { id: "30d", label: "Huling 30 araw" },
  { id: "month", label: "Ngayong buwan" },
  { id: "lastmonth", label: "Nakaraang buwan" },
] as const;

export type Period = { from: string; to: string; preset: string | null; days: number };

const MAX_DAYS = 366;

function daysBetween(a: string, b: string) {
  return Math.round((dayStart(b).getTime() - dayStart(a).getTime()) / 86_400_000) + 1;
}

/** Basahin ang panahon mula sa URL (?p=7d o ?from=&to=). Default: ngayong buwan. */
export function parsePeriod(q: { p?: string; from?: string; to?: string }): Period {
  const today = ymdOf(new Date());
  const month = today.slice(0, 7);
  if (isYmd(q.from) && isYmd(q.to)) {
    const to = q.from <= q.to ? q.to : q.from;
    let from = q.from <= q.to ? q.from : q.to;
    if (daysBetween(from, to) > MAX_DAYS) from = addDays(to, -(MAX_DAYS - 1));
    return { from, to, preset: null, days: daysBetween(from, to) };
  }
  let from: string;
  let to = today;
  switch (q.p) {
    case "7d":
      from = addDays(today, -6);
      break;
    case "30d":
      from = addDays(today, -29);
      break;
    case "lastmonth": {
      const firstThis = `${month}-01`;
      to = addDays(firstThis, -1);
      from = `${to.slice(0, 7)}-01`;
      break;
    }
    default:
      from = `${month}-01`;
  }
  const preset = PRESETS.some((p) => p.id === q.p) ? q.p! : "month";
  return { from, to, preset, days: daysBetween(from, to) };
}

export type Bucket = { key: string; label: string; amount: number; count: number };

/** Lahat ng numero para sa reports page */
export async function getReport(period: Period) {
  const start = dayStart(period.from);
  const end = dayStart(addDays(period.to, 1));
  const now = new Date();

  const [payments, appointments, newCustomers] = await Promise.all([
    db.payment.findMany({
      where: { paidAt: { gte: start, lt: end } },
      select: {
        amount: true,
        discount: true,
        method: true,
        paidAt: true,
        appointment: {
          select: {
            groomerId: true,
            services: { select: { price: true, service: { select: { id: true, name: true } } } },
          },
        },
      },
    }),
    db.appointment.findMany({
      where: { startAt: { gte: start, lt: end } },
      select: {
        status: true,
        source: true,
        startAt: true,
        endAt: true,
        startedAt: true,
        doneAt: true,
        groomerId: true,
        groomer: { select: { name: true } },
      },
    }),
    db.customer.count({ where: { createdAt: { gte: start, lt: end } } }),
  ]);

  // ---- Buod
  const revenue = payments.reduce((s, p) => s + p.amount, 0);
  const discounts = payments.reduce((s, p) => s + p.discount, 0);
  const groomed = appointments.filter((a) => a.status === "DONE" || a.status === "PICKED_UP");
  // Mga booking na dapat nangyari na (hindi pending/cancelled, at lumipas na ang oras)
  const due = appointments.filter((a) => !["PENDING", "CANCELLED"].includes(a.status) && a.startAt < now);
  const noShows = due.filter((a) => a.status === "NO_SHOW").length;
  const cancelled = appointments.filter((a) => a.status === "CANCELLED").length;

  // ---- Kita bawat araw (o bawat buwan kapag mahaba ang panahon)
  const monthly = period.days > 62;
  const buckets: Bucket[] = [];
  if (monthly) {
    for (let m = period.from.slice(0, 7); m <= period.to.slice(0, 7); ) {
      const d = new Date(`${m}-01T00:00:00Z`);
      buckets.push({ key: m, label: d.toLocaleDateString("en-PH", { month: "short", year: "2-digit", timeZone: "UTC" }), amount: 0, count: 0 });
      d.setUTCMonth(d.getUTCMonth() + 1);
      m = d.toISOString().slice(0, 7);
    }
  } else {
    for (let i = 0; i < period.days; i++) {
      const ymd = addDays(period.from, i);
      const d = new Date(`${ymd}T00:00:00Z`);
      buckets.push({ key: ymd, label: d.toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "UTC" }), amount: 0, count: 0 });
    }
  }
  const index = new Map(buckets.map((b, i) => [b.key, i]));
  for (const p of payments) {
    const ymd = ymdOf(p.paidAt);
    const i = index.get(monthly ? ymd.slice(0, 7) : ymd);
    if (i != null) {
      buckets[i].amount += p.amount;
      buckets[i].count += 1;
    }
  }

  // ---- Services (presyo bago ang discount, mula sa mga bayad na booking)
  const svc = new Map<string, { name: string; count: number; amount: number }>();
  for (const p of payments) {
    for (const s of p.appointment.services) {
      const row = svc.get(s.service.id) ?? { name: s.service.name, count: 0, amount: 0 };
      row.count += 1;
      row.amount += s.price;
      svc.set(s.service.id, row);
    }
  }
  const services = [...svc.values()].sort((a, b) => b.amount - a.amount);

  // ---- Groomers
  const gm = new Map<string, { name: string; pets: number; revenue: number; actual: number[]; planned: number[] }>();
  const groomerRow = (id: string, name: string) => {
    if (!gm.has(id)) gm.set(id, { name, pets: 0, revenue: 0, actual: [], planned: [] });
    return gm.get(id)!;
  };
  for (const a of groomed) {
    if (!a.groomerId) continue;
    const row = groomerRow(a.groomerId, a.groomer?.name ?? "—");
    row.pets += 1;
    if (a.startedAt && a.doneAt && a.doneAt > a.startedAt) {
      row.actual.push((a.doneAt.getTime() - a.startedAt.getTime()) / 60_000);
      row.planned.push((a.endAt.getTime() - a.startAt.getTime()) / 60_000);
    }
  }
  const names = new Map(appointments.filter((a) => a.groomerId).map((a) => [a.groomerId!, a.groomer?.name ?? "—"]));
  for (const p of payments) {
    const id = p.appointment.groomerId;
    if (id) groomerRow(id, names.get(id) ?? "Groomer").revenue += p.amount;
  }
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : null);
  const groomers = [...gm.values()]
    .map((g) => ({ name: g.name, pets: g.pets, revenue: g.revenue, avgActual: avg(g.actual), avgPlanned: avg(g.planned), timed: g.actual.length }))
    .sort((a, b) => b.revenue - a.revenue);

  // ---- Paraan ng bayad at pinanggalingan ng booking
  const methods = new Map<string, { count: number; amount: number }>();
  for (const p of payments) {
    const row = methods.get(p.method) ?? { count: 0, amount: 0 };
    row.count += 1;
    row.amount += p.amount;
    methods.set(p.method, row);
  }
  const booked = appointments.filter((a) => a.status !== "CANCELLED");
  const sources = ["ONLINE", "STAFF", "WALK_IN"].map((s) => ({ source: s, count: booked.filter((a) => a.source === s).length }));

  return {
    revenue,
    discounts,
    paymentCount: payments.length,
    avgTicket: payments.length ? Math.round(revenue / payments.length) : 0,
    groomed: groomed.length,
    due: due.length,
    noShows,
    cancelled,
    newCustomers,
    monthly,
    buckets,
    services,
    groomers,
    methods,
    sources,
  };
}
