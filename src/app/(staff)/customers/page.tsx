import { Cat, ChevronRight, Dog, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { PageHeader, SavedNotice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatShortDate } from "@/lib/format";
import { rolesFor } from "@/lib/nav";
import { formatPhone } from "@/lib/validation";
import { SearchBox } from "./_components/SearchBox";

export const metadata = { title: "Customers & Pets" };

const PAGE_SIZE = 25;

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; deleted?: string }>;
}) {
  await requireUser(rolesFor("/customers"));
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const page = Math.max(1, Number(params.page) || 1);
  const digits = q.replace(/\D/g, "");

  // Paalala: sa SQLite, case-insensitive na ang `contains`. Sa PostgreSQL, idagdag ang mode: "insensitive".
  const where = q
    ? {
        OR: [
          { name: { contains: q } },
          ...(digits.length >= 3 ? [{ phone: { contains: digits.replace(/^63/, "0") } }] : []),
          { pets: { some: { name: { contains: q } } } },
        ],
      }
    : {};

  const [total, customers] = await Promise.all([
    db.customer.count({ where }),
    db.customer.findMany({
      where,
      orderBy: { name: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        pets: {
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            species: true,
            appointments: {
              where: { status: { in: ["DONE", "PICKED_UP"] } },
              orderBy: { startAt: "desc" },
              take: 1,
              select: { startAt: true },
            },
          },
        },
      },
    }),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);

  return (
    <>
      <PageHeader
        title="Customers & Pets"
        description={`${total} ${q ? "resulta" : "customers"}`}
        actions={
          <Link href="/customers/new" className="btn-primary">
            <UserPlus aria-hidden className="size-5" />
            Bagong customer
          </Link>
        }
      />
      <SavedNotice message={params.deleted ? "Nabura na ang customer." : null} />

      <div className="mb-4">
        <SearchBox initial={q} />
      </div>

      {customers.length === 0 ? (
        <div className="panel flex flex-col items-center px-6 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-surface-2 text-ink-500">
            <Users aria-hidden className="size-6" />
          </span>
          {q ? (
            <>
              <p className="mt-4 font-bold text-ink-900">Walang nakitang &ldquo;{q}&rdquo;</p>
              <p className="mt-1 text-sm text-ink-500">Subukan ang ibang spelling, o ang phone number.</p>
              <Link href="/customers/new" className="btn-secondary mt-5">Idagdag bilang bagong customer</Link>
            </>
          ) : (
            <>
              <p className="mt-4 font-bold text-ink-900">Wala pang customer</p>
              <p className="mt-1 text-sm text-ink-500">Idagdag ang unang customer at ang pet nila.</p>
              <Link href="/customers/new" className="btn-primary mt-5">Bagong customer</Link>
            </>
          )}
        </div>
      ) : (
        <div className="panel overflow-hidden">
          <div className="hidden grid-cols-[1.2fr_1fr_1.4fr_8rem_1.5rem] gap-4 border-b border-line px-5 py-3 text-xs font-bold text-ink-500 md:grid">
            <span>Customer</span>
            <span>Phone</span>
            <span>Pets</span>
            <span>Huling groom</span>
            <span />
          </div>
          <ul className="divide-y divide-line">
            {customers.map((c) => {
              const last = c.pets
                .flatMap((p) => p.appointments.map((a) => a.startAt))
                .sort((a, b) => b.getTime() - a.getTime())[0];
              return (
                <li key={c.id}>
                  <Link
                    href={`/customers/${c.id}`}
                    className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 transition-colors duration-150 hover:bg-surface-2 md:grid-cols-[1.2fr_1fr_1.4fr_8rem_1.5rem]"
                  >
                    <span className="min-w-0 truncate font-bold text-ink-900">{c.name}</span>
                    <ChevronRight aria-hidden className="size-5 text-ink-400 md:order-last" />
                    <span className="tabular text-ink-700">{formatPhone(c.phone)}</span>
                    <span className="col-span-2 flex flex-wrap gap-1.5 md:col-span-1">
                      {c.pets.length === 0 && <span className="text-sm text-ink-500">Wala pang pet</span>}
                      {c.pets.map((p) => {
                        const Icon = p.species === "CAT" ? Cat : Dog;
                        return (
                          <span key={p.id} className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-0.5 text-sm font-semibold text-ink-700">
                            <Icon aria-hidden className="size-3.5" />
                            {p.name}
                          </span>
                        );
                      })}
                    </span>
                    <span className="col-span-2 text-sm text-ink-500 md:col-span-1">
                      <span className="md:hidden">Huling groom: </span>
                      {last ? formatShortDate(last) : "Wala pa"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3 text-sm">
          <span className="text-ink-500">Page {page} sa {pages}</span>
          <span className="flex gap-2">
            {page > 1 && (
              <Link className="btn-secondary" href={`/customers?${new URLSearchParams({ ...(q && { q }), page: String(page - 1) })}`}>
                Nakaraan
              </Link>
            )}
            {page < pages && (
              <Link className="btn-secondary" href={`/customers?${new URLSearchParams({ ...(q && { q }), page: String(page + 1) })}`}>
                Susunod
              </Link>
            )}
          </span>
        </nav>
      )}
    </>
  );
}
