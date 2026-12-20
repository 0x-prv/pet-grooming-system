import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { StatusBadge } from "@/components/ui";
import { formatShortDate, formatTime, peso } from "@/lib/format";

export type HistoryItem = {
  id: string;
  startAt: Date;
  status: string;
  totalPrice: number;
  petName?: string;
  groomerName: string | null;
  services: string[];
};

export function HistoryList({ items, showPet, empty }: { items: HistoryItem[]; showPet?: boolean; empty: string }) {
  if (items.length === 0) {
    return (
      <div className="flex items-center gap-3 px-5 py-8 text-sm text-ink-500">
        <CalendarClock aria-hidden className="size-5" />
        {empty}
      </div>
    );
  }
  return (
    <ul className="divide-y divide-line">
      {items.map((a) => (
        <li key={a.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-5 py-3.5 sm:grid-cols-[8.5rem_1fr_auto_auto] sm:items-center">
          <span className="tabular text-sm font-semibold text-ink-900">
            {formatShortDate(a.startAt)}
            <span className="block font-normal text-ink-500">{formatTime(a.startAt)}</span>
          </span>
          <span className="order-first col-span-2 min-w-0 sm:order-none sm:col-span-1">
            <Link href={`/appointments/${a.id}`} className="block truncate font-bold text-ink-900 hover:text-primary-700 hover:underline">
              {showPet && a.petName ? `${a.petName} · ` : ""}
              {a.services.join(", ")}
            </Link>
            <span className="block text-sm text-ink-500">{a.groomerName ?? "Wala pang groomer"}</span>
          </span>
          <span className="tabular text-right font-semibold text-ink-900 sm:text-left">{peso(a.totalPrice)}</span>
          <span className="col-span-2 sm:col-span-1 sm:justify-self-end">
            <StatusBadge status={a.status} />
          </span>
        </li>
      ))}
    </ul>
  );
}
