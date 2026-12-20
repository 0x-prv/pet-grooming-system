import { Breadcrumbs, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rolesFor } from "@/lib/nav";
import { createService } from "../actions";
import { ServiceForm } from "../_components/ServiceForm";

export const metadata = { title: "Bagong service" };

export default async function NewServicePage() {
  await requireUser(rolesFor("/services"));
  return (
    <div className="max-w-3xl">
      <Breadcrumbs items={[{ href: "/services", label: "Services" }, { label: "Bago" }]} />
      <PageHeader title="Bagong service" />
      <ServiceForm action={createService} submitLabel="I-save ang service" />
    </div>
  );
}
