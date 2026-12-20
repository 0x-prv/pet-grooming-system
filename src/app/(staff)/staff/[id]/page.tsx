import { KeyRound, UserCheck, UserX } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmAction } from "@/components/forms";
import { Breadcrumbs, PageHeader, SavedNotice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { ROLE_LABELS, type Role } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatShortDate } from "@/lib/format";
import { resetPassword, setStaffActive, updateStaff } from "../actions";
import { ResetPasswordForm, StaffForm } from "../_components/StaffForms";

const SAVED: Record<string, string> = {
  created: "Nagawa ang account. Ibigay sa staff ang email at password.",
  updated: "Na-save ang account.",
  password: "Na-reset ang password. Na-logout na siya sa lahat ng device.",
  enabled: "Naka-enable na ulit ang account.",
  disabled: "Na-disable ang account. Hindi na siya makakapag-login.",
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await db.user.findUnique({ where: { id }, select: { name: true } });
  return { title: u?.name ?? "Staff" };
}

export default async function StaffDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; unassigned?: string }>;
}) {
  const me = await requireUser(["ADMIN"]);
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const user = await db.user.findUnique({ where: { id } });
  if (!user) notFound();
  const isMe = user.id === me.id;

  const upcoming =
    user.role === "GROOMER" && user.active
      ? await db.appointment.count({
          where: { groomerId: id, status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] }, startAt: { gte: new Date() } },
        })
      : 0;
  const unassigned = Number(q.unassigned) || 0;
  const message = q.saved
    ? `${SAVED[q.saved] ?? "Na-save."}${unassigned ? ` ${unassigned} booking ang wala nang groomer; i-assign sila sa Appointments.` : ""}`
    : null;

  return (
    <>
      <Breadcrumbs items={[{ href: "/staff", label: "Staff" }, { label: user.name }]} />
      <PageHeader
        title={user.name}
        description={`${ROLE_LABELS[user.role as Role] ?? user.role} · account mula ${formatShortDate(user.createdAt)}${user.active ? "" : " · Disabled"}`}
      />
      <SavedNotice message={message} />

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <section aria-labelledby="profile-heading" className="panel p-5 sm:p-7">
          <h2 id="profile-heading" className="mb-5 text-lg font-extrabold">
            Account
          </h2>
          <StaffForm action={updateStaff.bind(null, id)} initial={user} submitLabel="I-save" />
        </section>

        <div className="space-y-6">
          <section aria-labelledby="pw-heading" className="panel p-5">
            <h2 id="pw-heading" className="mb-4 flex items-center gap-2 font-extrabold">
              <KeyRound aria-hidden className="size-5 text-ink-400" />
              Password
            </h2>
            {isMe ? (
              <p className="text-sm text-ink-500">
                Ikaw ito.{" "}
                <Link href="/account" className="font-bold text-primary-700 hover:underline">
                  Palitan ang password mo
                </Link>
              </p>
            ) : (
              <ResetPasswordForm action={resetPassword.bind(null, id)} name={user.name.split(" ")[0]} />
            )}
          </section>

          {!isMe && (
            <section aria-labelledby="status-heading" className="panel p-5">
              <h2 id="status-heading" className="mb-2 font-extrabold">
                {user.active ? "I-disable ang account" : "Naka-disable"}
              </h2>
              <p className="mb-4 text-sm text-ink-500">
                {user.active
                  ? "Hindi na siya makakapag-login, pero mananatili ang history niya sa bookings at resibo."
                  : "Hindi siya makakapag-login hangga't hindi naka-enable."}
              </p>
              {user.active ? (
                <ConfirmAction
                  action={setStaffActive.bind(null, id, false)}
                  label="I-disable"
                  confirmText={`I-disable si ${user.name}?${
                    upcoming ? ` May ${upcoming} darating na booking siya; mawawalan ito ng groomer at kailangang i-assign sa iba.` : ""
                  }`}
                  confirmLabel="Oo, i-disable"
                  icon={<UserX aria-hidden className="size-4" />}
                />
              ) : (
                <ConfirmAction
                  action={setStaffActive.bind(null, id, true)}
                  label="I-enable ulit"
                  confirmText={`I-enable ulit si ${user.name}? Makakapag-login na siya gamit ang dating password.`}
                  confirmLabel="Oo, i-enable"
                  icon={<UserCheck aria-hidden className="size-4" />}
                  tone="neutral"
                />
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
