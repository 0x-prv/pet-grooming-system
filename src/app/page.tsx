import { Clock, MapPin, MessageSquareText, Phone } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { PET_SIZES, type PetSize } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatClock, formatOpenDays } from "@/lib/format";
import { PriceBoard, type BoardService } from "./_home/PriceBoard";

// Laging kunin ang pinakabagong services at presyo mula sa database
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [shop, services] = await Promise.all([
    db.shopSettings.findUnique({ where: { id: 1 } }),
    db.service.findMany({
      where: { active: true },
      orderBy: [{ isAddon: "asc" }, { sortOrder: "asc" }],
      include: { prices: true },
    }),
  ]);

  const board: BoardService[] = services.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    durationMin: s.durationMin,
    isAddon: s.isAddon,
    prices: Object.fromEntries(
      PET_SIZES.map((size) => [size, s.prices.find((p) => p.size === size)?.price ?? 0]),
    ) as Record<PetSize, number>,
  }));

  const name = shop?.name ?? "Pet Grooming";
  const hours = shop ? `${formatOpenDays(shop.openDays)}, ${formatClock(shop.openTime)} – ${formatClock(shop.closeTime)}` : null;

  return (
    <div className="min-h-dvh bg-surface">
      {/* Cobalt na itaas: headline at ang price board na umaabot pababa */}
      <div className="bg-primary-600 pb-40 sm:pb-48">
        <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <BrandMark name={name} tone="dark" />
          <Link href="/login" className="btn min-h-10 px-3 text-white/85 hover:bg-white/10 hover:text-white">
            Staff login
          </Link>
        </header>

        <section className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 sm:pt-14">
          <h1 className="max-w-3xl font-display text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.02em] text-white sm:text-6xl">
            {shop?.tagline ?? "Grooming na may kasamang ribbon."}
          </h1>
          {shop?.about && <p className="mt-5 max-w-xl text-lg text-white/85">{shop.about}</p>}
          {hours && (
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1.5 text-sm font-semibold text-white">
              <Clock aria-hidden className="size-4" />
              Bukas {hours}
            </p>
          )}
        </section>
      </div>

      <main className="mx-auto -mt-32 max-w-5xl px-4 pb-16 sm:-mt-36 sm:px-6">
        <h2 className="sr-only">Presyo at booking</h2>
        <PriceBoard services={board} bookingPhone={shop?.onlineBooking === false ? (shop.phone ?? null) : undefined} />

        <section className="mt-14 grid gap-10 border-t border-line pt-10 md:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="font-display text-2xl font-semibold">Pagkatapos mong mag-book</h2>
            <p className="mt-3 max-w-prose text-ink-500">
              Makikita ng shop ang booking mo at kukumpirmahin ito bago ang appointment. Kung may allergy o
              ugali ang pet mo na dapat naming malaman (takot sa blower, nangangagat), isulat lang sa notes
              habang nagbu-book.
            </p>
          </div>
          <address className="flex flex-col gap-3 not-italic">
            {shop?.address && (
              <p className="flex gap-3">
                <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-ribbon-600" />
                {shop.address}
              </p>
            )}
            {shop?.phone && (
              <p className="flex gap-3">
                <Phone aria-hidden className="mt-0.5 size-5 shrink-0 text-ribbon-600" />
                <a href={`tel:${shop.phone.replace(/\s/g, "")}`} className="font-semibold hover:underline">
                  {shop.phone}
                </a>
              </p>
            )}
            {shop?.email && (
              <p className="flex gap-3">
                <MessageSquareText aria-hidden className="mt-0.5 size-5 shrink-0 text-ribbon-600" />
                <a href={`mailto:${shop.email}`} className="font-semibold hover:underline">
                  {shop.email}
                </a>
              </p>
            )}
          </address>
        </section>
      </main>

      <footer className="border-t border-line py-6 text-center text-sm text-ink-500">
        © {new Date().getFullYear()} {name}
      </footer>
    </div>
  );
}
