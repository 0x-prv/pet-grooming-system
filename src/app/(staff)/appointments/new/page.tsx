import { Breadcrumbs, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getGroomers, isYmd, ymdOf } from "@/lib/availability";
import { createAppointment } from "../actions";
import { AppointmentEditor } from "../_components/AppointmentEditor";
import { loadEditorServices, loadPickerCustomer } from "../_components/editor-data";

export const metadata = { title: "Bagong booking" };

export default async function NewAppointmentPage({
  searchParams,
}: {
  searchParams: Promise<{ customer?: string; pet?: string; date?: string }>;
}) {
  await requireUser(["ADMIN", "RECEPTIONIST"]);
  const q = await searchParams;
  const today = ymdOf(new Date());

  const [services, groomers, customer] = await Promise.all([
    loadEditorServices(),
    getGroomers(),
    q.customer ? loadPickerCustomer(q.customer) : Promise.resolve(null),
  ]);
  const petId = customer?.pets.some((p) => p.id === q.pet) ? q.pet : undefined;

  return (
    <>
      <Breadcrumbs items={[{ href: "/appointments", label: "Appointments" }, { label: "Bagong booking" }]} />
      <PageHeader title="Bagong booking" description="Para sa walk-in o tawag. Confirmed agad ito." />
      <AppointmentEditor
        action={createAppointment}
        services={services}
        groomers={groomers}
        today={today}
        submitLabel="I-save ang booking"
        initial={{ customer, petId, date: isYmd(q.date) && q.date >= today ? q.date : undefined }}
      />
    </>
  );
}
