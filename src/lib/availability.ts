import "server-only";
import { db } from "./db";

/**
 * Availability engine: kung anong oras may libreng groomer.
 * Lahat ng petsa ay "YYYY-MM-DD" sa Asia/Manila; lahat ng Date ay UTC instants.
 */

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Online booking: ilang minuto bago ang slot puwedeng mag-book, at ilang araw pasulong */
export const ONLINE_LEAD_MINUTES = 60;
export const ONLINE_WINDOW_DAYS = 30;

/** Mga status na hindi na umookupa ng oras */
const FREE_STATUSES = ["CANCELLED", "NO_SHOW"];

export type ShopHours = { openTime: string; closeTime: string; openDays: number[]; slotMinutes: number };
export type Groomer = { id: string; name: string };
export type Busy = { id: string; startAt: Date; endAt: Date; groomerId: string | null };

export type Slot = {
  time: string; // "HH:mm"
  startAt: string; // ISO
  groomerIds: string[]; // mga libreng groomer sa slot na ito
};

export type DayState = "open" | "full" | "closed" | "past" | "out";

// ---------- Petsa ----------

export function isYmd(s: string | null | undefined): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

/** Simula ng araw (Manila) bilang UTC Date */
export function dayStart(ymd: string) {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) - MANILA_OFFSET_MS);
}

/** Date -> "YYYY-MM-DD" sa Manila */
export function ymdOf(date: Date) {
  return new Date(date.getTime() + MANILA_OFFSET_MS).toISOString().slice(0, 10);
}

export function addDays(ymd: string, days: number) {
  return ymdOf(new Date(dayStart(ymd).getTime() + days * DAY_MS));
}

/** 0 = Linggo ... 6 = Sabado */
export function weekday(ymd: string) {
  return new Date(`${ymd}T12:00:00Z`).getUTCDay();
}

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const toHhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

// ---------- Data ----------

export async function getShopHours(): Promise<ShopHours> {
  const s = await db.shopSettings.findUnique({ where: { id: 1 } });
  return {
    openTime: s?.openTime ?? "09:00",
    closeTime: s?.closeTime ?? "18:00",
    openDays: (s?.openDays ?? "1,2,3,4,5,6").split(",").map(Number),
    slotMinutes: s?.slotMinutes ?? 30,
  };
}

export async function getGroomers(): Promise<Groomer[]> {
  return db.user.findMany({
    where: { role: "GROOMER", active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

async function loadBusy(from: Date, to: Date, excludeId?: string): Promise<Busy[]> {
  return db.appointment.findMany({
    where: {
      startAt: { lt: to },
      endAt: { gt: from },
      status: { notIn: FREE_STATUSES },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true, startAt: true, endAt: true, groomerId: true },
  });
}

// ---------- Kuwenta ----------

/**
 * Libreng groomers para sa [start, end).
 * Ang booking na wala pang groomer (online, pending) ay kumakain din ng isang groomer,
 * kaya kailangang may sobra pang libre para sa kanila.
 */
export function freeGroomersAt(start: Date, end: Date, groomers: Groomer[], busy: Busy[]) {
  const overlapping = busy.filter((b) => b.startAt < end && b.endAt > start);
  const free = groomers.filter((g) => !overlapping.some((b) => b.groomerId === g.id));
  const unassigned = overlapping.filter((b) => !b.groomerId).length;
  return free.length - unassigned >= 1 ? free.map((g) => g.id) : [];
}

export function slotsForDay(opts: {
  ymd: string;
  duration: number;
  hours: ShopHours;
  groomers: Groomer[];
  busy: Busy[];
  notBefore: Date;
  groomerId?: string;
}): Slot[] {
  const { ymd, duration, hours, groomers, busy, notBefore, groomerId } = opts;
  if (!hours.openDays.includes(weekday(ymd)) || duration <= 0 || groomers.length === 0) return [];
  const start = dayStart(ymd).getTime();
  const open = toMin(hours.openTime);
  const close = toMin(hours.closeTime);
  const slots: Slot[] = [];

  for (let m = open; m + duration <= close; m += hours.slotMinutes) {
    const s = new Date(start + m * 60_000);
    if (s < notBefore) continue;
    const e = new Date(s.getTime() + duration * 60_000);
    let free = freeGroomersAt(s, e, groomers, busy);
    if (groomerId) free = free.includes(groomerId) ? [groomerId] : [];
    if (free.length) slots.push({ time: toHhmm(m), startAt: s.toISOString(), groomerIds: free });
  }
  return slots;
}

export type SlotQuery = {
  ymd: string;
  duration: number;
  groomerId?: string;
  excludeId?: string;
  /** Online booking: may lead time at limitasyon ng araw */
  online?: boolean;
  /** Huwag tanggihan ang oras na lumipas na (hal. ine-edit ang nasimulang booking nang hindi binabago ang oras) */
  allowPast?: boolean;
};

/** Staff: puwede pang i-book ang slot na kasisimula lang (para sa walk-in) */
const STAFF_GRACE_MINUTES = 30;

function bounds(online: boolean) {
  const now = new Date();
  const today = ymdOf(now);
  return {
    today,
    notBefore: online
      ? new Date(now.getTime() + ONLINE_LEAD_MINUTES * 60_000)
      : new Date(now.getTime() - STAFF_GRACE_MINUTES * 60_000),
    lastDay: online ? addDays(today, ONLINE_WINDOW_DAYS) : addDays(today, 366),
  };
}

export async function getDaySlots(q: SlotQuery): Promise<Slot[]> {
  const { today, notBefore, lastDay } = bounds(!!q.online);
  if (q.ymd < today || q.ymd > lastDay) return [];
  const [hours, groomers] = await Promise.all([getShopHours(), getGroomers()]);
  const from = dayStart(q.ymd);
  const busy = await loadBusy(from, new Date(from.getTime() + DAY_MS), q.excludeId);
  return slotsForDay({ ...q, hours, groomers, busy, notBefore: q.allowPast ? new Date(0) : notBefore });
}

/** Estado ng bawat araw sa isang buwan ("YYYY-MM"), para sa calendar */
export async function getMonthStates(q: { month: string; duration: number; online?: boolean }) {
  const { today, notBefore, lastDay } = bounds(!!q.online);
  const first = `${q.month}-01`;
  const daysInMonth = new Date(Date.UTC(Number(q.month.slice(0, 4)), Number(q.month.slice(5, 7)), 0)).getUTCDate();
  const [hours, groomers] = await Promise.all([getShopHours(), getGroomers()]);
  const from = dayStart(first);
  const busy = await loadBusy(from, new Date(from.getTime() + daysInMonth * DAY_MS));

  const states: Record<string, DayState> = {};
  for (let d = 0; d < daysInMonth; d++) {
    const ymd = addDays(first, d);
    if (ymd < today) states[ymd] = "past";
    else if (ymd > lastDay) states[ymd] = "out";
    else if (!hours.openDays.includes(weekday(ymd))) states[ymd] = "closed";
    else {
      const slots = slotsForDay({ ymd, duration: q.duration, hours, groomers, busy, notBefore });
      states[ymd] = slots.length ? "open" : "full";
    }
  }
  return states;
}

/** Final na check bago mag-save (laban sa sabay na booking) */
export async function checkSlot(q: {
  startAt: Date;
  duration: number;
  groomerId?: string | null;
  excludeId?: string;
  online?: boolean;
  allowPast?: boolean;
}): Promise<{ ok: true; groomerIds: string[] } | { ok: false; reason: string }> {
  const ymd = ymdOf(q.startAt);
  const slots = await getDaySlots({
    ymd,
    duration: q.duration,
    groomerId: q.groomerId ?? undefined,
    excludeId: q.excludeId,
    online: q.online,
    allowPast: q.allowPast,
  });
  const slot = slots.find((s) => s.startAt === q.startAt.toISOString());
  if (!slot) {
    return {
      ok: false,
      reason: q.groomerId
        ? "May ibang booking na ang groomer sa oras na ito, o lampas na sa oras ng shop."
        : "Hindi na available ang oras na ito. Pumili ng ibang oras.",
    };
  }
  return { ok: true, groomerIds: slot.groomerIds };
}
