import { CheckCircle2, Hammer } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { STATUS_LABELS, STATUS_STYLES, type AppointmentStatus } from "@/lib/constants";

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-[-0.01em]">{title}</h1>
        {description && <p className="mt-1 text-ink-500">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = status as AppointmentStatus;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ring-1 ring-inset ${STATUS_STYLES[s] ?? STATUS_STYLES.PENDING}`}
    >
      {STATUS_LABELS[s] ?? status}
    </span>
  );
}

export function ComingSoon({ step, features }: { step: string; features: string[] }) {
  return (
    <div className="panel flex flex-col gap-5 p-6 sm:flex-row sm:p-8">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-600">
        <Hammer aria-hidden className="size-6" />
      </span>
      <div>
        <h2 className="text-lg font-extrabold">Ginagawa pa ang page na ito ({step})</h2>
        <p className="mt-1 text-ink-500">Kapag tapos na, magagawa mo rito ang:</p>
        <ul className="mt-3 space-y-1.5">
          {features.map((f) => (
            <li key={f} className="flex gap-2.5">
              <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-ribbon-500" />
              {f}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3 text-sm">
      <ol className="flex flex-wrap items-center gap-1.5 text-ink-500">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {item.href ? (
              <Link href={item.href} className="font-semibold hover:text-ink-900 hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink-700">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SavedNotice({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="status" className="mb-6 flex items-center gap-2.5 rounded-xl border border-success-600/20 bg-success-50 px-4 py-3 text-sm font-semibold text-success-700">
      <CheckCircle2 aria-hidden className="size-5 shrink-0" />
      {message}
    </p>
  );
}
