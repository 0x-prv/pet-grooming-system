import { CalendarPlus, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, PageHeader, SavedNotice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { SIZE_SHORT, SIZE_WEIGHT, SPECIES_LABELS, type PetSize, type Species } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatShortDate, petAge, peso } from "@/lib/format";
import { rolesFor } from "@/lib/nav";
import { HistoryList } from "../../../_components/HistoryList";
import { PetNotes, SpeciesIcon } from "../../../_components/PetSummary";

export async function generateMetadata({ params }: { params: Promise<{ petId: string }> }) {
  const { petId } = await params;
  const p = await db.pet.findUnique({ where: { id: petId }, select: { name: true } });
  return { title: p?.name ?? "Pet" };
}

export default async function PetPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; petId: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireUser(rolesFor("/customers"));
  const [{ id, petId }, { saved }] = await Promise.all([params, searchParams]);

  const pet = await db.pet.findFirst({
    where: { id: petId, customerId: id },
    include: {
      customer: { select: { name: true } },
      appointments: {
        orderBy: { startAt: "desc" },
        include: { groomer: { select: { name: true } }, services: { include: { service: true } }, payment: true },
      },
    },
  });
  if (!pet) notFound();

  const completed = pet.appointments.filter((a) => a.status === "DONE" || a.status === "PICKED_UP");
  const spent = pet.appointments.reduce((sum, a) => sum + (a.payment?.amount ?? 0), 0);

  const facts: [string, string][] = [
    ["Uri", SPECIES_LABELS[pet.species as Species]],
    ["Breed", pet.breed ?? "—"],
    ["Size", `${SIZE_SHORT[pet.size as PetSize]} (${SIZE_WEIGHT[pet.size as PetSize]})`],
    ["Timbang", pet.weightKg ? `${pet.weightKg} kg` : "—"],
    ["Edad", petAge(pet.birthDate) ?? "—"],
    ["Kulay", pet.color ?? "—"],
  ];

  return (
    <>
      <Breadcrumbs
        items={[
          { href: "/customers", label: "Customers" },
          { href: `/customers/${id}`, label: pet.customer.name },
          { label: pet.name },
        ]}
      />
      <PageHeader
        title={pet.name}
        description={`Pet ni ${pet.customer.name}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href={`/customers/${id}/pets/${pet.id}/edit`} className="btn-secondary">
              <Pencil aria-hidden className="size-4" />
              I-edit
            </Link>
            <Link href={`/appointments/new?customer=${id}&pet=${pet.id}`} className="btn-primary">
              <CalendarPlus aria-hidden className="size-4" />
              Mag-book
            </Link>
          </div>
        }
      />
      <SavedNotice message={saved === "pet" ? "Na-save ang pet." : null} />

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <aside className="space-y-4">
          <div className="panel p-5">
            <span className="mb-4 grid size-12 place-items-center rounded-full bg-primary-50 text-primary-600">
              <SpeciesIcon species={pet.species} className="size-6" />
            </span>
            <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-2.5 text-sm">
              {facts.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-ink-500">{k}</dt>
                  <dd className="font-semibold text-ink-900">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <PetNotes notes={pet.notes} />
        </aside>

        <section aria-labelledby="history-heading" className="panel h-fit">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line px-5 py-4">
            <h2 id="history-heading" className="font-extrabold">Grooming history</h2>
            <p className="text-sm text-ink-500">
              <span className="tabular font-bold text-ink-900">{completed.length}</span> natapos ·{" "}
              {completed[0] ? <>huli: {formatShortDate(completed[0].startAt)} · </> : null}
              <span className="tabular font-bold text-ink-900">{peso(spent)}</span> nabayaran
            </p>
          </div>
          <HistoryList
            empty={`Wala pang grooming history si ${pet.name}.`}
            items={pet.appointments.map((a) => ({
              id: a.id,
              startAt: a.startAt,
              status: a.status,
              totalPrice: a.totalPrice,
              groomerName: a.groomer?.name ?? null,
              services: a.services.map((s) => s.service.name),
            }))}
          />
        </section>
      </div>
    </>
  );
}
