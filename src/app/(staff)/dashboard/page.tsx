import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { STATUS_LABELS, type AppointmentStatus } from "@/lib/constants";
import { db } from "@/lib/db";
import { peso } from "@/lib/format";

export const metadata = { title: "Dashboard" };

function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

export default async function DashboardPage() {
  const user = await requireUser();
  const { start, end } = todayRange();
  const isGroomer = user.role === "GROOMER";

  const todayWhere = {
    startAt: { gte: start, lt: end },
    status: { notIn: ["CANCELLED"] },
    ...(isGroomer ? { groomerId: user.id } : {}),
  };

  const [todayCount, inProgress, pendingOnline, revenue, customerCount, upcoming] = await Promise.all([
    db.appointment.count({ where: todayWhere }),
    db.appointment.count({ where: { ...todayWhere, status: "IN_PROGRESS" } }),
    db.appointment.count({ where: { status: "PENDING", source: "ONLINE" } }),
    db.payment.aggregate({ _sum: { amount: true }, where: { paidAt: { gte: start, lt: end } } }),
    db.customer.count(),
    db.appointment.findMany({
      where: todayWhere,
      orderBy: { startAt: "asc" },
      take: 10,
      include: { pet: { include: { customer: true } }, groomer: true },
    }),
  ]);

  const stats = isGroomer
    ? [
        { label: "Pets ko ngayong araw", value: todayCount },
        { label: "Ginugrooming ngayon", value: inProgress },
      ]
    : [
        { label: "Appointments ngayong araw", value: todayCount },
        { label: "Ginugrooming ngayon", value: inProgress },
        { label: "Online bookings na pending", value: pendingOnline },
        { label: "Kita ngayong araw", value: peso(revenue._sum.amount ?? 0) },
        { label: "Total customers", value: customerCount },
      ];

  return (
    <>
      <PageHeader
        title={`Hello, ${user.name.split(" ")[0]}!`}
        description={new Date().toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="card p-4">
            <p className="text-xs text-slate-500">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{s.value}</p>
          </div>
        ))}
      </div>

      <section className="card mt-6">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="font-semibold text-slate-900">Mga appointment ngayong araw</h2>
          <Link href="/appointments" className="text-sm font-medium text-brand-700 hover:underline">Tingnan lahat</Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">Wala pang appointment ngayong araw.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {upcoming.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-slate-900">
                    {a.pet.name} <span className="font-normal text-slate-500">· {a.pet.customer.name}</span>
                  </p>
                  <p className="text-slate-500">
                    {a.startAt.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })}
                    {a.groomer ? ` · ${a.groomer.name}` : " · Wala pang groomer"}
                  </p>
                </div>
                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                  {STATUS_LABELS[a.status as AppointmentStatus]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
