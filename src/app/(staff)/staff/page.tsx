import { ComingSoon, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rolesFor } from "@/lib/nav";

export const metadata = { title: "Staff" };

export default async function Page() {
  await requireUser(rolesFor("/staff"));
  return (
    <>
      <PageHeader title="Staff" description="Mga account ng staff" />
      <ComingSoon
        step="Step 8"
        features={[
          "Magdagdag ng staff at role",
          "I-disable ang account",
          "Mag-reset ng password",
        ]}
      />
    </>
  );
}
