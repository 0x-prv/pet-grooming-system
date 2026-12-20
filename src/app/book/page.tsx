import { ArrowLeft, CalendarDays } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { PET_SIZES, SIZE_SHORT, type PetSize } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatDuration, peso } from "@/lib/format";

export const metadata = { title: "Mag-book" };

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ size?: string; services?: string }>;
}) {
  const params = await searchParams;
  const size = (PET_SIZES as readonly string[]).includes(params.size ?? "") ? (params.size as PetSize) : null;
  const ids = (params.services ?? "").split(",").filter(Boolean);

  const [shop, services] = await Promise.all([
    db.shopSettings.findUnique({ where: { id: 1 } }),
    ids.length
      ? db.service.findMany({ where: { id: { in: ids }, active: true }, include: { prices: true } })
      : Promise.resolve([]),
  ]);

  const total = size ? services.reduce((sum, s) => sum + (s.prices.find((p) => p.size === size)?.price ?? 0), 0) : 0;
  const minutes = services.reduce((sum, s) => sum + s.durationMin, 0);

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5 sm:px-6">
        <BrandMark name={shop?.name ?? "Pet Grooming"} />
        <Link href="/" className="btn-ghost">
          <ArrowLeft aria-hidden className="size-4" />
          Bumalik
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
        <h1 className="font-display text-4xl font-semibold tracking-[-0.02em]">Pumili ng petsa at oras</h1>

        {services.length > 0 && size && (
          <div className="panel mt-6 p-5">
            <p className="text-sm text-ink-500">Napili mo</p>
            <p className="mt-0.5 font-bold text-ink-900">
              {SIZE_SHORT[size]} · {services.map((s) => s.name).join(" + ")}
            </p>
            <p className="tabular mt-1 text-ink-700">
              {peso(total)} · mga {formatDuration(minutes)}
            </p>
          </div>
        )}

        <div className="panel mt-4 flex flex-col items-center px-6 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary-50 text-primary-600">
            <CalendarDays aria-hidden className="size-6" />
          </span>
          <p className="mt-4 font-bold text-ink-900">Ginagawa pa ang booking calendar (Step 4)</p>
          <p className="mt-1 max-w-md text-sm text-ink-500">
            Dito lalabas ang calendar na may mga araw na bukas ang shop at ang mga oras na available lang. Pagkatapos,
            ilalagay ang pangalan, phone number, at info ng pet.
          </p>
        </div>
      </main>
    </div>
  );
}
