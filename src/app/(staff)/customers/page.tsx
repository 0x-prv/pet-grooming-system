import { ComingSoon, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rolesFor } from "@/lib/nav";

export const metadata = { title: "Customers & Pets" };

export default async function Page() {
  await requireUser(rolesFor("/customers"));
  return (
    <>
      <PageHeader title="Customers & Pets" description="Mga may-ari at ang kanilang pets" />
      <ComingSoon
        step="Step 2"
        features={[
          "Listahan at search ng customers (pangalan o phone)",
          "Pet profiles: breed, size, notes, allergies",
          "Grooming history ng bawat pet",
        ]}
      />
    </>
  );
}
