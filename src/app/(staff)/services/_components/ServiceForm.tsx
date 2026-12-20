"use client";

import Link from "next/link";
import { FormAlert, SubmitButton, TextArea, TextField, useFormAction } from "@/components/forms";
import { PET_SIZES, SIZE_SHORT, SIZE_WEIGHT, type PetSize } from "@/lib/constants";
import type { FormState } from "@/lib/validation";
import { PriceInput } from "./PriceInput";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

export type ServiceDefaults = {
  name?: string;
  description?: string | null;
  durationMin?: number;
  isAddon?: boolean;
  active?: boolean;
  prices?: Partial<Record<PetSize, number>>;
};

const DURATIONS = [15, 30, 45, 60, 90, 120, 150, 180];

export function ServiceForm({ action, service = {}, submitLabel }: { action: Action; service?: ServiceDefaults; submitLabel: string }) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});
  const v = state.values;
  const isAddon = v ? v.type === "addon" : (service.isAddon ?? false);
  const active = v ? v.active === "on" : (service.active ?? true);

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormAlert state={state} />

      <section className="panel space-y-5 p-5 sm:p-7">
        <h2 className="text-lg font-extrabold">Detalye</h2>
        <TextField name="name" label="Pangalan ng service" state={state} defaultValue={service.name} autoComplete="off" />
        <TextArea
          name="description"
          label="Maikling paliwanag"
          state={state}
          defaultValue={service.description}
          optional
          rows={2}
          hint="Lalabas sa price board ng homepage. Hal. “Ligo, blow dry, cologne”"
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            name="durationMin"
            label="Tagal (minuto)"
            type="number"
            min={5}
            max={480}
            step={5}
            inputMode="numeric"
            list="durations"
            state={state}
            defaultValue={service.durationMin}
            hint="Ginagamit sa booking calendar para malaman kung kailan libre ang groomer"
          />
          <datalist id="durations">
            {DURATIONS.map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>

          <fieldset>
            <legend className="label">Uri</legend>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { value: "main", label: "Service", hint: "Isa ang pipiliin" },
                { value: "addon", label: "Add-on", hint: "Dagdag, optional" },
              ].map((o) => (
                <label
                  key={o.value}
                  className="flex min-h-14 cursor-pointer flex-col justify-center rounded-xl border-2 border-line px-3.5 py-2 transition-colors duration-150 hover:border-ink-400 has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-500"
                >
                  <input type="radio" name="type" value={o.value} defaultChecked={(o.value === "addon") === isAddon} className="sr-only" />
                  <span className="font-bold text-ink-900">{o.label}</span>
                  <span className="text-sm text-ink-500">{o.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 hover:bg-surface-2">
          <input type="checkbox" name="active" defaultChecked={active} className="mt-0.5 size-5 accent-primary-600" />
          <span>
            <span className="block font-bold text-ink-900">Aktibo</span>
            <span className="block text-sm text-ink-500">
              Kapag naka-uncheck, hindi ito lalabas sa homepage at sa booking. Mananatili ito sa history.
            </span>
          </span>
        </label>
      </section>

      <section className="panel p-5 sm:p-7">
        <h2 className="text-lg font-extrabold">Presyo bawat size</h2>
        <p className="mt-0.5 text-sm text-ink-500">Buong peso, walang sentimo.</p>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {PET_SIZES.map((size) => {
            const name = `price_${size}`;
            return (
              <div key={size}>
                <PriceInput
                  name={name}
                  label={SIZE_SHORT[size]}
                  defaultValue={v?.[name] ?? (service.prices?.[size] != null ? String(service.prices[size]) : "")}
                  error={state.errors?.[name]}
                />
                <p className="mt-1 text-xs text-ink-500">{SIZE_WEIGHT[size]}</p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={pending} pendingText="Sine-save…">
          {submitLabel}
        </SubmitButton>
        <Link href="/services" className="btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
