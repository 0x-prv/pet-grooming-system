import { notFound } from "next/navigation";
import { ConfirmDelete } from "@/components/forms";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rolesFor } from "@/lib/nav";
import { deletePet, updatePet } from "../../../../actions";
import { PetForm } from "../../../../_components/Forms";

export const metadata = { title: "I-edit ang pet" };

export default async function EditPetPage({ params }: { params: Promise<{ id: string; petId: string }> }) {
  await requireUser(rolesFor("/customers"));
  const { id, petId } = await params;
  const pet = await db.pet.findFirst({ where: { id: petId, customerId: id }, include: { customer: { select: { name: true } } } });
  if (!pet) notFound();

  return (
    <div className="max-w-3xl">
      <Breadcrumbs
        items={[
          { href: "/customers", label: "Customers" },
          { href: `/customers/${id}`, label: pet.customer.name },
          { href: `/customers/${id}/pets/${pet.id}`, label: pet.name },
          { label: "I-edit" },
        ]}
      />
      <PageHeader title={`I-edit si ${pet.name}`} />
      <PetForm
        action={updatePet.bind(null, pet.id)}
        pet={pet}
        cancelHref={`/customers/${id}/pets/${pet.id}`}
        submitLabel="I-save ang changes"
      />

      <section className="mt-10 border-t border-line pt-6">
        <h2 className="font-extrabold">Burahin ang pet</h2>
        <p className="mt-1 mb-4 text-sm text-ink-500">Hindi ito puwede kung may appointment history na ang pet.</p>
        <ConfirmDelete
          action={deletePet.bind(null, pet.id)}
          label="Burahin ang pet"
          confirmText={`Sigurado ka bang buburahin si ${pet.name}?`}
        />
      </section>
    </div>
  );
}
