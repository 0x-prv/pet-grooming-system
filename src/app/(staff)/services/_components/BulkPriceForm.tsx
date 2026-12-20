"use client";

import Link from "next/link";
import { FormAlert, SubmitButton, useFormAction } from "@/components/forms";
import { PET_SIZES, SIZE_SHORT, type PetSize } from "@/lib/constants";
import type { FormState } from "@/lib/validation";
import { PriceInput } from "./PriceInput";

type Row = { id: string; name: string; isAddon: boolean; active: boolean; prices: Record<PetSize, number | null> };

export function BulkPriceForm({ action, rows }: { action: (p: FormState, fd: FormData) => Promise<FormState>; rows: Row[] }) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});

  const group = (title: string, items: Row[]) =>
    items.length > 0 && (
      <div>
        <div className="hidden grid-cols-[1fr_repeat(4,7rem)] gap-3 px-5 pt-4 pb-2 text-xs font-bold text-ink-500 md:grid">
          <span className="text-sm font-extrabold text-ink-900">{title}</span>
          {PET_SIZES.map((s) => (
            <span key={s} className="text-right">
              {SIZE_SHORT[s]}
            </span>
          ))}
        </div>
        <p className="px-5 pt-4 pb-1 text-sm font-extrabold text-ink-900 md:hidden">{title}</p>
        <ul className="divide-y divide-line">
          {items.map((r) => (
            <li key={r.id} className="grid gap-3 px-5 py-3 md:grid-cols-[1fr_repeat(4,7rem)] md:items-start">
              <p className={`pt-2 font-bold ${r.active ? "text-ink-900" : "text-ink-500"}`}>
                {r.name}
                {!r.active && <span className="ml-2 text-xs font-semibold">(hindi aktibo)</span>}
              </p>
              <div className="grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-4 md:contents">
                {PET_SIZES.map((size) => {
                  const name = `p_${r.id}_${size}`;
                  return (
                    <div key={size}>
                      <span aria-hidden className="mb-1 block text-xs font-bold text-ink-500 md:hidden">
                        {SIZE_SHORT[size]}
                      </span>
                      <PriceInput
                        name={name}
                        srLabel={`${r.name}, ${SIZE_SHORT[size]}`}
                        defaultValue={state.values?.[name] ?? (r.prices[size] != null ? String(r.prices[size]) : "")}
                        error={state.errors?.[name]}
                      />
                    </div>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormAlert state={state} />
      <div className="panel overflow-hidden pb-2">
        {group("Services", rows.filter((r) => !r.isAddon))}
        {group("Add-ons", rows.filter((r) => r.isAddon))}
      </div>
      <div className="sticky bottom-0 -mx-4 flex flex-wrap gap-2 border-t border-line bg-ground/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:px-4">
        <SubmitButton pending={pending} pendingText="Sine-save…">
          I-save lahat ng presyo
        </SubmitButton>
        <Link href="/services" className="btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
