import { CalendarClock, Footprints } from "lucide-react";
import Link from "next/link";
import { AutoRefresh } from "@/components/board/AutoRefresh";
import { PageHeader, SavedNotice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getGroomers } from "@/lib/availability";
import { SIZE_SHORT, type PetSize } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatLongDate, manilaDayRange } from "@/lib/format";
import { rolesFor } from "@/lib/nav";
import { BACK, NEXT, canMove, type BoardStatus } from "@/lib/status-flow";
import { BoardCard, type CardData } from "./_components/BoardCard";
import { PickedUpList } from "./_components/PickedUpList";

export const metadata = { title: "Status Board" };

const COLUMNS: { status: BoardStatus; title: string; empty: string; tone: string }[] = [
  { status: "CONFIRMED", title: "Darating", empty: "Wala nang hinihintay na darating.", tone: "bg-primary-500" },
  { status: "CHECKED_IN", title: "Nandito na", empty: "Walang pet na naghihintay.", tone: "bg-sky-500" },
  { status: "IN_PROGRESS", title: "Ginugrooming", empty: "Walang ginugrooming ngayon.", tone: "bg-primary-700" },
  { status: "DONE", title: "Ready for pickup", empty: "Wala pang tapos.", tone: "bg-ribbon-500" },
];

export default async function QueuePage({ searchParams }: { searchParams: Promise<{ groomer?: string; saved?: string }> }) {
  const user = await requireUser(rolesFor("/queue"));
  const isGroomer = user.role === "GROOMER";
  const q = await searchParams;
  // Groomer: sariling pets ang default. Front desk: lahat.
  const filter = q.groomer ?? (isGroomer ? user.id : "all");

  const { start, end } = manilaDayRange();
  const [shop, groomers, rows, pendingToday] = await Promise.all([
    db.shopSettings.findUnique({ where: { id: 1 }, select: { name: true } }),
    getGroomers(),
    db.appointment.findMany({
      where: {
        startAt: { gte: start, lt: end },
        status: { in: ["CONFIRMED", "CHECKED_IN", "IN_PROGRESS", "DONE", "PICKED_UP"] },
        ...(filter !== "all" ? { groomerId: filter } : {}),
      },
      orderBy: { startAt: "asc" },
      include: {
        pet: { include: { customer: { select: { id: true, name: true, phone: true } } } },
        groomer: { select: { name: true } },
        services: { include: { service: { select: { name: true } } } },
        payment: { select: { id: true } },
      },
    }),
    isGroomer ? Promise.resolve(0) : db.appointment.count({ where: { startAt: { gte: start, lt: end }, status: "PENDING" } }),
  ]);

  const now = new Date();
  const cards: CardData[] = rows.map((a) => {
    const s = a.status as BoardStatus;
    const mine = !isGroomer || a.groomerId === user.id;
    let next = NEXT[s] && canMove(user, a, NEXT[s]!.to) ? { to: NEXT[s]!.to, label: NEXT[s]!.label } : null;
    // Hindi pa bayad: "Bayaran" muna bago "Na-pickup"
    const payHref = next?.to === "PICKED_UP" && !a.payment ? `/appointments/${a.id}/pay` : null;
    if (payHref) next = null;
    const back = BACK[s] && canMove(user, a, BACK[s]!.to) ? { to: BACK[s]!.to, label: BACK[s]!.label } : null;
    return {
      id: a.id,
      status: s,
      startAt: a.startAt,
      endAt: a.endAt,
      checkedInAt: a.checkedInAt,
      startedAt: a.startedAt,
      doneAt: a.doneAt,
      pickedUpAt: a.pickedUpAt,
      source: a.source,
      petName: a.pet.name,
      species: a.pet.species,
      petFacts: [a.pet.breed ?? (a.pet.species === "CAT" ? "Pusa" : "Aso"), SIZE_SHORT[a.pet.size as PetSize]].join(" · "),
      petNotes: a.pet.notes,
      ownerName: a.pet.customer.name,
      ownerPhone: isGroomer ? null : a.pet.customer.phone,
      groomerName: a.groomer?.name ?? null,
      services: a.services.map((x) => x.service.name),
      paid: !!a.payment,
      payHref,
      link: mine ? `/appointments/${a.id}` : null,
      next,
      back,
    };
  });

  const byStatus = (s: BoardStatus) => cards.filter((c) => c.status === s);
  const pickedUp = byStatus("PICKED_UP");
  const chips = [
    ...(isGroomer ? [{ id: user.id, label: "Mga pet ko" }] : []),
    { id: "all", label: "Lahat" },
    ...groomers.filter((g) => !isGroomer || g.id !== user.id).map((g) => ({ id: g.id, label: g.name.split(" ")[0] })),
  ];

  return (
    <>
      <PageHeader
        title="Status Board"
        description={formatLongDate(now)}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <AutoRefresh />
            {!isGroomer && (
              <Link href="/appointments/new?walkin=1" className="btn-primary">
                <Footprints aria-hidden className="size-5" />
                Walk-in
              </Link>
            )}
          </div>
        }
      />
      <SavedNotice message={q.saved === "walkin" ? "Naka-check in na ang walk-in." : null} />

      {pendingToday > 0 && (
        <Link
          href="/appointments#pending"
          className="mb-5 flex items-center gap-2.5 rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm font-semibold text-warning-700 hover:underline"
        >
          <CalendarClock aria-hidden className="size-5 shrink-0" />
          {pendingToday} online booking ngayong araw ang hindi pa na-approve. Hindi sila lalabas dito hangga&apos;t hindi na-approve.
        </Link>
      )}

      <nav aria-label="Salain ayon sa groomer" className="mb-5 flex flex-wrap gap-2">
        {chips.map((c) => {
          const active = filter === c.id;
          const href = c.id === (isGroomer ? user.id : "all") ? "/queue" : `/queue?groomer=${c.id}`;
          return (
            <Link
              key={c.id}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-bold transition-colors duration-150 ${
                active ? "border-ink-900 bg-ink-900 text-white" : "border-line bg-surface text-ink-700 hover:border-ink-400"
              }`}
            >
              {c.label}
            </Link>
          );
        })}
      </nav>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const items = byStatus(col.status);
          return (
            <section key={col.status} aria-labelledby={`col-${col.status}`} className="flex flex-col rounded-2xl bg-surface-2/70 p-3">
              <h2 id={`col-${col.status}`} className="mb-3 flex items-center gap-2 px-1 font-extrabold">
                <span aria-hidden className={`size-2.5 rounded-full ${col.tone}`} />
                {col.title}
                <span className="tabular ml-auto rounded-full bg-surface px-2 py-0.5 text-sm text-ink-500">{items.length}</span>
              </h2>
              {items.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-ink-500">{col.empty}</p>
              ) : (
                <ol className="space-y-3">
                  {items.map((c) => (
                    <li key={c.id}>
                      <BoardCard card={c} now={now} showGroomer={filter === "all"} shopName={shop?.name ?? "the shop"} />
                    </li>
                  ))}
                </ol>
              )}
            </section>
          );
        })}
      </div>

      <PickedUpList items={pickedUp} showGroomer={filter === "all"} />
    </>
  );
}
