import { Inbox } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/ui";
import { formatClock, formatTime, manilaMinutes } from "@/lib/format";

const HOUR_PX = 76; // taas ng isang oras
const PAD = 12; // puwang sa itaas para hindi maputol ang unang label

export type TimelineAppointment = {
  id: string;
  startAt: Date;
  endAt: Date;
  status: string;
  groomerId: string | null;
  groomerName: string | null;
  petName: string;
  petBreed: string;
  ownerName: string;
  serviceNames: string[];
};

type Lane = { id: string; name: string; items: TimelineAppointment[] };

export function DayTimeline({
  appointments,
  openTime,
  closeTime,
  emptyText,
  emptyTitle = "Wala pang appointment ngayong araw",
  groomers,
  linkBase,
  showNowLine = true,
}: {
  appointments: TimelineAppointment[];
  openTime: string;
  closeTime: string;
  emptyText: string;
  emptyTitle?: string;
  /** Kapag binigay, may column ang bawat groomer kahit walang appointment */
  groomers?: { id: string; name: string }[];
  /** Hal. "/appointments": gagawing link ang bawat block */
  linkBase?: string;
  showNowLine?: boolean;
}) {
  if (appointments.length === 0) {
    return (
      <div className="flex flex-col items-center px-6 py-14 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-surface-2 text-ink-500">
          <Inbox aria-hidden className="size-6" />
        </span>
        <p className="mt-4 font-bold text-ink-900">{emptyTitle}</p>
        <p className="mt-1 max-w-sm text-sm text-ink-500">{emptyText}</p>
      </div>
    );
  }

  const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
  // Palawakin ang oras kung may appointment bago magbukas o pagkatapos magsara
  const firstStart = Math.min(...appointments.map((a) => manilaMinutes(a.startAt)));
  const lastEnd = Math.max(...appointments.map((a) => manilaMinutes(a.endAt)));
  const openMin = Math.floor(Math.min(toMin(openTime), firstStart) / 60) * 60;
  const closeMin = Math.ceil(Math.max(toMin(closeTime), lastEnd) / 60) * 60;
  const hours = Array.from({ length: (closeMin - openMin) / 60 + 1 }, (_, i) => openMin + i * 60);
  const height = ((closeMin - openMin) / 60) * HOUR_PX + PAD * 2;
  const y = (min: number) => ((min - openMin) / 60) * HOUR_PX + PAD;

  // Isang column bawat groomer, para hindi magsapawan ang sabay na appointments
  const lanesMap = new Map<string, Lane>();
  for (const g of groomers ?? []) lanesMap.set(g.id, { id: g.id, name: g.name, items: [] });
  for (const a of appointments) {
    const key = a.groomerId ?? "none";
    if (!lanesMap.has(key)) lanesMap.set(key, { id: key, name: a.groomerName ?? "Wala pang groomer", items: [] });
    lanesMap.get(key)!.items.push(a);
  }
  const lanes = [...lanesMap.values()].sort((a, b) =>
    a.id === "none" ? 1 : b.id === "none" ? -1 : a.name.localeCompare(b.name),
  );
  const multi = lanes.length > 1;

  const nowMin = manilaMinutes(new Date());
  const showNow = showNowLine && nowMin >= openMin && nowMin <= closeMin;

  return (
    <div>
      {multi && (
        <div className="grid border-b border-line pl-[4.5rem]" style={{ gridTemplateColumns: `repeat(${lanes.length}, minmax(0, 1fr))` }}>
          {lanes.map((l) => (
            <p key={l.id} className="truncate border-l border-line px-3 py-2.5 text-sm font-bold text-ink-900">
              {l.name}
              <span className="font-semibold text-ink-500"> · {l.items.length}</span>
            </p>
          ))}
        </div>
      )}

      <div className="relative" style={{ height }}>
        {/* Oras sa kaliwa at mga linya */}
        {hours.map((m) => (
          <div key={m} aria-hidden className="absolute right-0 left-0" style={{ top: y(m) }}>
            <span className="tabular absolute -top-2.5 left-0 w-[4rem] text-right text-xs font-semibold text-ink-500">
              {formatClock(`${String(m / 60).padStart(2, "0")}:00`)}
            </span>
            <span className="absolute right-0 left-[4.5rem] border-t border-dashed border-line" />
          </div>
        ))}

        {/* Mga column */}
        <div
          className="absolute top-0 right-0 bottom-0 left-[4.5rem] grid"
          style={{ gridTemplateColumns: `repeat(${lanes.length}, minmax(0, 1fr))` }}
        >
          {lanes.map((lane) => (
            <ol key={lane.id} aria-label={multi ? lane.name : "Appointments"} className="relative border-l border-line">
              {lane.items.map((a) => (
                <Block key={a.id} a={a} top={y(manilaMinutes(a.startAt))} minutes={manilaMinutes(a.endAt) - manilaMinutes(a.startAt)} compact={multi} href={linkBase ? `${linkBase}/${a.id}` : undefined} />
              ))}
            </ol>
          ))}
        </div>

        {showNow && (
          <div aria-hidden className="pointer-events-none absolute right-0 left-[4.25rem] z-10 flex items-center" style={{ top: y(nowMin) }}>
            <span className="size-2.5 rounded-full bg-ribbon-500" />
            <span className="h-0.5 flex-1 bg-ribbon-500" />
          </div>
        )}
      </div>
    </div>
  );
}

function Block({ a, top, minutes, compact, href }: { a: TimelineAppointment; top: number; minutes: number; compact: boolean; href?: string }) {
  const h = Math.max((minutes / 60) * HOUR_PX - 4, 44);
  const active = a.status === "IN_PROGRESS";
  const ready = a.status === "DONE";
  const finished = a.status === "PICKED_UP" || a.status === "NO_SHOW";

  const tone = active
    ? "border-primary-600 bg-primary-600 text-white"
    : ready
      ? "border-ribbon-200 bg-ribbon-50"
      : finished
        ? "border-line bg-surface-2"
        : a.status === "PENDING"
          ? "border-warning-200 bg-warning-50"
          : "border-primary-200 bg-primary-50";

  return (
    <li className="absolute right-1.5 left-1.5 sm:right-2 sm:left-2" style={{ top: top + 2, height: h }}>
      <Inner
        href={href}
        className={`block h-full overflow-hidden rounded-xl border px-3 py-2 text-sm ${tone} ${
          href ? "transition-shadow duration-150 hover:shadow-md focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary-500" : ""
        }`}
      >
      <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
        <p className={`min-w-0 truncate font-bold ${active ? "text-white" : finished ? "text-ink-500" : "text-ink-900"}`}>
          {a.petName}
          {!compact && (
            <span className={`font-normal ${active ? "text-white/80" : "text-ink-500"}`}> · {a.petBreed} · {a.ownerName}</span>
          )}
        </p>
        {active ? <span className="text-xs font-bold whitespace-nowrap">Ginugrooming</span> : <StatusBadge status={a.status} />}
      </div>
      <p className={`truncate ${active ? "text-white/85" : "text-ink-500"}`}>
        <span className="tabular">
          {formatTime(a.startAt)}–{formatTime(a.endAt)}
        </span>
        {" · "}
        {a.serviceNames.join(", ")}
      </p>
      {compact && <p className={`truncate ${active ? "text-white/85" : "text-ink-500"}`}>{a.ownerName}</p>}
      </Inner>
    </li>
  );
}

function Inner({ href, className, children }: { href?: string; className: string; children: React.ReactNode }) {
  return href ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}
