import { peso } from "@/lib/format";

type Datum = { key: string; label: string; amount: number; count: number };

/** Bilugang max para sa axis (1, 2, 2.5, 5 × 10^n) at 4 na linya */
function niceTicks(max: number) {
  if (max <= 0) return { top: 1000, ticks: [0, 250, 500, 750, 1000] };
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const top = step * 4;
  return { top, ticks: [0, 1, 2, 3, 4].map((i) => i * step) };
}

const short = (n: number) => (n >= 1000 ? `₱${(n / 1000).toLocaleString("en-PH", { maximumFractionDigits: 1 })}k` : `₱${n}`);

/**
 * Column chart (isang serye, isang kulay). HTML/CSS para malinaw sa kahit anong lapad.
 * May tooltip sa hover at keyboard focus, at table view para sa screen readers.
 */
export function ColumnChart({ data, caption }: { data: Datum[]; caption: string }) {
  const max = Math.max(0, ...data.map((d) => d.amount));
  const { top, ticks } = niceTicks(max);
  const every = Math.ceil(data.length / 8); // ilang label sa ibaba ang ipapakita

  return (
    <figure className="pt-2">
      <div className="flex gap-2">
        {/* Y axis */}
        <div aria-hidden className="relative h-56 w-12 shrink-0">
          {ticks.map((t) => (
            <span
              key={t}
              className="tabular absolute right-0 -translate-y-1/2 text-xs text-ink-500"
              style={{ top: `${100 - (t / top) * 100}%` }}
            >
              {short(t)}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-56">
            {/* Gridlines */}
            {ticks.map((t) => (
              <span
                key={t}
                aria-hidden
                className={`absolute right-0 left-0 border-t ${t === 0 ? "border-ink-400" : "border-dashed border-line"}`}
                style={{ top: `${100 - (t / top) * 100}%` }}
              />
            ))}
            {/* Mga column */}
            <ol className="absolute inset-0 flex items-end gap-[2px]" aria-label={caption}>
              {data.map((d, i) => {
                const h = (d.amount / top) * 100;
                const tipLeft = i < data.length / 2;
                return (
                  <li
                    key={d.key}
                    tabIndex={0}
                    aria-label={`${d.label}: ${peso(d.amount)}, ${d.count} bayad`}
                    className="group relative flex h-full min-w-0 flex-1 items-end justify-center outline-none"
                  >
                    <span
                      className="w-full max-w-7 rounded-t-[4px] bg-primary-600 transition-colors duration-150 group-hover:bg-primary-700 group-focus-visible:bg-primary-700 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-primary-500"
                      style={{ height: `${h}%` }}
                    />
                    {/* Tooltip */}
                    <span
                      role="presentation"
                      className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-lg bg-ink-900 px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg group-hover:block group-focus-visible:block ${
                        tipLeft ? "left-0" : "right-0"
                      }`}
                      style={{ bottom: `calc(${Math.min(h, 85)}% + 4px)` }}
                    >
                      <span className="block font-bold">{d.label}</span>
                      <span className="tabular block">
                        {peso(d.amount)} · {d.count} bayad
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          {/* X axis */}
          <div aria-hidden className="mt-1.5 flex gap-[2px]">
            {data.map((d, i) => (
              <span key={d.key} className="min-w-0 flex-1 overflow-visible text-center text-xs whitespace-nowrap text-ink-500">
                {/* Sa maliit na screen, kalahati lang ng labels para hindi magbanggaan */}
                {i % every === 0 && !(every > 1 && i >= data.length - Math.ceil(every / 2)) && <span className={(i / every) % 2 === 1 ? "hidden sm:inline" : ""}>{d.label}</span>}
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-bold text-primary-700 hover:underline">
          Tingnan bilang table
        </summary>
        <div className="mt-2 max-h-72 overflow-auto rounded-xl border border-line">
          <table className="tabular w-full text-left">
            <caption className="sr-only">{caption}</caption>
            <thead className="sticky top-0 bg-surface-2 text-ink-500">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">Petsa</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Bayad</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Kita</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((d) => (
                <tr key={d.key}>
                  <th scope="row" className="px-3 py-1.5 font-normal">{d.label}</th>
                  <td className="px-3 py-1.5 text-right">{d.count}</td>
                  <td className="px-3 py-1.5 text-right font-semibold">{peso(d.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
