/** Pahalang na bars (isang kulay): pangalan at halaga sa text, bar sa ilalim */
export function BarList({
  items,
  empty,
}: {
  items: { key: string; label: string; value: number; display: string; sub?: string }[];
  empty: string;
}) {
  if (items.length === 0) return <p className="px-5 py-8 text-center text-sm text-ink-500">{empty}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="space-y-3.5 px-5 py-4">
      {items.map((i) => (
        <li key={i.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-semibold text-ink-900">{i.label}</span>
            <span className="tabular shrink-0 font-bold text-ink-900">
              {i.display}
              {i.sub && <span className="ml-1.5 font-normal text-ink-500">{i.sub}</span>}
            </span>
          </div>
          <div aria-hidden className="mt-1.5 h-2 rounded-full bg-surface-2">
            <div className="h-2 rounded-full bg-primary-600" style={{ width: `${Math.max((i.value / max) * 100, i.value > 0 ? 2 : 0)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
