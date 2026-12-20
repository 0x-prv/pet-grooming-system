import { Breadcrumbs, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rolesFor } from "@/lib/nav";
import { createCustomer } from "../actions";
import { NewCustomerForm } from "../_components/Forms";

export const metadata = { title: "Bagong customer" };

export default async function NewCustomerPage() {
  await requireUser(rolesFor("/customers"));
  return (
    <div className="max-w-3xl">
      <Breadcrumbs items={[{ href: "/customers", label: "Customers" }, { label: "Bago" }]} />
      <PageHeader title="Bagong customer" />
      <NewCustomerForm action={createCustomer} />
    </div>
  );
}
