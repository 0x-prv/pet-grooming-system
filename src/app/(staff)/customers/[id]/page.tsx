import { Mail, MapPin, Pencil, Phone, Plus, StickyNote } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, PageHeader, SavedNotice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatShortDate } from "@/lib/format";
import { rolesFor } from "@/lib/nav";
import { formatPhone } from "@/lib/validation";
import { HistoryList } from "../_components/HistoryList";
import { PetNotes, SpeciesIcon, petFacts } from "../_components/PetSummary";

const SAVED: Record<string, string> = {
  customer: "Na-save ang customer.",
  pet: "Na-save ang pet.",
  "pet-deleted": "Nabura na ang pet.",
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await db.customer.findUnique({ where: { id }, select: { name: true } });
  return { title: c?.name ?? "Customer" };
}

export default async function CustomerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireUser(rolesFor("/customers"));
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);

  const customer = await db.customer.findUnique({
    where: { id },
    include: {
      pets: { orderBy: { createdAt: "asc" }, include: { _count: { select: { appointments: true } } } },
    },
  });
  if (!customer) notFound();

  const history = await db.appointment.findMany({
    where: { pet: { customerId: id } },
    orderBy: { startAt: "desc" },
    take: 15,
    include: { pet: { select: { name: true } }, groomer: { select: { name: true } }, services: { include: { service: true } } },
  });

  return (
    <>
      <Breadcrumbs items={[{ href: "/customers", label: "Customers" }, { label: customer.name }]} />
      <PageHeader
        title={customer.name}
        description={`Customer mula ${formatShortDate(customer.createdAt)}`}
        actions={
          <Link href={`/customers/${id}/edit`} className="btn-secondary">
            <Pencil aria-hidden className="size-4" />
            I-edit
          </Link>
        }
      />
      <SavedNotice message={saved ? SAVED[saved] : null} />

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        {/* Contact */}
        <aside className="panel h-fit p-5">
          <h2 className="sr-only">Contact</h2>
          <ul className="space-y-3.5">
            <li className="flex gap-3">
              <Phone aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-500" />
              <a href={`tel:${customer.phone}`} className="tabular font-bold text-ink-900 hover:underline">
                {formatPhone(customer.phone)}
              </a>
            </li>
            {customer.email && (
              <li className="flex gap-3">
                <Mail aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-500" />
                <a href={`mailto:${customer.email}`} className="min-w-0 break-words hover:underline">
                  {customer.email}
                </a>
              </li>
            )}
            {customer.address && (
              <li className="flex gap-3">
                <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-500" />
                {customer.address}
              </li>
            )}
            {customer.notes && (
              <li className="flex gap-3">
                <StickyNote aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-500" />
                <span className="whitespace-pre-line">{customer.notes}</span>
              </li>
            )}
          </ul>
        </aside>

        <div className="space-y-6">
          {/* Pets */}
          <section aria-labelledby="pets-heading" className="panel">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <h2 id="pets-heading" className="font-extrabold">Pets ({customer.pets.length})</h2>
              <Link href={`/customers/${id}/pets/new`} className="btn-ghost min-h-10 text-primary-700">
                <Plus aria-hidden className="size-4" />
                Magdagdag ng pet
              </Link>
            </div>
            {customer.pets.length === 0 ? (
              <p className="px-5 py-8 text-sm text-ink-500">Wala pang pet. Idagdag ang pet bago gumawa ng booking.</p>
            ) : (
              <ul className="divide-y divide-line">
                {customer.pets.map((p) => (
                  <li key={p.id} className="flex flex-col gap-2.5 px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/customers/${id}/pets/${p.id}`} className="group flex min-w-0 items-start gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-600">
                          <SpeciesIcon species={p.species} className="size-5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block font-bold text-ink-900 group-hover:underline">{p.name}</span>
                          <span className="block text-sm text-ink-500">{petFacts(p).join(" · ")}</span>
                        </span>
                      </Link>
                      <span className="shrink-0 text-sm text-ink-500">
                        {p._count.appointments} {p._count.appointments === 1 ? "groom" : "grooms"}
                      </span>
                    </div>
                    <div className="sm:pl-[3.25rem]">
                      <PetNotes notes={p.notes} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* History */}
          <section aria-labelledby="history-heading" className="panel">
            <h2 id="history-heading" className="border-b border-line px-5 py-4 font-extrabold">Grooming history</h2>
            <HistoryList
              showPet
              empty="Wala pang grooming history."
              items={history.map((a) => ({
                id: a.id,
                startAt: a.startAt,
                status: a.status,
                totalPrice: a.totalPrice,
                petName: a.pet.name,
                groomerName: a.groomer?.name ?? null,
                services: a.services.map((s) => s.service.name),
              }))}
            />
          </section>
        </div>
      </div>
    </>
  );
}
