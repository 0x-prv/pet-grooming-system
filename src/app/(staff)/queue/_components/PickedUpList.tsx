import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { StatusActions } from "@/components/board/StatusActions";
import { formatTime } from "@/lib/format";
import type { CardData } from "./BoardCard";

/** Mga na-pickup na ngayong araw: nakatiklop para hindi sumikip ang board */
export function PickedUpList({ items, showGroomer }: { items: CardData[]; showGroomer: boolean }) {
  if (items.length === 0) return null;
  return (
    <details className="group panel mt-6 overflow-hidden">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-5 py-3 font-extrabold [&::-webkit-details-marker]:hidden">
        Na-pickup na ngayong araw
        <span className="tabular rounded-full bg-surface-2 px-2 py-0.5 text-sm text-ink-500">{items.length}</span>
        <ChevronDown aria-hidden className="ml-auto size-5 text-ink-500 transition-transform duration-150 group-open:rotate-180" />
      </summary>
      <ul className="divide-y divide-line border-t border-line">
        {items.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
            <span className="min-w-0 flex-1">
              {c.link ? (
                <Link href={c.link} className="font-bold text-ink-900 hover:text-primary-700 hover:underline">
                  {c.petName}
                </Link>
              ) : (
                <span className="font-bold text-ink-900">{c.petName}</span>
              )}
              <span className="text-ink-500"> · {c.ownerName}</span>
              <span className="block text-sm text-ink-500">
                {c.services.join(", ")}
                {showGroomer && c.groomerName ? ` · ${c.groomerName}` : ""}
              </span>
            </span>
            <span className="tabular text-sm text-ink-500">{c.pickedUpAt ? `Na-pickup ${formatTime(c.pickedUpAt)}` : ""}</span>
            {c.back && (
              <div className="w-full sm:w-auto">
                <StatusActions id={c.id} status={c.status} back={c.back} petName={c.petName} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}
