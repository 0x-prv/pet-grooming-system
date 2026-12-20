import { Ban, CalendarClock, CircleCheck, Clock, Globe, Pencil, Phone, Receipt, Store, UserX } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmAction } from "@/components/forms";
import { Breadcrumbs, PageHeader, SavedNotice, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { checkSlot, getGroomers, ymdOf } from "@/lib/availability";
import { PAYMENT_LABELS, receiptLabel, type PaymentMethod } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatDuration, formatLongDate, formatTime, peso } from "@/lib/format";
import { rolesFor } from "@/lib/nav";
import { formatPhone } from "@/lib/validation";
import { PetNotes, SpeciesIcon, petFacts } from "../../customers/_components/PetSummary";
import { approveAppointment, cancelAppointment, markNoShow } from "../actions";
import { ApproveForm } from "../_components/ApproveForm";
import { StatusActions } from "@/components/board/StatusActions";
import { BACK, NEXT, canMove, isBoardStatus } from "@/lib/status-flow";

const SAVED: Record<string, string> = {
  created: "Na-save ang booking.",
  updated: "Na-save ang pagbabago.",
  approved: "Na-approve ang booking. Confirmed na ito.",
  cancelled: "Na-cancel ang booking.",
  noshow: "Minarkahang no-show ang booking.",
  "payment-deleted": "Nabura ang bayad. Hindi pa bayad ulit ang booking na ito.",
};

const SOURCE: Record<string, { label: string; icon: typeof Globe }> = {
  ONLINE: { label: "Online booking", icon: Globe },
  STAFF: { label: "Ginawa sa counter", icon: Store },
  WALK_IN: { label: "Walk-in", icon: Store },
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await db.appointment.findUnique({ where: { id }, select: { pet: { select: { name: true } } } });
  return { title: a ? `Booking ni ${a.pet.name}` : "Booking" };
}

export default async function AppointmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const user = await requireUser(rolesFor("/appointments"));
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const isGroomer = user.role === "GROOMER";

  const a = await db.appointment.findUnique({
    where: { id },
    include: {
      pet: { include: { customer: true } },
      groomer: true,
      services: { include: { service: true }, orderBy: { service: { sortOrder: "asc" } } },
      payment: { select: { id: true, amount: true, method: true, receiptNo: true, paidAt: true } },
    },
  });
  if (!a || (isGroomer && a.groomerId !== user.id)) notFound();

  const now = new Date();
  const duration = Math.round((a.endAt.getTime() - a.startAt.getTime()) / 60_000);
  const editable = !isGroomer && !["CANCELLED", "PICKED_UP", "NO_SHOW"].includes(a.status);
  const cancellable = !isGroomer && ["PENDING", "CONFIRMED", "CHECKED_IN"].includes(a.status);
  const canNoShow = !isGroomer && ["PENDING", "CONFIRMED"].includes(a.status) && a.startAt <= now;
  const isPending = a.status === "PENDING" && !isGroomer;

  // Para sa approve: mga groomer na libre sa oras na ito
  let freeGroomers: { id: string; name: string }[] = [];
  if (isPending) {
    const groomers = await getGroomers();
    const checks = await Promise.all(
      groomers.map((g) => checkSlot({ startAt: a.startAt, duration, groomerId: g.id, excludeId: a.id })),
    );
    freeGroomers = groomers.filter((_, i) => checks[i].ok);
  }

  // Status Board: ngayong araw lang puwedeng i-update
  const isToday = ymdOf(a.startAt) === ymdOf(now);
  const bs = isBoardStatus(a.status) ? a.status : null;
  const nextCandidate = isToday && bs && NEXT[bs] && canMove(user, a, NEXT[bs]!.to) ? NEXT[bs]! : null;
  // Hindi pa bayad: nasa "Bayad" na section ang susunod na hakbang
  const nextMove = nextCandidate?.to === "PICKED_UP" && !a.payment ? null : nextCandidate;
  const backMove = isToday && bs && BACK[bs] && canMove(user, a, BACK[bs]!.to) ? BACK[bs]! : null;
  const steps = [
    { label: "Dumating", at: a.checkedInAt },
    { label: "Sinimulan", at: a.startedAt },
    { label: "Natapos", at: a.doneAt },
    { label: "Na-pickup", at: a.pickedUpAt },
  ].filter((x) => x.at);

  const payable = !isGroomer && !["PENDING", "CANCELLED", "NO_SHOW"].includes(a.status);

  const source = SOURCE[a.source] ?? SOURCE.STAFF;
  const SourceIcon = source.icon;
  const customer = a.pet.customer;

  return (
    <>
      <Breadcrumbs items={[{ href: "/appointments", label: "Appointments" }, { label: a.pet.name }]} />
      <PageHeader
        title={`${a.pet.name} · ${formatTime(a.startAt)}`}
        description={formatLongDate(a.startAt)}
        actions={
          editable && (
            <Link href={`/appointments/${id}/edit`} className="btn-secondary">
              <Pencil aria-hidden className="size-4" />
              I-edit / I-reschedule
            </Link>
          )
        }
      />
      <SavedNotice message={saved ? SAVED[saved] : null} />

      <div className="grid gap-6 xl:grid-cols-[1fr_20rem] xl:items-start">
        <div className="space-y-6">
          <section className="panel p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={a.status} />
              <span className="flex items-center gap-1.5 text-sm text-ink-500">
                <SourceIcon aria-hidden className="size-4" />
                {source.label}
              </span>
            </div>
            <dl className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-sm text-ink-500">Oras</dt>
                <dd className="tabular font-bold text-ink-900">
                  {formatTime(a.startAt)} – {formatTime(a.endAt)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink-500">Tagal</dt>
                <dd className="flex items-center gap-1.5 font-bold text-ink-900">
                  <Clock aria-hidden className="size-4 text-ink-400" />
                  {formatDuration(duration)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink-500">Groomer</dt>
                <dd className={`font-bold ${a.groomer ? "text-ink-900" : "text-warning-700"}`}>{a.groomer?.name ?? "Wala pa"}</dd>
              </div>
            </dl>
            {steps.length > 0 && (
              <ol aria-label="Oras ng bawat hakbang" className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-sm">
                {steps.map((st) => (
                  <li key={st.label}>
                    <span className="text-ink-500">{st.label} </span>
                    <span className="tabular font-bold text-ink-900">{formatTime(st.at!)}</span>
                  </li>
                ))}
              </ol>
            )}
            {(nextMove || backMove) && (
              <div className="mt-5 border-t border-line pt-4 sm:max-w-sm">
                <StatusActions
                  id={a.id}
                  status={a.status}
                  next={nextMove && { to: nextMove.to, label: nextMove.label }}
                  back={backMove && { to: backMove.to, label: backMove.label }}
                  petName={a.pet.name}
                />
              </div>
            )}
            {a.notes && (
              <div className="mt-5 rounded-xl bg-surface-2 px-4 py-3">
                <p className="text-sm text-ink-500">Notes sa booking</p>
                <p className="mt-0.5 text-ink-900">{a.notes}</p>
              </div>
            )}
          </section>

          <section aria-labelledby="services-heading" className="panel overflow-hidden">
            <h2 id="services-heading" className="border-b border-line px-5 py-4 font-extrabold">
              Services
            </h2>
            <ul className="divide-y divide-line">
              {a.services.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span>
                    <span className="block font-semibold text-ink-900">{s.service.name}</span>
                    <span className="block text-sm text-ink-500">{formatDuration(s.durationMin)}</span>
                  </span>
                  <span className="tabular font-semibold text-ink-900">{peso(s.price)}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-baseline justify-between border-t border-line bg-surface-2 px-5 py-3.5">
              <span className="font-bold text-ink-700">Kabuuan</span>
              <span className="tabular text-xl font-extrabold text-ink-900">{peso(a.totalPrice)}</span>
            </div>
          </section>

          {(cancellable || canNoShow) && (
            <section className="flex flex-wrap items-start gap-3">
              {canNoShow && (
                <ConfirmAction
                  action={markNoShow.bind(null, id)}
                  label="Hindi dumating (no-show)"
                  confirmText="Markahang hindi dumating ang customer?"
                  confirmLabel="Oo, no-show"
                  icon={<UserX aria-hidden className="size-4" />}
                  tone="neutral"
                />
              )}
              {cancellable && (
                <ConfirmAction
                  action={cancelAppointment.bind(null, id)}
                  label="I-cancel ang booking"
                  confirmText="Sigurado ka bang ika-cancel ang booking na ito? Mababakante ang oras."
                  confirmLabel="Oo, i-cancel"
                  icon={<Ban aria-hidden className="size-4" />}
                />
              )}
            </section>
          )}
        </div>

        <aside className="space-y-6">
          {isPending && (
            <section aria-labelledby="approve-heading" className="panel border-warning-200 p-5">
              <h2 id="approve-heading" className="flex items-center gap-2 font-extrabold">
                <CalendarClock aria-hidden className="size-5 text-warning-700" />
                Naghihintay ng approval
              </h2>
              <p className="mt-1 mb-4 text-sm text-ink-500">
                {a.startAt < now
                  ? "Lumipas na ang oras. I-reschedule muna bago i-approve."
                  : "Piliin kung sinong groomer ang hahawak, saka i-approve."}
              </p>
              <ApproveForm action={approveAppointment.bind(null, id)} groomers={freeGroomers} />
            </section>
          )}

          {!isGroomer && (a.payment || payable) && (
            <section aria-labelledby="pay-heading" className="panel p-5">
              <h2 id="pay-heading" className="font-extrabold">
                Bayad
              </h2>
              {a.payment ? (
                <>
                  <p className="mt-2 flex items-center gap-2 font-bold text-success-700">
                    <CircleCheck aria-hidden className="size-5" />
                    Bayad na · <span className="tabular">{peso(a.payment.amount)}</span>
                  </p>
                  <p className="mt-1 text-sm text-ink-500">
                    {PAYMENT_LABELS[a.payment.method as PaymentMethod] ?? a.payment.method} · {receiptLabel(a.payment.receiptNo)} ·{" "}
                    {formatTime(a.payment.paidAt)}
                  </p>
                  <Link href={`/payments/${a.payment.id}/receipt`} className="btn-secondary mt-3 w-full">
                    <Receipt aria-hidden className="size-4" />
                    Tingnan ang resibo
                  </Link>
                </>
              ) : (
                <>
                  <p className="mt-1 text-sm text-warning-700">Hindi pa bayad.</p>
                  <Link href={`/appointments/${a.id}/pay`} className="btn-primary mt-3 w-full">
                    <Receipt aria-hidden className="size-4" />
                    Bayaran · {peso(a.totalPrice)}
                  </Link>
                </>
              )}
            </section>
          )}

          <section className="panel p-5">
            <h2 className="font-extrabold">Pet</h2>
            <div className="mt-3 flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600">
                <SpeciesIcon species={a.pet.species} className="size-5" />
              </span>
              <div className="min-w-0">
                {isGroomer ? (
                  <p className="font-bold text-ink-900">{a.pet.name}</p>
                ) : (
                  <Link href={`/customers/${customer.id}/pets/${a.pet.id}`} className="font-bold text-primary-700 hover:underline">
                    {a.pet.name}
                  </Link>
                )}
                <p className="text-sm text-ink-500">{petFacts(a.pet).join(" · ")}</p>
              </div>
            </div>
            {a.pet.notes && (
              <div className="mt-3">
                <PetNotes notes={a.pet.notes} />
              </div>
            )}
          </section>

          <section className="panel p-5">
            <h2 className="font-extrabold">Customer</h2>
            {isGroomer ? (
              <p className="mt-2 font-bold text-ink-900">{customer.name}</p>
            ) : (
              <Link href={`/customers/${customer.id}`} className="mt-2 inline-block font-bold text-primary-700 hover:underline">
                {customer.name}
              </Link>
            )}
            <a
              href={`tel:${customer.phone}`}
              className="mt-2 flex min-h-11 items-center gap-2 text-ink-700 hover:text-ink-900"
            >
              <Phone aria-hidden className="size-4 text-ink-400" />
              <span className="tabular">{formatPhone(customer.phone)}</span>
            </a>
          </section>
        </aside>
      </div>
    </>
  );
}
