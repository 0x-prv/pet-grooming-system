import { ArrowDown, ArrowUp, Pencil, Plus, Tags } from "lucide-react";
import Link from "next/link";
import { PageHeader, SavedNotice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { PET_SIZES, SIZE_SHORT, type PetSize } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatDuration, peso } from "@/lib/format";
import { rolesFor } from "@/lib/nav";
import { moveService, updateAllPrices } from "./actions";
import { BulkPriceForm } from "./_components/BulkPriceForm";

export const metadata = { title: "Services & Pricing" };

const SAVED: Record<string, string> = {
  created: "Naidagdag ang service.",
  updated: "Na-save ang service.",
  prices: "Na-save ang lahat ng presyo.",
  deleted: "Nabura ang service.",
};

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; edit?: string }>;
}) {
  await requireUser(rolesFor("/services"));
  const { saved, edit } = await searchParams;

  const services = await db.service.findMany({
    orderBy: [{ isAddon: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    include: { prices: true, _count: { select: { appointmentServices: true } } },
  });

  const rows = services.map((s) => ({
    ...s,
    priceMap: Object.fromEntries(PET_SIZES.map((size) => [size, s.prices.find((p) => p.size === size)?.price ?? null])) as Record<
      PetSize,
      number | null
    >,
  }));

  if (edit === "prices") {
    return (
      <>
        <PageHeader title="I-edit ang mga presyo" description="Palitan ang kahit anong presyo, tapos i-save nang sabay-sabay." />
        <BulkPriceForm
          action={updateAllPrices}
          rows={rows.map((r) => ({ id: r.id, name: r.name, isAddon: r.isAddon, active: r.active, prices: r.priceMap }))}
        />
      </>
    );
  }

  const groups = [
    { title: "Services", note: "Isa ang pipiliin ng customer", items: rows.filter((r) => !r.isAddon) },
    { title: "Add-ons", note: "Optional na dagdag", items: rows.filter((r) => r.isAddon) },
  ];

  return (
    <>
      <PageHeader
        title="Services & Pricing"
        description="Ito rin ang lumalabas sa price board ng homepage, sa parehong pagkakasunod-sunod."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/services?edit=prices" className="btn-secondary">
              <Tags aria-hidden className="size-4" />
              I-edit ang mga presyo
            </Link>
            <Link href="/services/new" className="btn-primary">
              <Plus aria-hidden className="size-5" />
              Bagong service
            </Link>
          </div>
        }
      />
      <SavedNotice message={saved ? SAVED[saved] : null} />

      <div className="space-y-6">
        {groups.map((g) => (
          <section key={g.title} aria-labelledby={`h-${g.title}`} className="panel overflow-hidden">
            <div className="grid items-end gap-3 border-b border-line px-5 py-3.5 md:grid-cols-[5.5rem_1fr_repeat(4,5.5rem)_2.75rem]">
              <h2 id={`h-${g.title}`} className="font-extrabold md:col-span-2">
                {g.title} <span className="text-sm font-semibold text-ink-500">· {g.note}</span>
              </h2>
              {PET_SIZES.map((s) => (
                <span key={s} className="hidden text-right text-xs font-bold text-ink-500 md:block">
                  {SIZE_SHORT[s]}
                </span>
              ))}
            </div>

            {g.items.length === 0 ? (
              <p className="px-5 py-8 text-sm text-ink-500">Wala pa. Gumawa ng bagong service at piliin ang uri na ito.</p>
            ) : (
              <ul className="divide-y divide-line">
                {g.items.map((s, i) => (
                  <li
                    key={s.id}
                    className={`grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 px-5 py-3 md:grid-cols-[5.5rem_1fr_repeat(4,5.5rem)_2.75rem] ${
                      s.active ? "" : "bg-surface-2/60"
                    }`}
                  >
                    <div className="flex gap-1">
                      <form action={moveService.bind(null, s.id, "up")}>
                        <button
                          type="submit"
                          disabled={i === 0}
                          aria-label={`Itaas ang ${s.name}`}
                          className="grid size-10 place-items-center rounded-lg text-ink-500 hover:bg-surface-2 hover:text-ink-900 disabled:opacity-30 disabled:hover:bg-transparent"
                        >
                          <ArrowUp aria-hidden className="size-4" />
                        </button>
                      </form>
                      <form action={moveService.bind(null, s.id, "down")}>
                        <button
                          type="submit"
                          disabled={i === g.items.length - 1}
                          aria-label={`Ibaba ang ${s.name}`}
                          className="grid size-10 place-items-center rounded-lg text-ink-500 hover:bg-surface-2 hover:text-ink-900 disabled:opacity-30 disabled:hover:bg-transparent"
                        >
                          <ArrowDown aria-hidden className="size-4" />
                        </button>
                      </form>
                    </div>

                    <div className="min-w-0">
                      <p className={`font-bold ${s.active ? "text-ink-900" : "text-ink-500"}`}>
                        {s.name}
                        {!s.active && (
                          <span className="ml-2 rounded-full bg-surface px-2 py-0.5 text-xs font-bold text-ink-500 ring-1 ring-line ring-inset">
                            Hindi aktibo
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-ink-500">
                        {formatDuration(s.durationMin)}
                        {s.description ? ` · ${s.description}` : ""}
                        {s._count.appointmentServices > 0 ? ` · nagamit sa ${s._count.appointmentServices}` : ""}
                      </p>
                    </div>

                    <Link
                      href={`/services/${s.id}/edit`}
                      aria-label={`I-edit ang ${s.name}`}
                      className="grid size-10 place-items-center rounded-lg text-ink-500 hover:bg-surface-2 hover:text-primary-700 md:order-last"
                    >
                      <Pencil aria-hidden className="size-4" />
                    </Link>

                    <dl className="col-span-3 grid grid-cols-4 gap-2 md:contents">
                      {PET_SIZES.map((size) => (
                        <div key={size} className="rounded-lg bg-surface-2 px-2 py-1.5 text-center md:bg-transparent md:p-0 md:text-right">
                          <dt className="text-xs font-bold text-ink-500 md:sr-only">{SIZE_SHORT[size]}</dt>
                          <dd className={`tabular font-semibold ${s.active ? "text-ink-900" : "text-ink-500"}`}>
                            {s.priceMap[size] != null ? peso(s.priceMap[size]!) : "—"}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
