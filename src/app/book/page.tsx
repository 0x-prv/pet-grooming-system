import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { addDays, ONLINE_WINDOW_DAYS, ymdOf } from "@/lib/availability";
import { PET_SIZES, type PetSize } from "@/lib/constants";
import { db } from "@/lib/db";
import { BookingWizard, type WizardService } from "./BookingWizard";

export const metadata = { title: "Mag-book" };
export const dynamic = "force-dynamic";

export default async function BookPage({ searchParams }: { searchParams: Promise<{ size?: string; services?: string }> }) {
  const params = await searchParams;
  const [shop, services] = await Promise.all([
    db.shopSettings.findUnique({ where: { id: 1 } }),
    db.service.findMany({
      where: { active: true },
      orderBy: [{ isAddon: "asc" }, { sortOrder: "asc" }],
      include: { prices: true },
    }),
  ]);

  const list: WizardService[] = services.map((s) => ({
    id: s.id,
    name: s.name,
    durationMin: s.durationMin,
    isAddon: s.isAddon,
    prices: Object.fromEntries(PET_SIZES.map((size) => [size, s.prices.find((p) => p.size === size)?.price ?? 0])) as Record<PetSize, number>,
  }));

  if (shop && !shop.onlineBooking) {
    return (
      <main className="mx-auto grid min-h-dvh max-w-lg place-items-center px-4 py-16 text-center">
        <div>
          <BrandMark name={shop.name} />
          <h1 className="mt-8 font-display text-3xl font-semibold">Sarado muna ang online booking</h1>
          <p className="mt-3 text-ink-500">
            {shop.phone ? (
              <>
                Tumawag o mag-text sa{" "}
                <a href={`tel:${shop.phone.replace(/\s/g, "")}`} className="font-bold text-primary-700 hover:underline">
                  {shop.phone}
                </a>{" "}
                para mag-book.
              </>
            ) : (
              "Bumalik ulit mamaya, o pumunta sa shop para mag-book."
            )}
          </p>
          <Link href="/" className="btn-secondary mt-8">
            <ArrowLeft aria-hidden className="size-4" />
            Bumalik sa homepage
          </Link>
        </div>
      </main>
    );
  }

  const today = ymdOf(new Date());
  const size = (PET_SIZES as readonly string[]).includes(params.size ?? "") ? (params.size as PetSize) : null;

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" aria-label="Bumalik sa homepage">
          <BrandMark name={shop?.name ?? "Pet Grooming"} />
        </Link>
        <Link href="/" className="btn-ghost">
          <ArrowLeft aria-hidden className="size-4" />
          Bumalik
        </Link>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <h1 className="mb-6 font-display text-4xl font-semibold tracking-[-0.02em]">Mag-book ng grooming</h1>
        <BookingWizard
          services={list}
          today={today}
          lastMonth={addDays(today, ONLINE_WINDOW_DAYS).slice(0, 7)}
          initialSize={size}
          initialServiceIds={(params.services ?? "").split(",").filter(Boolean)}
        />
      </main>
    </div>
  );
}
