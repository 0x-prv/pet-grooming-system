import { ComingSoon, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rolesFor } from "@/lib/nav";

export const metadata = { title: "Reports" };

export default async function Page() {
  await requireUser(rolesFor("/reports"));
  return (
    <>
      <PageHeader title="Reports" description="Kita at performance" />
      <ComingSoon
        step="Step 7"
        features={[
          "Kita bawat araw, linggo, buwan",
          "Top services",
          "Performance ng bawat groomer",
          "Export sa CSV",
        ]}
      />
    </>
  );
}
