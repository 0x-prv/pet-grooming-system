import { notFound } from "next/navigation";
import { ConfirmDelete } from "@/components/forms";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rolesFor } from "@/lib/nav";
import { deleteCustomer, updateCustomer } from "../../actions";
import { EditCustomerForm } from "../../_components/Forms";

export const metadata = { title: "I-edit ang customer" };

export default async function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(rolesFor("/customers"));
  const { id } = await params;
  const customer = await db.customer.findUnique({ where: { id } });
  if (!customer) notFound();

  return (
    <div className="max-w-3xl">
      <Breadcrumbs
        items={[
          { href: "/customers", label: "Customers" },
          { href: `/customers/${id}`, label: customer.name },
          { label: "I-edit" },
        ]}
      />
      <PageHeader title="I-edit ang customer" />
      <EditCustomerForm action={updateCustomer.bind(null, id)} customer={customer} cancelHref={`/customers/${id}`} />

      {user.role === "ADMIN" && (
        <section className="mt-10 border-t border-line pt-6">
          <h2 className="font-extrabold">Burahin ang customer</h2>
          <p className="mt-1 mb-4 text-sm text-ink-500">
            Mabubura rin ang mga pet nila. Hindi ito puwede kung may appointment history na.
          </p>
          <ConfirmDelete
            action={deleteCustomer.bind(null, id)}
            label="Burahin ang customer"
            confirmText={`Sigurado ka bang buburahin si ${customer.name} at ang mga pet nila?`}
          />
        </section>
      )}
    </div>
  );
}
