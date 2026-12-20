"use client";

import { CalendarX2 } from "lucide-react";

export type Slot = { time: string; startAt: string; groomerIds: string[] };

function label(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

export function SlotPicker({
  slots,
  selected,
  loading,
  onSelect,
  emptyText = "Wala nang bakanteng oras sa araw na ito. Pumili ng ibang araw.",
}: {
  slots: Slot[] | null;
  selected: string | null;
  loading?: boolean;
  onSelect: (slot: Slot) => void;
  emptyText?: string;
}) {
  if (loading || !slots) {
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" aria-busy="true" aria-label="Kinukuha ang mga oras">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className="h-11 animate-pulse rounded-xl bg-surface-2" />
        ))}
      </div>
    );
  }
  if (slots.length === 0) {
    return (
      <p className="flex items-start gap-2.5 rounded-xl bg-surface-2 px-4 py-3 text-sm text-ink-700">
        <CalendarX2 aria-hidden className="mt-0.5 size-4 shrink-0" />
        {emptyText}
      </p>
    );
  }

  const groups = [
    { title: "Umaga", items: slots.filter((s) => Number(s.time.slice(0, 2)) < 12) },
    { title: "Hapon", items: slots.filter((s) => Number(s.time.slice(0, 2)) >= 12 && Number(s.time.slice(0, 2)) < 17) },
    { title: "Gabi", items: slots.filter((s) => Number(s.time.slice(0, 2)) >= 17) },
  ].filter((g) => g.items.length);

  return (
    <div className="space-y-4" role="radiogroup" aria-label="Pumili ng oras">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-2 text-xs font-bold text-ink-500">{g.title}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {g.items.map((s) => {
              const isSel = s.startAt === selected;
              return (
                <button
                  key={s.startAt}
                  type="button"
                  role="radio"
                  aria-checked={isSel}
                  onClick={() => onSelect(s)}
                  className={`tabular min-h-11 rounded-xl border-2 text-sm font-bold transition-colors duration-150 ${
                    isSel ? "border-primary-600 bg-primary-600 text-white" : "border-line bg-surface text-ink-900 hover:border-primary-500"
                  }`}
                >
                  {label(s.time)}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
