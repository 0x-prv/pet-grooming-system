import { CalendarCheck2, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { db } from "@/lib/db";
import { formatLongDate, formatTime, peso } from "@/lib/format";

export const metadata = { title: "Natanggap ang booking", robots: { index: false } };

export default async function BookingDonePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [shop, a] = await Promise.all([
    db.shopSettings.findUnique({ where: { id: 1 } }),
    db.appointment.findFirst({
      where: { id, source: "ONLINE" },
      include: { pet: { select: { name: true } }, services: { include: { service: { select: { name: true } } } } },
    }),
  ]);
  if (!a) notFound();

  return (
    <main className="mx-auto max-w-lg px-4 py-10 sm:py-16">
      <div className="mb-8 flex justify-center">
        <BrandMark name={shop?.name ?? "Pet Grooming"} />
      </div>
      <div className="panel overflow-hidden">
        <div className="bg-primary-600 px-6 py-8 text-center text-white">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-white/15">
            <CalendarCheck2 aria-hidden className="size-7" />
          </span>
          <h1 className="mt-4 font-display text-3xl font-semibold text-white">Natanggap na namin!</h1>
          <p className="mt-2 text-white/85">Ite-text ka namin para kumpirmahin ang appointment ni {a.pet.name}.</p>
        </div>
        <dl className="grid gap-4 p-6 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-ink-500">Petsa</dt>
            <dd className="font-bold text-ink-900">{formatLongDate(a.startAt)}</dd>
          </div>
          <div>
            <dt className="text-ink-500">Oras</dt>
            <dd className="tabular font-bold text-ink-900">
              {formatTime(a.startAt)} – {formatTime(a.endAt)}
            </dd>
          </div>
          <div>
            <dt className="text-ink-500">Services</dt>
            <dd className="font-bold text-ink-900">{a.services.map((s) => s.service.name).join(", ")}</dd>
          </div>
          <div>
            <dt className="text-ink-500">Tinatayang bayad</dt>
            <dd className="tabular font-bold text-ink-900">{peso(a.totalPrice)}</dd>
          </div>
        </dl>
        <p className="border-t border-line px-6 py-4 text-sm text-ink-500">
          Status: <span className="font-bold text-warning-700">Naghihintay ng kumpirmasyon</span>
          {shop?.phone && (
            <>
              {" "}· May tanong?{" "}
              <a href={`tel:${shop.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 font-bold text-primary-700 hover:underline">
                <Phone aria-hidden className="size-3.5" />
                {shop.phone}
              </a>
            </>
          )}
        </p>
      </div>
      <Link href="/" className="btn-ghost mx-auto mt-6 flex w-fit">
        Bumalik sa homepage
      </Link>
    </main>
  );
}
