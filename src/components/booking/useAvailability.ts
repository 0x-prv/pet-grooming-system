"use client";

import { useEffect, useState } from "react";
import type { DayState } from "./Calendar";
import type { Slot } from "./SlotPicker";

type Opts = { duration: number; staff?: boolean; groomerId?: string; excludeId?: string };

/** Kunin ang estado ng mga araw sa isang buwan */
export function useMonthStates(month: string, { duration, staff }: Opts) {
  const [states, setStates] = useState<Record<string, DayState> | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!duration) return;
    const ctrl = new AbortController();
    setLoading(true);
    const q = new URLSearchParams({ month, duration: String(duration), ...(staff ? { scope: "staff" } : {}) });
    fetch(`/api/availability/month?${q}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => setStates(d.states ?? {}))
      .catch(() => {})
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [month, duration, staff]);
  return { states, loading };
}

/** Kunin ang mga bakanteng oras sa isang araw */
export function useDaySlots(ymd: string | null, { duration, staff, groomerId, excludeId }: Opts) {
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!ymd || !duration) {
      setSlots(null);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    const q = new URLSearchParams({
      date: ymd,
      duration: String(duration),
      ...(staff ? { scope: "staff" } : {}),
      ...(groomerId ? { groomer: groomerId } : {}),
      ...(excludeId ? { exclude: excludeId } : {}),
    });
    fetch(`/api/availability?${q}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => setSlots(d.slots ?? []))
      .catch(() => {})
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [ymd, duration, staff, groomerId, excludeId]);
  return { slots, loading };
}
