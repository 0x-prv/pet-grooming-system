import { ComingSoon, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rolesFor } from "@/lib/nav";

export const metadata = { title: "Settings" };

export default async function Page() {
  await requireUser(rolesFor("/settings"));
  return (
    <>
      <PageHeader title="Settings" description="Info at oras ng shop" />
      <ComingSoon
        step="Step 8"
        features={[
          "Pangalan, address, contact ng shop",
          "Oras at araw na bukas (ginagamit sa booking calendar)",
          "Haba ng bawat time slot",
        ]}
      />
    </>
  );
}
