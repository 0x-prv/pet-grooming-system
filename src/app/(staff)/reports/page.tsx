import { Download } from "lucide-react";
import Link from "next/link";
import { BarList } from "@/components/charts/BarList";
import { ColumnChart } from "@/components/charts/ColumnChart";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { dayStart } from "@/lib/availability";
import { PAYMENT_LABELS, PAYMENT_METHODS } from "@/lib/constants";
import { formatDuration, formatShortDate, peso } from "@/lib/format";
import { rolesFor } from "@/lib/nav";
import { PRESETS, getReport, parsePeriod } from "@/lib/reports";

export const metadata = { title: "Reports" };

const SOURCE_LABELS: Record<string, string> = { ONLINE: "Online booking", STAFF: "Counter / tawag", WALK_IN: "Walk-in" };
const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "—");

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ p?: string; from?: string; to?: string }> }) {
  await requireUser(rolesFor("/reports"));
  const q = await searchParams;
  const period = parsePeriod(q);
  const r = await getReport(period);
  const range = `${formatShortDate(dayStart(period.from))} – ${formatShortDate(dayStart(period.to))}`;
  const csv = `/api/reports/payments?from=${period.from}&to=${period.to}`;
  const bookedTotal = r.sources.reduce((s, x) => s + x.count, 0);

  return (
    <>
      <PageHeader
        title="Reports"
        description={range}
        actions={
          <a href={csv} className="btn-secondary" download>
            <Download aria-hidden className="size-4" />
            I-download ang CSV
          </a>
        }
      />

      {/* Panahon: isang hanay ng filters sa itaas ng lahat */}
      <div className="mb-6 flex flex-wrap items-end gap-x-4 gap-y-3">
        <nav aria-label="Panahon" className="flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const active = period.preset === p.id;
            return (
              <Link
                key={p.id}
                href={p.id === "month" ? "/reports" : `/reports?p=${p.id}`}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-bold transition-colors duration-150 ${
                  active ? "border-ink-900 bg-ink-900 text-white" : "border-line bg-surface text-ink-700 hover:border-ink-400"
                }`}
              >
                {p.label}
              </Link>
            );
          })}
        </nav>
        <form action="/reports" className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="from" className="label">
              Mula
            </label>
            <input id="from" name="from" type="date" defaultValue={period.from} className="input w-auto" required />
          </div>
          <div>
            <label htmlFor="to" className="label">
              Hanggang
            </label>
            <input id="to" name="to" type="date" defaultValue={period.to} className="input w-auto" required />
          </div>
          <button type="submit" className="btn-secondary">
            Ipakita
          </button>
        </form>
      </div>

      {/* Buod: isang hanay ng numero */}
      <dl className="panel mb-6 grid grid-cols-2 divide-line sm:grid-cols-3 lg:grid-cols-6 lg:divide-x [&>div]:px-5 [&>div]:py-4">
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-sm text-ink-500">Kita</dt>
          <dd className="tabular text-2xl font-extrabold text-ink-900">{peso(r.revenue)}</dd>
          <dd className="text-xs text-ink-500">{r.discounts > 0 ? `${peso(r.discounts)} discount` : "walang discount"}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-500">Bayad</dt>
          <dd className="tabular text-lg font-extrabold text-ink-900">{r.paymentCount}</dd>
          <dd className="text-xs text-ink-500">avg {peso(r.avgTicket)}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-500">Na-groom</dt>
          <dd className="tabular text-lg font-extrabold text-ink-900">{r.groomed}</dd>
          <dd className="text-xs text-ink-500">pets</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-500">No-show</dt>
          <dd className="tabular text-lg font-extrabold text-ink-900">{pct(r.noShows, r.due)}</dd>
          <dd className="text-xs text-ink-500">
            {r.noShows} sa {r.due} booking
          </dd>
        </div>
        <div>
          <dt className="text-sm text-ink-500">Cancelled</dt>
          <dd className="tabular text-lg font-extrabold text-ink-900">{r.cancelled}</dd>
          <dd className="text-xs text-ink-500">booking</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-500">Bagong customer</dt>
          <dd className="tabular text-lg font-extrabold text-ink-900">{r.newCustomers}</dd>
          <dd className="text-xs text-ink-500">na-register</dd>
        </div>
      </dl>

      <section aria-labelledby="rev-heading" className="panel mb-6 p-5 sm:p-6">
        <h2 id="rev-heading" className="mb-5 font-extrabold">
          Kita bawat {r.monthly ? "buwan" : "araw"}
        </h2>
        <ColumnChart data={r.buckets} caption={`Kita bawat ${r.monthly ? "buwan" : "araw"}, ${range}`} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="svc-heading" className="panel overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 id="svc-heading" className="font-extrabold">
              Services
            </h2>
            <p className="text-sm text-ink-500">Kita bago ang discount, mula sa mga bayad sa panahong ito</p>
          </div>
          <BarList
            empty="Wala pang bayad sa panahong ito."
            items={r.services.map((s) => ({
              key: s.name,
              label: s.name,
              value: s.amount,
              display: peso(s.amount),
              sub: `${s.count}×`,
            }))}
          />
        </section>

        <section aria-labelledby="groomer-heading" className="panel overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 id="groomer-heading" className="font-extrabold">
              Groomers
            </h2>
            <p className="text-sm text-ink-500">Pets na natapos, kita, at aktwal na tagal kumpara sa tantiya</p>
          </div>
          {r.groomers.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-ink-500">Wala pang natapos na grooming sa panahong ito.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="tabular w-full text-left text-sm">
                <thead className="text-ink-500">
                  <tr className="border-b border-line">
                    <th scope="col" className="px-5 py-2.5 font-semibold">Groomer</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-semibold">Pets</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-semibold">Kita</th>
                    <th scope="col" className="px-5 py-2.5 text-right font-semibold">Avg na tagal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {r.groomers.map((g) => {
                    const slow = g.avgActual != null && g.avgPlanned != null && g.avgActual > g.avgPlanned * 1.15;
                    return (
                      <tr key={g.name}>
                        <th scope="row" className="px-5 py-3 font-bold text-ink-900">{g.name.split(" ")[0]}</th>
                        <td className="px-3 py-3 text-right">{g.pets}</td>
                        <td className="px-3 py-3 text-right font-semibold">{peso(g.revenue)}</td>
                        <td className="px-5 py-3 text-right">
                          {g.avgActual != null ? (
                            <>
                              <span className={`whitespace-nowrap ${slow ? "font-bold text-warning-700" : "font-semibold"}`}>{formatDuration(g.avgActual)}</span>
                              <span className="block text-xs whitespace-nowrap text-ink-500">tantiya {formatDuration(g.avgPlanned ?? 0)}</span>
                            </>
                          ) : (
                            <span className="text-ink-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="method-heading" className="panel overflow-hidden">
          <h2 id="method-heading" className="border-b border-line px-5 py-4 font-extrabold">
            Paraan ng bayad
          </h2>
          <BarList
            empty="Wala pang bayad sa panahong ito."
            items={PAYMENT_METHODS.map((m) => {
              const row = r.methods.get(m) ?? { count: 0, amount: 0 };
              return { key: m, label: PAYMENT_LABELS[m], value: row.amount, display: peso(row.amount), sub: `${row.count} bayad` };
            }).filter(() => r.paymentCount > 0)}
          />
        </section>

        <section aria-labelledby="source-heading" className="panel overflow-hidden">
          <h2 id="source-heading" className="border-b border-line px-5 py-4 font-extrabold">
            Saan galing ang booking
          </h2>
          <BarList
            empty="Walang booking sa panahong ito."
            items={r.sources
              .filter(() => bookedTotal > 0)
              .map((s) => ({
                key: s.source,
                label: SOURCE_LABELS[s.source],
                value: s.count,
                display: String(s.count),
                sub: pct(s.count, bookedTotal),
              }))}
          />
        </section>
      </div>
    </>
  );
}
