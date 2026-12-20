import Link from "next/link";
import { db } from "@/lib/db";
import { peso } from "@/lib/format";

// Laging kunin ang pinakabagong services at presyo mula sa database
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [shop, services] = await Promise.all([
    db.shopSettings.findUnique({ where: { id: 1 } }),
    db.service.findMany({
      where: { active: true, isAddon: false },
      orderBy: { sortOrder: "asc" },
      include: { prices: true },
    }),
  ]);

  return (
    <main className="min-h-screen bg-brand-50">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
        <span className="font-semibold text-slate-900">🐾 {shop?.name}</span>
        <Link href="/login" className="text-sm text-slate-600 hover:text-slate-900">Staff login</Link>
      </header>

      <section className="mx-auto max-w-5xl px-4 pb-12 pt-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">Gawing fresh at happy ang fur baby mo</h1>
        <p className="mx-auto mt-4 max-w-xl text-slate-600">
          Mag-book ng grooming online. Pumili ng service, petsa, at oras na available.
        </p>
        <Link href="/book" className="btn-primary mt-8 inline-flex px-6 py-3 text-base">Mag-book ng appointment</Link>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-16">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Mga Services</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => {
            const min = Math.min(...s.prices.map((p) => p.price));
            return (
              <div key={s.id} className="card p-5">
                <h3 className="font-semibold text-slate-900">{s.name}</h3>
                <p className="mt-1 text-sm text-slate-500">{s.description}</p>
                <p className="mt-3 text-sm text-slate-700">
                  Mula <span className="font-semibold">{peso(min)}</span> · ~{s.durationMin} mins
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-brand-100 py-6 text-center text-sm text-slate-500">
        {shop?.address} {shop?.phone && `· ${shop.phone}`}
      </footer>
    </main>
  );
}
