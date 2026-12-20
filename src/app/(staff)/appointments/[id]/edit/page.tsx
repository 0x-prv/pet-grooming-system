import { notFound, redirect } from "next/navigation";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getGroomers, ymdOf } from "@/lib/availability";
import { db } from "@/lib/db";
import { updateAppointment } from "../../actions";
import { AppointmentEditor } from "../../_components/AppointmentEditor";
import { loadEditorServices, loadPickerCustomer } from "../../_components/editor-data";

export const metadata = { title: "I-edit ang booking" };

const LOCKED = ["CANCELLED", "PICKED_UP", "NO_SHOW"];

export default async function EditAppointmentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(["ADMIN", "RECEPTIONIST"]);
  const { id } = await params;
  const a = await db.appointment.findUnique({ where: { id }, include: { pet: true, services: true } });
  if (!a) notFound();
  if (LOCKED.includes(a.status)) redirect(`/appointments/${id}`);

  const [services, groomers, customer] = await Promise.all([loadEditorServices(), getGroomers(), loadPickerCustomer(a.pet.customerId)]);

  return (
    <>
      <Breadcrumbs
        items={[
          { href: "/appointments", label: "Appointments" },
          { href: `/appointments/${id}`, label: a.pet.name },
          { label: "I-edit" },
        ]}
      />
      <PageHeader title="I-edit ang booking" description="Palitan ang services, groomer, o i-reschedule." />
      <AppointmentEditor
        action={updateAppointment.bind(null, id)}
        services={services}
        groomers={groomers}
        today={ymdOf(new Date())}
        submitLabel="I-save ang pagbabago"
        lockCustomer
        excludeId={id}
        keepUnassigned={a.status === "PENDING"}
        initial={{
          customer,
          petId: a.petId,
          serviceIds: a.services.map((s) => s.serviceId),
          groomerId: a.groomerId,
          startAt: a.startAt.toISOString(),
          notes: a.notes,
        }}
      />
    </>
  );
}
