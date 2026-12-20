import { ComingSoon, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rolesFor } from "@/lib/nav";

export const metadata = { title: "Services & Pricing" };

export default async function Page() {
  await requireUser(rolesFor("/services"));
  return (
    <>
      <PageHeader title="Services & Pricing" description="Mga services at presyo bawat size" />
      <ComingSoon
        step="Step 3"
        features={[
          "Magdagdag o mag-edit ng service",
          "Presyo bawat size (S/M/L/XL) at tagal",
          "Add-ons",
        ]}
      />
    </>
  );
}
