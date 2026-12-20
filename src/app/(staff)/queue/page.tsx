import { ComingSoon, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rolesFor } from "@/lib/nav";

export const metadata = { title: "Status Board" };

export default async function Page() {
  await requireUser(rolesFor("/queue"));
  return (
    <>
      <PageHeader title="Status Board" description="Mga pet ngayong araw" />
      <ComingSoon
        step="Step 5"
        features={[
          "Booked → Checked in → Grooming → Ready → Picked up",
          "Mag-update ng status ang groomer gamit ang phone",
        ]}
      />
    </>
  );
}
