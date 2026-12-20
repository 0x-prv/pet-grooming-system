import { Breadcrumbs, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createStaff } from "../actions";
import { StaffForm } from "../_components/StaffForms";

export const metadata = { title: "Bagong staff" };

export default async function NewStaffPage() {
  await requireUser(["ADMIN"]);
  return (
    <>
      <Breadcrumbs items={[{ href: "/staff", label: "Staff" }, { label: "Bagong staff" }]} />
      <PageHeader title="Bagong staff" />
      <div className="panel max-w-2xl p-5 sm:p-7">
        <StaffForm action={createStaff} submitLabel="Gawin ang account" withPassword />
      </div>
    </>
  );
}
