"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type KeyboardEvent } from "react";

export type DayState = "open" | "full" | "closed" | "past" | "out";

const WEEKDAYS = ["Lin", "Lun", "Mar", "Miy", "Huw", "Biy", "Sab"];
const MONTHS = ["Enero", "Pebrero", "Marso", "Abril", "Mayo", "Hunyo", "Hulyo", "Agosto", "Setyembre", "Oktubre", "Nobyembre", "Disyembre"];
const STATE_LABEL: Record<DayState, string> = {
  open: "may bakante",
  full: "puno na",
  closed: "sarado",
  past: "lumipas na",
  out: "hindi pa bukas ang booking",
};

export function monthLabel(month: string) {
  return `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

export function shiftMonth(month: string, delta: number) {
  const d = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export function longDateLabel(ymd: string) {
  const d = new Date(`${ymd}T12:00:00Z`);
  const days = ["Linggo", "Lunes", "Martes", "Miyerkules", "Huwebes", "Biyernes", "Sabado"];
  return `${days[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/**
 * Buwanang calendar. Mapipili lang ang araw na "open".
 * Arrow keys para lumipat ng araw (accessible).
 */
export function Calendar({
  month,
  states,
  selected,
  loading,
  canPrev,
  canNext,
  onMonthChange,
  onSelect,
}: {
  month: string;
  states: Record<string, DayState> | null;
  selected: string | null;
  loading?: boolean;
  canPrev: boolean;
  canNext: boolean;
  onMonthChange: (month: string) => void;
  onSelect: (ymd: string) => void;
}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const year = Number(month.slice(0, 4));
  const m = Number(month.slice(5, 7));
  const first = new Date(Date.UTC(year, m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const days = Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const buttons = gridRef.current?.querySelectorAll<HTMLButtonElement>("button[data-day]");
    buttons?.[Math.min(Math.max(index + step, 0), count - 1)]?.focus();
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="font-extrabold text-ink-900" aria-live="polite">
          {monthLabel(month)}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month, -1))}
            disabled={!canPrev}
            aria-label="Nakaraang buwan"
            className="grid size-10 place-items-center rounded-lg text-ink-700 hover:bg-surface-2 disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month, 1))}
            disabled={!canNext}
            aria-label="Susunod na buwan"
            className="grid size-10 place-items-center rounded-lg text-ink-700 hover:bg-surface-2 disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-ink-500" aria-hidden>
        {WEEKDAYS.map((d) => (
          <span key={d} className="py-1">
            {d}
          </span>
        ))}
      </div>
      <div ref={gridRef} className={`grid grid-cols-7 gap-1 transition-opacity duration-150 ${loading ? "opacity-50" : ""}`}>
        {Array.from({ length: first }, (_, i) => (
          <span key={`pad-${i}`} aria-hidden />
        ))}
        {days.map((ymd, i) => {
          const state = states?.[ymd] ?? "out";
          const isSel = ymd === selected;
          const open = state === "open";
          return (
            <button
              key={ymd}
              type="button"
              data-day
              disabled={!open || loading}
              onClick={() => onSelect(ymd)}
              onKeyDown={(e) => onKey(e, i)}
              aria-pressed={isSel}
              aria-label={`${longDateLabel(ymd)}, ${STATE_LABEL[state]}`}
              className={`relative grid aspect-square min-h-10 place-items-center rounded-xl text-sm font-bold transition-colors duration-150 ${
                isSel
                  ? "bg-primary-600 text-white"
                  : open
                    ? "bg-primary-50 text-ink-900 hover:bg-primary-100"
                    : state === "full"
                      ? "text-ink-400 line-through"
                      : "text-ink-400"
              } disabled:cursor-not-allowed`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-3 rounded bg-primary-50 ring-1 ring-primary-200" /> May bakante
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="line-through">12</span> Puno na
        </span>
      </p>
    </div>
  );
}
