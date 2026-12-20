import { notFound } from "next/navigation";
import { ConfirmDelete } from "@/components/forms";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { type PetSize } from "@/lib/constants";
import { db } from "@/lib/db";
import { rolesFor } from "@/lib/nav";
import { deleteService, updateService } from "../../actions";
import { ServiceForm } from "../../_components/ServiceForm";

export const metadata = { title: "I-edit ang service" };

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(rolesFor("/services"));
  const { id } = await params;
  const service = await db.service.findUnique({
    where: { id },
    include: { prices: true, _count: { select: { appointmentServices: true } } },
  });
  if (!service) notFound();

  const used = service._count.appointmentServices;

  return (
    <div className="max-w-3xl">
      <Breadcrumbs items={[{ href: "/services", label: "Services" }, { label: service.name }]} />
      <PageHeader title={`I-edit: ${service.name}`} />
      <ServiceForm
        action={updateService.bind(null, id)}
        submitLabel="I-save ang changes"
        service={{
          ...service,
          prices: Object.fromEntries(service.prices.map((p) => [p.size, p.price])) as Record<PetSize, number>,
        }}
      />
      <p className="mt-4 text-sm text-ink-500">
        Hindi magbabago ang presyo ng mga dating appointment; naka-save na ang presyo noong na-book ang mga iyon.
      </p>

      <section className="mt-10 border-t border-line pt-6">
        <h2 className="font-extrabold">Burahin ang service</h2>
        <p className="mt-1 mb-4 text-sm text-ink-500">
          {used > 0
            ? `Nagamit na ito sa ${used} appointment, kaya hindi na mabubura. I-uncheck na lang ang “Aktibo”.`
            : "Puwede pang burahin dahil hindi pa ito nagagamit sa kahit anong appointment."}
        </p>
        {used === 0 && (
          <ConfirmDelete
            action={deleteService.bind(null, id)}
            label="Burahin ang service"
            confirmText={`Sigurado ka bang buburahin ang “${service.name}”?`}
          />
        )}
      </section>
    </div>
  );
}
