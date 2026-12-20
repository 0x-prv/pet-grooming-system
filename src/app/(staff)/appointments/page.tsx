import { CalendarPlus, ChevronLeft, ChevronRight, Globe, Inbox } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { addDays, dayStart, getGroomers, getShopHours, isYmd, ymdOf } from "@/lib/availability";
import { db } from "@/lib/db";
import { formatClock, formatLongDate, formatShortDate, formatTime, peso } from "@/lib/format";
import { rolesFor } from "@/lib/nav";
import { DayTimeline } from "../dashboard/DayTimeline";
import { DateJump } from "./_components/DateJump";

export const metadata = { title: "Appointments" };

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const user = await requireUser(rolesFor("/appointments"));
  const isGroomer = user.role === "GROOMER";
  const { date } = await searchParams;

  const today = ymdOf(new Date());
  const ymd = isYmd(date) ? date : today;
  const start = dayStart(ymd);
  const end = dayStart(addDays(ymd, 1));

  const [hours, groomers, appointments, pending] = await Promise.all([
    getShopHours(),
    getGroomers(),
    db.appointment.findMany({
      where: {
        startAt: { gte: start, lt: end },
        status: { not: "CANCELLED" },
        ...(isGroomer ? { groomerId: user.id } : {}),
      },
      orderBy: { startAt: "asc" },
      include: { pet: { include: { customer: true } }, groomer: true, services: { include: { service: true } } },
    }),
    isGroomer
      ? Promise.resolve([])
      : db.appointment.findMany({
          where: { status: "PENDING" },
          orderBy: { startAt: "asc" },
          take: 20,
          include: { pet: { include: { customer: true } }, services: { include: { service: true } } },
        }),
  ]);

  const cancelledCount = isGroomer
    ? 0
    : await db.appointment.count({ where: { startAt: { gte: start, lt: end }, status: "CANCELLED" } });

  const nav = (d: string) => (d === today ? "/appointments" : `/appointments?date=${d}`);

  return (
    <>
      <PageHeader
        title="Appointments"
        description={isGroomer ? "Ang mga pet na naka-assign sa iyo" : "Schedule ng bawat groomer"}
        actions={
          !isGroomer && (
            <Link href={`/appointments/new${ymd !== today ? `?date=${ymd}` : ""}`} className="btn-primary">
              <CalendarPlus aria-hidden className="size-5" />
              Bagong booking
            </Link>
          )
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_20rem] xl:items-start">
        <section aria-labelledby="day-heading" className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <div>
              <h2 id="day-heading" className="font-extrabold">
                {formatLongDate(start)}
              </h2>
              <p className="text-sm text-ink-500">
                {appointments.length} booking · {formatClock(hours.openTime)} – {formatClock(hours.closeTime)}
                {cancelledCount > 0 && ` · ${cancelledCount} cancelled (nakatago)`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href={nav(addDays(ymd, -1))} className="btn-secondary px-3" aria-label="Nakaraang araw">
                <ChevronLeft aria-hidden className="size-5" />
              </Link>
              {ymd !== today && (
                <Link href="/appointments" className="btn-secondary">
                  Ngayon
                </Link>
              )}
              <Link href={nav(addDays(ymd, 1))} className="btn-secondary px-3" aria-label="Susunod na araw">
                <ChevronRight aria-hidden className="size-5" />
              </Link>
              <DateJump value={ymd} />
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className={!isGroomer && groomers.length > 2 ? "min-w-[40rem]" : ""}>
              <DayTimeline
                appointments={appointments.map((a) => ({
                  id: a.id,
                  startAt: a.startAt,
                  endAt: a.endAt,
                  status: a.status,
                  groomerId: a.groomerId,
                  groomerName: a.groomer?.name ?? null,
                  petName: a.pet.name,
                  petBreed: a.pet.breed ?? (a.pet.species === "CAT" ? "Pusa" : "Aso"),
                  ownerName: a.pet.customer.name,
                  serviceNames: a.services.map((s) => s.service.name),
                }))}
                groomers={isGroomer ? undefined : groomers}
                openTime={hours.openTime}
                closeTime={hours.closeTime}
                linkBase="/appointments"
                showNowLine={ymd === today}
                emptyTitle="Walang booking sa araw na ito"
                emptyText={isGroomer ? "Lalabas dito ang mga pet na naka-assign sa iyo." : "Pindutin ang Bagong booking para magdagdag."}
              />
            </div>
          </div>
        </section>

        {!isGroomer && (
          <section id="pending" aria-labelledby="pending-heading" className="panel scroll-mt-6 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <h2 id="pending-heading" className="font-extrabold">
                Kailangang i-approve
              </h2>
              <span
                className={`tabular rounded-full px-2.5 py-0.5 text-sm font-bold ${
                  pending.length ? "bg-warning-50 text-warning-700" : "bg-surface-2 text-ink-500"
                }`}
              >
                {pending.length}
              </span>
            </div>
            {pending.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <Inbox aria-hidden className="size-6 text-ink-400" />
                <p className="mt-2 text-sm text-ink-500">Walang naghihintay. Lalabas dito ang bagong online bookings.</p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {pending.map((a) => {
                  const past = a.startAt < new Date();
                  return (
                    <li key={a.id}>
                      <Link
                        href={`/appointments/${a.id}`}
                        className="block px-5 py-3.5 transition-colors duration-150 hover:bg-surface-2 focus-visible:bg-surface-2"
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-bold text-ink-900">
                            {a.pet.name} <span className="font-normal text-ink-500">· {a.pet.customer.name}</span>
                          </span>
                          <span className="tabular text-sm font-bold text-ink-900">{peso(a.totalPrice)}</span>
                        </span>
                        <span className={`mt-0.5 block text-sm ${past ? "font-semibold text-danger-700" : "text-ink-500"}`}>
                          {formatShortDate(a.startAt)}, {formatTime(a.startAt)}
                          {past && " · lumipas na"}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-ink-500">
                          {a.source === "ONLINE" && <Globe aria-hidden className="size-3.5 shrink-0" />}
                          {a.services.map((s) => s.service.name).join(", ")}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  );
}
