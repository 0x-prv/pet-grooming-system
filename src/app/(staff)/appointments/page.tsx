import { ComingSoon, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rolesFor } from "@/lib/nav";

export const metadata = { title: "Appointments" };

export default async function Page() {
  await requireUser(rolesFor("/appointments"));
  return (
    <>
      <PageHeader title="Appointments" description="Calendar ng bookings" />
      <ComingSoon
        step="Step 4"
        features={[
          "Calendar (day/week) na naka-column bawat groomer",
          "Gumawa, mag-reschedule, at mag-cancel ng booking",
          "I-approve ang online bookings ng customers",
          "Babala kapag may double booking",
        ]}
      />
    </>
  );
}
