import { describe, expect, it } from "vitest";
import { addDays, dayStart, freeGroomersAt, slotsForDay, weekday, ymdOf, type Busy, type ShopHours } from "@/lib/availability";

const hours: ShopHours = { openTime: "09:00", closeTime: "12:00", openDays: [1, 2, 3, 4, 5, 6], slotMinutes: 30 };
const groomers = [
  { id: "joy", name: "Joy" },
  { id: "mark", name: "Mark" },
];
// Lunes, 21 Dis 2026
const MON = "2026-12-21";
const at = (hhmm: string, ymd = MON) => new Date(`${ymd}T${hhmm}:00+08:00`);
const busy = (id: string, from: string, to: string, groomerId: string | null): Busy => ({ id, startAt: at(from), endAt: at(to), groomerId });
const base = { ymd: MON, duration: 60, hours, groomers, busy: [] as Busy[], notBefore: new Date(0) };

describe("petsa (Asia/Manila)", () => {
  it("dayStart ay hatinggabi sa Manila", () => {
    expect(dayStart(MON).toISOString()).toBe("2026-12-20T16:00:00.000Z");
  });
  it("ymdOf ay sumusunod sa oras ng Manila, hindi UTC", () => {
    expect(ymdOf(new Date("2026-12-20T16:30:00Z"))).toBe(MON);
    expect(ymdOf(new Date("2026-12-20T15:59:00Z"))).toBe("2026-12-20");
  });
  it("addDays at weekday", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(weekday(MON)).toBe(1);
    expect(weekday("2026-12-20")).toBe(0);
  });
});

describe("slotsForDay", () => {
  it("bawat 30 minuto, at kasya ang serbisyo bago magsara", () => {
    const slots = slotsForDay(base);
    expect(slots.map((s) => s.time)).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00"]);
    expect(slots[0].groomerIds).toEqual(["joy", "mark"]);
  });
  it("walang slot kapag sarado ang araw o walang groomer", () => {
    expect(slotsForDay({ ...base, ymd: "2026-12-20" })).toEqual([]);
    expect(slotsForDay({ ...base, groomers: [] })).toEqual([]);
  });
  it("tinatanggal ang slot kapag okupado ang lahat ng groomer", () => {
    const b = [busy("a", "09:00", "10:00", "joy"), busy("b", "09:00", "10:00", "mark")];
    const slots = slotsForDay({ ...base, busy: b });
    expect(slots.map((s) => s.time)).toEqual(["10:00", "10:30", "11:00"]);
  });
  it("ang libreng groomer lang ang inaalok", () => {
    const slots = slotsForDay({ ...base, busy: [busy("a", "09:00", "10:00", "joy")] });
    expect(slots[0]).toMatchObject({ time: "09:00", groomerIds: ["mark"] });
  });
  it("ang pending na walang groomer ay kumakain ng isang groomer", () => {
    const b = [busy("a", "09:00", "10:00", "joy"), busy("p", "09:00", "10:00", null)];
    expect(slotsForDay({ ...base, busy: b })[0].time).toBe("10:00");
  });
  it("hindi kasama ang mga oras bago ang notBefore", () => {
    const slots = slotsForDay({ ...base, notBefore: at("10:15") });
    expect(slots[0].time).toBe("10:30");
  });
  it("kapag may piniling groomer, siya lang", () => {
    const slots = slotsForDay({ ...base, groomerId: "joy", busy: [busy("a", "09:00", "10:00", "joy")] });
    expect(slots[0]).toMatchObject({ time: "10:00", groomerIds: ["joy"] });
  });
});

describe("freeGroomersAt", () => {
  it("hindi binibilang ang booking na hindi nagsasapaw", () => {
    const b = [busy("a", "08:00", "09:00", "joy"), busy("b", "10:00", "11:00", "mark")];
    expect(freeGroomersAt(at("09:00"), at("10:00"), groomers, b)).toEqual(["joy", "mark"]);
  });
});
