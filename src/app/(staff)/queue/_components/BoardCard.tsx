import { AlertTriangle, Cat, Dog, MessageSquareText, Receipt, Wallet } from "lucide-react";
import Link from "next/link";
import { StatusActions } from "@/components/board/StatusActions";
import { formatDuration, formatTime } from "@/lib/format";
import type { BoardStatus } from "@/lib/status-flow";

export type CardData = {
  id: string;
  status: BoardStatus;
  startAt: Date;
  endAt: Date;
  checkedInAt: Date | null;
  startedAt: Date | null;
  doneAt: Date | null;
  pickedUpAt: Date | null;
  source: string;
  petName: string;
  species: string;
  petFacts: string;
  petNotes: string | null;
  ownerName: string;
  ownerPhone: string | null;
  groomerName: string | null;
  services: string[];
  paid: boolean;
  payHref: string | null;
  link: string | null;
  next: { to: string; label: string } | null;
  back: { to: string; label: string } | null;
};

const mins = (from: Date, to: Date) => Math.max(0, Math.round((to.getTime() - from.getTime()) / 60_000));

/** Babala ayon sa oras: late, lampas sa tantiyang tapos, matagal nang naghihintay ng pickup */
function timeTag(c: CardData, now: Date): { text: string; tone: string } | null {
  if (c.status === "CONFIRMED" && mins(c.startAt, now) >= 10) {
    return { text: `Late ${formatDuration(mins(c.startAt, now))}`, tone: "bg-warning-50 text-warning-700 ring-warning-200" };
  }
  if (c.status === "IN_PROGRESS" && now > c.endAt && mins(c.endAt, now) >= 5) {
    return { text: `Lampas ${formatDuration(mins(c.endAt, now))}`, tone: "bg-danger-50 text-danger-700 ring-danger-200" };
  }
  if (c.status === "DONE" && c.doneAt && mins(c.doneAt, now) >= 30) {
    return { text: `Naghihintay ${formatDuration(mins(c.doneAt, now))}`, tone: "bg-warning-50 text-warning-700 ring-warning-200" };
  }
  return null;
}

function progressText(c: CardData, now: Date) {
  switch (c.status) {
    case "CONFIRMED":
      return null;
    case "CHECKED_IN":
      return c.checkedInAt ? `Dumating ${formatTime(c.checkedInAt)} · ${formatDuration(mins(c.checkedInAt, now))} nang naghihintay` : null;
    case "IN_PROGRESS":
      return c.startedAt ? `Sinimulan ${formatTime(c.startedAt)} · tapos dapat ${formatTime(c.endAt)}` : null;
    case "DONE":
      return c.doneAt ? `Natapos ${formatTime(c.doneAt)}` : null;
    default:
      return null;
  }
}

export function BoardCard({ card: c, now, showGroomer, shopName }: { card: CardData; now: Date; showGroomer: boolean; shopName: string }) {
  const Icon = c.species === "CAT" ? Cat : Dog;
  const tag = timeTag(c, now);
  const progress = progressText(c, now);
  const active = c.status === "IN_PROGRESS";
  const smsBody = `Hi ${c.ownerName.split(" ")[0]}! Ready na si ${c.petName} for pickup. Salamat po! - ${shopName}`;

  return (
    <article
      aria-label={`${c.petName}, ${formatTime(c.startAt)}`}
      className={`rounded-xl border bg-surface p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] ${active ? "border-primary-300" : "border-line"}`}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="tabular text-sm font-bold text-ink-700">
          {formatTime(c.startAt)}–{formatTime(c.endAt)}
        </span>
        {c.source === "WALK_IN" && <span className="text-xs font-bold text-ink-500">Walk-in</span>}
        {tag && <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-bold ring-1 ring-inset ${tag.tone}`}>{tag.text}</span>}
      </div>

      <div className="mt-2 flex items-start gap-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-50 text-primary-600">
          <Icon aria-hidden className="size-5" />
        </span>
        <div className="min-w-0">
          {c.link ? (
            <Link href={c.link} className="block truncate text-lg leading-tight font-extrabold text-ink-900 hover:text-primary-700 hover:underline">
              {c.petName}
            </Link>
          ) : (
            <p className="truncate text-lg leading-tight font-extrabold text-ink-900">{c.petName}</p>
          )}
          <p className="truncate text-sm text-ink-500">
            {c.petFacts} · {c.ownerName}
          </p>
        </div>
      </div>

      <p className="mt-2 text-sm font-semibold text-ink-700">{c.services.join(", ")}</p>
      {showGroomer && <p className="mt-0.5 text-sm text-ink-500">{c.groomerName ?? "Wala pang groomer"}</p>}
      {progress && <p className="mt-1 text-sm text-ink-500">{progress}</p>}

      {c.petNotes && (
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-warning-50 px-2.5 py-2 text-sm font-semibold text-warning-700">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            <span className="sr-only">Paalala: </span>
            {c.petNotes}
          </span>
        </p>
      )}

      {c.status === "DONE" && c.ownerPhone && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className={`inline-flex items-center gap-1.5 font-bold ${c.paid ? "text-success-700" : "text-warning-700"}`}>
            <Wallet aria-hidden className="size-4" />
            {c.paid ? "Bayad na" : "Hindi pa bayad"}
          </span>
          <a
            href={`sms:${c.ownerPhone}?body=${encodeURIComponent(smsBody)}`}
            className="inline-flex min-h-11 items-center gap-1.5 font-bold text-primary-700 hover:underline"
          >
            <MessageSquareText aria-hidden className="size-4" />
            I-text na ready
          </a>
        </div>
      )}

      {(c.next || c.back || c.payHref) && (
        <div className="mt-3 flex items-start gap-2 border-t border-line pt-3">
          {c.payHref && (
            <Link href={c.payHref} aria-label={`Bayaran: ${c.petName}`} className="btn-primary flex-1 whitespace-nowrap">
              <Receipt aria-hidden className="size-4" />
              Bayaran
            </Link>
          )}
          {(c.next || c.back) && (
            <div className={c.payHref ? "shrink-0" : "flex-1"}>
              <StatusActions id={c.id} status={c.status} next={c.next} back={c.back} petName={c.petName} compact={!!(c.next || c.payHref)} />
            </div>
          )}
        </div>
      )}
    </article>
  );
}
