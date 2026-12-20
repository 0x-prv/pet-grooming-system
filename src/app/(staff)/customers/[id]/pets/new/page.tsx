import { notFound } from "next/navigation";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rolesFor } from "@/lib/nav";
import { createPet } from "../../../actions";
import { PetForm } from "../../../_components/Forms";

export const metadata = { title: "Bagong pet" };

export default async function NewPetPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(rolesFor("/customers"));
  const { id } = await params;
  const customer = await db.customer.findUnique({ where: { id }, select: { name: true } });
  if (!customer) notFound();

  return (
    <div className="max-w-3xl">
      <Breadcrumbs
        items={[
          { href: "/customers", label: "Customers" },
          { href: `/customers/${id}`, label: customer.name },
          { label: "Bagong pet" },
        ]}
      />
      <PageHeader title={`Bagong pet ni ${customer.name.split(" ")[0]}`} />
      <PetForm action={createPet.bind(null, id)} cancelHref={`/customers/${id}`} submitLabel="I-save ang pet" />
    </div>
  );
}
