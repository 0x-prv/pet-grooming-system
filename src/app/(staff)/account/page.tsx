import { PageHeader, SavedNotice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { changeOwnPassword } from "../staff/actions";
import { AccountPasswordForm } from "../staff/_components/StaffForms";

export const metadata = { title: "Account ko" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const me = await requireUser();
  const { saved } = await searchParams;
  return (
    <>
      <PageHeader title="Account ko" description={`${me.name} · ${me.email} · ${ROLE_LABELS[me.role]}`} />
      <SavedNotice message={saved ? "Napalitan ang password. Na-logout ka sa ibang device." : null} />
      <section aria-labelledby="pw-heading" className="panel max-w-lg p-5 sm:p-7">
        <h2 id="pw-heading" className="mb-5 text-lg font-extrabold">
          Palitan ang password
        </h2>
        <AccountPasswordForm action={changeOwnPassword} />
      </section>
    </>
  );
}
