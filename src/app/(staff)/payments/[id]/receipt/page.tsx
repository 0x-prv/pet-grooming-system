import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmAction } from "@/components/forms";
import { SavedNotice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { PAYMENT_LABELS, receiptLabel, type PaymentMethod } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatShortDate, formatTime, peso } from "@/lib/format";
import { formatPhone } from "@/lib/validation";
import { deletePayment } from "../../actions";
import { PrintButton } from "../../_components/PrintButton";

export const metadata = { title: "Resibo" };

export default async function ReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const user = await requireUser(["ADMIN", "RECEPTIONIST"]);
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);

  const [p, shop] = await Promise.all([
    db.payment.findUnique({
      where: { id },
      include: {
        receivedBy: { select: { name: true } },
        appointment: {
          include: {
            pet: { include: { customer: true } },
            groomer: { select: { name: true } },
            services: { include: { service: { select: { name: true, sortOrder: true } } } },
          },
        },
      },
    }),
    db.shopSettings.findUnique({ where: { id: 1 } }),
  ]);
  if (!p) notFound();

  const a = p.appointment;
  const items = [...a.services].sort((x, y) => x.service.sortOrder - y.service.sortOrder);
  const change = p.tendered != null ? p.tendered - p.amount : null;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/appointments/${a.id}`} className="btn-ghost -ml-3">
          <ArrowLeft aria-hidden className="size-4" />
          Bumalik sa booking
        </Link>
        <PrintButton />
      </div>
      <div className="print:hidden">
        <SavedNotice message={saved ? `Na-save ang bayad. ${receiptLabel(p.receiptNo)}` : null} />
      </div>

      {/* Ang mismong resibo: makitid para kasya sa 80mm thermal printer */}
      <article
        aria-label={`Resibo ${receiptLabel(p.receiptNo)}`}
        className="tabular mx-auto max-w-sm rounded-2xl border border-line bg-white p-6 text-sm text-ink-900 print:mx-0 print:max-w-[76mm] print:rounded-none print:border-0 print:p-0 print:text-[11px]"
      >
        <header className="text-center">
          <h1 className="font-display text-xl font-semibold">{shop?.name ?? "Pet Grooming"}</h1>
          {shop?.address && <p className="mt-1 text-ink-500 print:text-ink-900">{shop.address}</p>}
          {shop?.phone && <p className="text-ink-500 print:text-ink-900">{formatPhone(shop.phone)}</p>}
          <p className="mt-3 text-xs font-bold tracking-wide uppercase">Acknowledgment receipt</p>
        </header>

        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 border-t border-dashed border-ink-400 pt-3">
          <dt className="text-ink-500 print:text-ink-900">Resibo</dt>
          <dd className="text-right font-bold">{receiptLabel(p.receiptNo)}</dd>
          <dt className="text-ink-500 print:text-ink-900">Petsa</dt>
          <dd className="text-right">
            {formatShortDate(p.paidAt)}, {formatTime(p.paidAt)}
          </dd>
          <dt className="text-ink-500 print:text-ink-900">Customer</dt>
          <dd className="text-right">{a.pet.customer.name}</dd>
          <dt className="text-ink-500 print:text-ink-900">Pet</dt>
          <dd className="text-right">{a.pet.name}</dd>
          {a.groomer && (
            <>
              <dt className="text-ink-500 print:text-ink-900">Groomer</dt>
              <dd className="text-right">{a.groomer.name}</dd>
            </>
          )}
        </dl>

        <ul className="mt-3 space-y-1 border-t border-dashed border-ink-400 pt-3">
          {items.map((s) => (
            <li key={s.id} className="flex justify-between gap-3">
              <span>{s.service.name}</span>
              <span>{peso(s.price)}</span>
            </li>
          ))}
        </ul>

        <dl className="mt-3 space-y-1 border-t border-dashed border-ink-400 pt-3">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{peso(p.subtotal)}</dd>
          </div>
          {p.discount > 0 && (
            <div className="flex justify-between">
              <dt>Discount{p.discountNote ? ` (${p.discountNote})` : ""}</dt>
              <dd>−{peso(p.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between pt-1 text-base font-extrabold">
            <dt>TOTAL</dt>
            <dd>{peso(p.amount)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{PAYMENT_LABELS[p.method as PaymentMethod] ?? p.method}</dt>
            <dd>{peso(p.tendered ?? p.amount)}</dd>
          </div>
          {change != null && change > 0 && (
            <div className="flex justify-between">
              <dt>Sukli</dt>
              <dd>{peso(change)}</dd>
            </div>
          )}
          {p.reference && (
            <div className="flex justify-between">
              <dt>Ref. no.</dt>
              <dd>{p.reference}</dd>
            </div>
          )}
        </dl>

        <footer className="mt-4 border-t border-dashed border-ink-400 pt-3 text-center">
          {p.receivedBy && <p>Tinanggap ni {p.receivedBy.name}</p>}
          <p className="mt-2 font-bold">Salamat po! Balik kayo ni {a.pet.name}.</p>
          <p className="mt-2 text-xs text-ink-500 print:text-ink-900">Hindi ito opisyal na resibo (BIR OR).</p>
        </footer>
      </article>

      {user.role === "ADMIN" && (
        <div className="mx-auto mt-8 max-w-sm print:hidden">
          <ConfirmAction
            action={deletePayment.bind(null, p.id)}
            label="Burahin ang bayad"
            confirmText="Buburahin ang bayad na ito at magiging 'Hindi pa bayad' ulit ang booking. Hindi na ito maibabalik."
            confirmLabel="Oo, burahin"
            icon={<Trash2 aria-hidden className="size-4" />}
          />
        </div>
      )}
    </>
  );
}
