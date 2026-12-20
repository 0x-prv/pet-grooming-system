import { ChevronLeft, ChevronRight, CircleCheck, Receipt, Wallet } from "lucide-react";
import Link from "next/link";
import { DateJump } from "@/components/DateJump";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { addDays, dayStart, isYmd, ymdOf } from "@/lib/availability";
import { PAYMENT_LABELS, PAYMENT_METHODS, receiptLabel, type PaymentMethod } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatLongDate, formatTime, peso } from "@/lib/format";
import { rolesFor } from "@/lib/nav";
import { StatusBadge } from "@/components/ui";

export const metadata = { title: "Payments" };

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  await requireUser(rolesFor("/payments"));
  const { date } = await searchParams;
  const today = ymdOf(new Date());
  const ymd = isYmd(date) ? date : today;
  const start = dayStart(ymd);
  const end = dayStart(addDays(ymd, 1));

  const [payments, unpaid] = await Promise.all([
    db.payment.findMany({
      where: { paidAt: { gte: start, lt: end } },
      orderBy: { paidAt: "desc" },
      include: {
        receivedBy: { select: { name: true } },
        appointment: { select: { pet: { select: { name: true, customer: { select: { name: true } } } } } },
      },
    }),
    // Nagsimula o natapos na pero wala pang bayad (sa araw na ito)
    db.appointment.findMany({
      where: {
        startAt: { gte: start, lt: end },
        status: { in: ["CHECKED_IN", "IN_PROGRESS", "DONE", "PICKED_UP"] },
        payment: null,
      },
      orderBy: { startAt: "asc" },
      include: { pet: { select: { name: true, customer: { select: { name: true } } } } },
    }),
  ]);

  const total = payments.reduce((s, p) => s + p.amount, 0);
  const discounts = payments.reduce((s, p) => s + p.discount, 0);
  const byMethod = PAYMENT_METHODS.map((m) => ({
    m,
    amount: payments.filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0),
    count: payments.filter((p) => p.method === m).length,
  }));
  const nav = (d: string) => (d === today ? "/payments" : `/payments?date=${d}`);

  return (
    <>
      <PageHeader title="Payments" description={formatLongDate(start)} />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Link href={nav(addDays(ymd, -1))} className="btn-secondary px-3" aria-label="Nakaraang araw">
          <ChevronLeft aria-hidden className="size-5" />
        </Link>
        {ymd !== today && (
          <Link href="/payments" className="btn-secondary">
            Ngayon
          </Link>
        )}
        <Link href={nav(addDays(ymd, 1))} className="btn-secondary px-3" aria-label="Susunod na araw">
          <ChevronRight aria-hidden className="size-5" />
        </Link>
        <DateJump value={ymd} basePath="/payments" />
      </div>

      {/* Buod: isang linya, hindi malalaking cards */}
      <dl className="panel mb-6 grid grid-cols-2 divide-line sm:grid-cols-3 lg:grid-cols-5 lg:divide-x [&>div]:px-5 [&>div]:py-4">
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-sm text-ink-500">Kabuuang kita</dt>
          <dd className="tabular text-2xl font-extrabold text-ink-900">{peso(total)}</dd>
          <dd className="text-xs text-ink-500">
            {payments.length} bayad{discounts > 0 ? ` · ${peso(discounts)} discount` : ""}
          </dd>
        </div>
        {byMethod.map((x) => (
          <div key={x.m}>
            <dt className="text-sm text-ink-500">{PAYMENT_LABELS[x.m]}</dt>
            <dd className="tabular text-lg font-extrabold text-ink-900">{peso(x.amount)}</dd>
            <dd className="text-xs text-ink-500">{x.count} bayad</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 xl:grid-cols-[1fr_20rem] xl:items-start">
        <section aria-labelledby="list-heading" className="panel overflow-hidden">
          <h2 id="list-heading" className="border-b border-line px-5 py-4 font-extrabold">
            Mga bayad
          </h2>
          {payments.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <Wallet aria-hidden className="size-6 text-ink-400" />
              <p className="mt-2 text-sm text-ink-500">Walang bayad sa araw na ito.</p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {payments.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/payments/${p.id}/receipt`}
                    className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-0.5 px-5 py-3.5 transition-colors duration-150 hover:bg-surface-2 sm:grid-cols-[7rem_1fr_auto]"
                  >
                    <span className="tabular hidden text-sm sm:block">
                      <span className="block font-semibold text-ink-900">{formatTime(p.paidAt)}</span>
                      <span className="text-ink-500">{receiptLabel(p.receiptNo)}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-bold text-ink-900">
                        {p.appointment.pet.name} <span className="font-normal text-ink-500">· {p.appointment.pet.customer.name}</span>
                      </span>
                      <span className="block truncate text-sm text-ink-500">
                        <span className="sm:hidden">{formatTime(p.paidAt)} · </span>
                        {PAYMENT_LABELS[p.method as PaymentMethod] ?? p.method}
                        {p.reference ? ` · Ref ${p.reference}` : ""}
                        {p.discount > 0 ? ` · −${peso(p.discount)}${p.discountNote ? ` ${p.discountNote}` : ""}` : ""}
                        {p.receivedBy ? ` · ${p.receivedBy.name.split(" ")[0]}` : ""}
                      </span>
                    </span>
                    <span className="tabular text-right font-extrabold text-ink-900">{peso(p.amount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="unpaid-heading"
          className={`panel overflow-hidden ${unpaid.length ? "border-warning-200" : ""}`}
        >
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 id="unpaid-heading" className="font-extrabold">
              Hindi pa bayad
            </h2>
            <span
              className={`tabular rounded-full px-2.5 py-0.5 text-sm font-bold ${
                unpaid.length ? "bg-warning-50 text-warning-700" : "bg-surface-2 text-ink-500"
              }`}
            >
              {unpaid.length}
            </span>
          </div>
          {unpaid.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <CircleCheck aria-hidden className="size-6 text-success-600" />
              <p className="mt-2 text-sm text-ink-500">Bayad na lahat ng nagsimula o natapos na.</p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {unpaid.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-ink-900">{a.pet.name}</span>
                    <span className="flex items-center gap-2 text-sm text-ink-500">
                      <span className="tabular">{peso(a.totalPrice)}</span>
                      <StatusBadge status={a.status} />
                    </span>
                  </span>
                  <Link href={`/appointments/${a.id}/pay`} className="btn-secondary min-h-11 shrink-0 px-3 text-sm">
                    <Receipt aria-hidden className="size-4" />
                    Bayaran
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
