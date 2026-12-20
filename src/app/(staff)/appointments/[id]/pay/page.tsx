import { Pencil } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatShortDate, formatTime } from "@/lib/format";
import { recordPayment } from "../../../payments/actions";
import { CheckoutForm } from "../../../payments/_components/CheckoutForm";

export const metadata = { title: "Checkout" };

export default async function PayPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(["ADMIN", "RECEPTIONIST"]);
  const { id } = await params;
  const a = await db.appointment.findUnique({
    where: { id },
    include: {
      pet: { include: { customer: { select: { name: true } } } },
      services: { include: { service: { select: { name: true, sortOrder: true } } } },
      payment: { select: { id: true } },
    },
  });
  if (!a) notFound();
  if (a.payment) redirect(`/payments/${a.payment.id}/receipt`);
  if (["PENDING", "CANCELLED", "NO_SHOW"].includes(a.status)) redirect(`/appointments/${id}`);

  const items = [...a.services]
    .sort((x, y) => x.service.sortOrder - y.service.sortOrder)
    .map((s) => ({ name: s.service.name, price: s.price }));

  return (
    <>
      <Breadcrumbs
        items={[
          { href: "/appointments", label: "Appointments" },
          { href: `/appointments/${id}`, label: a.pet.name },
          { label: "Checkout" },
        ]}
      />
      <PageHeader
        title={`Checkout: ${a.pet.name}`}
        description={`${a.pet.customer.name} · ${formatShortDate(a.startAt)}, ${formatTime(a.startAt)}`}
        actions={
          a.status !== "PICKED_UP" && (
            <Link href={`/appointments/${id}/edit`} className="btn-secondary">
              <Pencil aria-hidden className="size-4" />
              Magdagdag o magbawas ng service
            </Link>
          )
        }
      />
      <CheckoutForm action={recordPayment.bind(null, id)} items={items} subtotal={a.totalPrice} canMarkPickedUp={a.status === "DONE"} />
    </>
  );
}
