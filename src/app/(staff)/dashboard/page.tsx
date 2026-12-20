import { CalendarPlus, Clock } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatClock, formatLongDate, manilaDayRange, peso } from "@/lib/format";
import { DayTimeline } from "./DayTimeline";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const { start, end } = manilaDayRange();
  const isGroomer = user.role === "GROOMER";

  const todayWhere = {
    startAt: { gte: start, lt: end },
    status: { notIn: ["CANCELLED"] },
    ...(isGroomer ? { groomerId: user.id } : {}),
  };

  const [shop, appointments, pendingOnline, revenue, unpaid] = await Promise.all([
    db.shopSettings.findUnique({ where: { id: 1 } }),
    db.appointment.findMany({
      where: todayWhere,
      orderBy: { startAt: "asc" },
      include: { pet: { include: { customer: true } }, groomer: true, services: { include: { service: true } } },
    }),
    isGroomer ? Promise.resolve(0) : db.appointment.count({ where: { status: "PENDING", source: "ONLINE" } }),
    isGroomer
      ? Promise.resolve(null)
      : db.payment.aggregate({ _sum: { amount: true }, where: { paidAt: { gte: start, lt: end } } }),
    isGroomer
      ? Promise.resolve(0)
      : db.appointment.count({
          where: { startAt: { gte: start, lt: end }, status: { in: ["CHECKED_IN", "IN_PROGRESS", "DONE", "PICKED_UP"] }, payment: null },
        }),
  ]);

  const open = shop?.openTime ?? "09:00";
  const close = shop?.closeTime ?? "18:00";

  const counts = {
    total: appointments.length,
    grooming: appointments.filter((a) => a.status === "IN_PROGRESS").length,
    ready: appointments.filter((a) => a.status === "DONE").length,
    waiting: appointments.filter((a) => ["CONFIRMED", "CHECKED_IN", "PENDING"].includes(a.status)).length,
  };

  return (
    <>
      <PageHeader
        title={`Hello, ${user.name.split(" ")[0]}`}
        description={formatLongDate(new Date())}
        actions={
          !isGroomer && (
            <Link href="/appointments/new" className="btn-primary">
              <CalendarPlus aria-hidden className="size-5" />
              Bagong booking
            </Link>
          )
        }
      />

      {/* Buod ng araw: isang linya, hindi malalaking number cards */}
      <dl className="panel mb-6 grid grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x [&>div]:px-5 [&>div]:py-4">
        <div>
          <dt className="text-sm text-ink-500">{isGroomer ? "Pets ko ngayon" : "Pets ngayong araw"}</dt>
          <dd className="tabular text-2xl font-extrabold text-ink-900">{counts.total}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-500">Naghihintay</dt>
          <dd className="tabular text-2xl font-extrabold text-ink-900">{counts.waiting}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-500">Ginugrooming</dt>
          <dd className="tabular text-2xl font-extrabold text-primary-700">{counts.grooming}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-500">Ready for pickup</dt>
          <dd className="tabular text-2xl font-extrabold text-ribbon-700">{counts.ready}</dd>
        </div>
      </dl>

      <div className="grid gap-6 xl:grid-cols-[1fr_18rem]">
        {/* Timeline ng araw */}
        <section aria-labelledby="timeline-heading" className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-5 py-4">
            <h2 id="timeline-heading" className="font-extrabold">Schedule ngayong araw</h2>
            <span className="flex items-center gap-1.5 text-sm whitespace-nowrap text-ink-500">
              <Clock aria-hidden className="size-4" />
              {formatClock(open)} – {formatClock(close)}
            </span>
          </div>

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
            openTime={open}
            closeTime={close}
            linkBase="/appointments"
            emptyText={
              isGroomer
                ? "Lalabas dito ang mga pet na naka-assign sa iyo."
                : "Lalabas dito ang mga booking mula sa counter at sa online booking page."
            }
          />
        </section>

        {!isGroomer && (
          <aside className="flex flex-col gap-4">
            <div className="panel p-5">
              <p className="text-sm text-ink-500">Kita ngayong araw</p>
              <p className="tabular mt-0.5 text-2xl font-extrabold text-ink-900">{peso(revenue?._sum.amount ?? 0)}</p>
              {unpaid > 0 && (
                <p className="mt-1 text-sm font-semibold text-warning-700">
                  {unpaid} pet ang hindi pa bayad
                </p>
              )}
              <Link href="/payments" className="mt-3 inline-block text-sm font-bold text-primary-700 hover:underline">
                Tingnan ang payments
              </Link>
            </div>
            <div className={`panel p-5 ${pendingOnline ? "border-warning-200 bg-warning-50" : ""}`}>
              <p className="text-sm text-ink-500">Online bookings na naghihintay ng approval</p>
              <p className="tabular mt-0.5 text-2xl font-extrabold text-ink-900">{pendingOnline}</p>
              {pendingOnline > 0 && (
                <Link href="/appointments#pending" className="mt-3 inline-block text-sm font-bold text-warning-700 hover:underline">
                  I-review ngayon
                </Link>
              )}
            </div>
          </aside>
        )}
      </div>
    </>
  );
}
