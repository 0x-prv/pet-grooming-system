import { ComingSoon, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rolesFor } from "@/lib/nav";

export const metadata = { title: "Payments" };

export default async function Page() {
  await requireUser(rolesFor("/payments"));
  return (
    <>
      <PageHeader title="Payments" description="Billing at resibo" />
      <ComingSoon
        step="Step 6"
        features={[
          "Bill mula sa appointment, may discount",
          "Cash / GCash / Maya / Card",
          "Printable na resibo",
        ]}
      />
    </>
  );
}
