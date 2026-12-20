import { ChevronRight, UserPlus } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { ROLE_LABELS, type Role } from "@/lib/constants";
import { db } from "@/lib/db";
import { manilaDayRange } from "@/lib/format";
import { rolesFor } from "@/lib/nav";

export const metadata = { title: "Staff" };

const ORDER: Record<string, number> = { ADMIN: 0, RECEPTIONIST: 1, GROOMER: 2 };

export default async function StaffPage() {
  const me = await requireUser(rolesFor("/staff"));
  const { start, end } = manilaDayRange();
  const users = await db.user.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      _count: { select: { appointments: { where: { startAt: { gte: start, lt: end }, status: { notIn: ["CANCELLED", "NO_SHOW"] } } } } },
    },
  });
  users.sort((a, b) => Number(b.active) - Number(a.active) || ORDER[a.role] - ORDER[b.role] || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title="Staff"
        description="Mga account na puwedeng mag-login"
        actions={
          <Link href="/staff/new" className="btn-primary">
            <UserPlus aria-hidden className="size-5" />
            Magdagdag ng staff
          </Link>
        }
      />
      <ul className="panel divide-y divide-line overflow-hidden">
        {users.map((u) => (
          <li key={u.id}>
            <Link
              href={`/staff/${u.id}`}
              className={`flex items-center gap-4 px-5 py-4 transition-colors duration-150 hover:bg-surface-2 ${u.active ? "" : "opacity-60"}`}
            >
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-50 text-sm font-bold text-primary-700">
                {u.name
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold text-ink-900">
                  {u.name}
                  {u.id === me.id && <span className="ml-2 text-sm font-semibold text-ink-500">(ikaw)</span>}
                </span>
                <span className="block truncate text-sm text-ink-500">{u.email}</span>
              </span>
              <span className="hidden text-right text-sm sm:block">
                <span className="block font-semibold text-ink-700">{ROLE_LABELS[u.role as Role] ?? u.role}</span>
                {u.role === "GROOMER" && u.active && <span className="text-ink-500">{u._count.appointments} pet ngayon</span>}
              </span>
              {!u.active && (
                <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-bold text-ink-500 ring-1 ring-line ring-inset">
                  Disabled
                </span>
              )}
              <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-400" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
