"use client";

import { Cat, Check, Clock, Dog, LoaderCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { FormAlert, TextArea, TextField, useFormAction } from "@/components/forms";
import { Calendar, longDateLabel } from "@/components/booking/Calendar";
import { SlotPicker, type Slot } from "@/components/booking/SlotPicker";
import { useDaySlots, useMonthStates } from "@/components/booking/useAvailability";
import { PET_SIZES, SIZE_SHORT, SIZE_WEIGHT, SPECIES, SPECIES_LABELS, type PetSize, type Species } from "@/lib/constants";
import { formatDuration, peso } from "@/lib/format";
import type { FormState } from "@/lib/validation";
import { createOnlineBooking } from "./actions";

export type WizardService = {
  id: string;
  name: string;
  durationMin: number;
  isAddon: boolean;
  prices: Record<PetSize, number>;
};

function Step({ n, title, done, children }: { n: number; title: string; done?: boolean; children: React.ReactNode }) {
  return (
    <section className="panel p-5 sm:p-7" aria-labelledby={`step-${n}`}>
      <h2 id={`step-${n}`} className="mb-5 flex items-center gap-3 font-display text-xl font-semibold">
        <span
          aria-hidden
          className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold ${
            done ? "bg-primary-600 text-white" : "bg-surface-2 text-ink-700"
          }`}
        >
          {done ? <Check className="size-4" strokeWidth={3} /> : n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function BookingWizard({
  services,
  today,
  lastMonth,
  initialSize,
  initialServiceIds,
}: {
  services: WizardService[];
  today: string;
  lastMonth: string;
  initialSize: PetSize | null;
  initialServiceIds: string[];
}) {
  const main = services.filter((s) => !s.isAddon);
  const addons = services.filter((s) => s.isAddon);
  const [state, onSubmit, pending] = useFormAction<FormState>(createOnlineBooking, {});

  const [size, setSize] = useState<PetSize>(initialSize ?? "S");
  const [mainId, setMainId] = useState<string | null>(
    initialServiceIds.find((id) => main.some((s) => s.id === id)) ?? main[0]?.id ?? null,
  );
  const [addonIds, setAddonIds] = useState<string[]>(initialServiceIds.filter((id) => addons.some((s) => s.id === id)));
  const [species, setSpecies] = useState<Species>("DOG");

  const selected = useMemo(() => services.filter((s) => s.id === mainId || addonIds.includes(s.id)), [services, mainId, addonIds]);
  const duration = selected.reduce((sum, s) => sum + s.durationMin, 0);
  const total = selected.reduce((sum, s) => sum + s.prices[size], 0);

  const [month, setMonth] = useState(today.slice(0, 7));
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const { states, loading: monthLoading } = useMonthStates(month, { duration });
  const { slots, loading: slotsLoading } = useDaySlots(day, { duration });

  // Kapag nagbago ang services (tagal), i-reset ang napiling oras
  const [lastDuration, setLastDuration] = useState(duration);
  if (lastDuration !== duration) {
    setLastDuration(duration);
    setSlot(null);
  }

  const toggleAddon = (id: string) => setAddonIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
      <div className="space-y-6">
        <FormAlert state={state} />

        {/* 1. Services */}
        <Step n={1} title="Ano ang kailangan ng pet mo?" done={selected.length > 0}>
          <fieldset>
            <legend className="label">Size ng pet</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PET_SIZES.map((s) => (
                <label
                  key={s}
                  className="flex min-h-14 cursor-pointer flex-col justify-center rounded-xl border-2 border-line px-3 py-2 transition-colors duration-150 hover:border-ink-400 has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-500"
                >
                  <input type="radio" name="size" value={s} checked={size === s} onChange={() => setSize(s)} className="sr-only" />
                  <span className="font-bold text-ink-900">{SIZE_SHORT[s]}</span>
                  <span className="text-xs text-ink-500">{SIZE_WEIGHT[s]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className="label">Service</legend>
            <div className="space-y-1.5">
              {main.map((s) => (
                <ServiceOption key={s.id} type="radio" name="main" checked={mainId === s.id} onChange={() => setMainId(s.id)} service={s} size={size} />
              ))}
            </div>
          </fieldset>

          {addons.length > 0 && (
            <fieldset className="mt-5">
              <legend className="label">
                Add-ons <span className="font-normal text-ink-500">(optional)</span>
              </legend>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {addons.map((s) => (
                  <ServiceOption key={s.id} type="checkbox" checked={addonIds.includes(s.id)} onChange={() => toggleAddon(s.id)} service={s} size={size} />
                ))}
              </div>
            </fieldset>
          )}
          <input type="hidden" name="serviceIds" value={selected.map((s) => s.id).join(",")} />
        </Step>

        {/* 2. Petsa at oras */}
        <Step n={2} title="Kailan?" done={!!slot}>
          {selected.length === 0 ? (
            <p className="text-sm text-ink-500">Pumili muna ng service.</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              <Calendar
                month={month}
                states={states}
                selected={day}
                loading={monthLoading}
                canPrev={month > today.slice(0, 7)}
                canNext={month < lastMonth}
                onMonthChange={(m) => setMonth(m)}
                onSelect={(d) => {
                  setDay(d);
                  setSlot(null);
                }}
              />
              <div>
                <p className="mb-3 font-extrabold text-ink-900" aria-live="polite">
                  {day ? longDateLabel(day) : "Pumili ng araw"}
                </p>
                {day ? (
                  <SlotPicker slots={slots} loading={slotsLoading} selected={slot?.startAt ?? null} onSelect={setSlot} />
                ) : (
                  <p className="text-sm text-ink-500">Ang mga araw na may kulay ay may bakanteng oras para sa {formatDuration(duration)} na grooming.</p>
                )}
                {state.errors?.startAt && (
                  <p role="alert" className="mt-3 text-sm font-semibold text-danger-700">
                    {state.errors.startAt}
                  </p>
                )}
              </div>
            </div>
          )}
          <input type="hidden" name="startAt" value={slot?.startAt ?? ""} />
        </Step>

        {/* 3. Detalye */}
        <Step n={3} title="Detalye mo at ng pet">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="name" label="Pangalan mo" state={state} autoComplete="name" />
            <TextField name="phone" label="Mobile number" type="tel" inputMode="tel" state={state} autoComplete="tel" placeholder="0917 123 4567" hint="Dito ka namin ite-text para kumpirmahin" />
            <div className="sm:col-span-2">
              <TextField name="email" label="Email" type="email" state={state} optional autoComplete="email" />
            </div>
            <TextField name="petName" label="Pangalan ng pet" state={state} autoComplete="off" />
            <fieldset>
              <legend className="label">Aso o pusa?</legend>
              <div className="grid grid-cols-2 gap-2">
                {SPECIES.map((s) => {
                  const Icon = s === "CAT" ? Cat : Dog;
                  return (
                    <label
                      key={s}
                      className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-line px-3 font-bold text-ink-700 hover:border-ink-400 has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50 has-[:checked]:text-ink-900 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-500"
                    >
                      <input type="radio" name="species" value={s} checked={species === s} onChange={() => setSpecies(s)} className="sr-only" />
                      <Icon aria-hidden className="size-5" />
                      {SPECIES_LABELS[s]}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div className="sm:col-span-2">
              <TextField name="breed" label="Breed" state={state} optional placeholder={species === "DOG" ? "hal. Shih Tzu" : "hal. Persian"} />
            </div>
            <div className="sm:col-span-2">
              <TextArea name="notes" label="Paalala para sa groomer" state={state} optional placeholder="Allergies, ugali (takot sa blower, nangangagat), o kahit anong dapat naming malaman" />
            </div>
          </div>
          {/* Honeypot laban sa spam bots */}
          <div aria-hidden className="absolute -left-[9999px]">
            <label>
              Website
              <input type="text" name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
        </Step>
      </div>

      {/* Buod */}
      <aside className="panel p-5 lg:sticky lg:top-6">
        <h2 className="font-extrabold">Buod ng booking</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div>
            <dt className="text-ink-500">Services ({SIZE_SHORT[size]})</dt>
            <dd className="mt-1 space-y-1">
              {selected.length === 0 && <span className="text-ink-500">Wala pa</span>}
              {selected.map((s) => (
                <span key={s.id} className="flex justify-between gap-3 font-semibold text-ink-900">
                  <span>{s.name}</span>
                  <span className="tabular">{peso(s.prices[size])}</span>
                </span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="text-ink-500">Petsa at oras</dt>
            <dd className="mt-1 font-semibold text-ink-900">
              {slot && day ? `${longDateLabel(day)}, ${new Date(slot.startAt).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" })}` : "Wala pa"}
            </dd>
          </div>
        </dl>
        <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
          <span className="flex items-center gap-1.5 text-sm text-ink-500">
            <Clock aria-hidden className="size-4" />
            {duration ? formatDuration(duration) : "—"}
          </span>
          <span className="tabular font-display text-2xl font-semibold text-ink-900">{peso(total)}</span>
        </div>
        <button type="submit" disabled={pending || !slot || selected.length === 0} className="btn-primary mt-4 min-h-12 w-full text-base">
          {pending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
          {pending ? "Sine-send…" : "I-book ang appointment"}
        </button>
        <p className="mt-3 text-xs text-ink-500">
          Babayaran sa shop pagkatapos ng grooming. Kukumpirmahin muna ng shop ang booking mo.
        </p>
      </aside>
    </form>
  );
}

function ServiceOption({
  type,
  name,
  checked,
  onChange,
  service,
  size,
}: {
  type: "radio" | "checkbox";
  name?: string;
  checked: boolean;
  onChange: () => void;
  service: WizardService;
  size: PetSize;
}) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 transition-colors duration-150 hover:bg-surface-2 has-[:checked]:bg-primary-50 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-primary-500">
      <input type={type} name={name} checked={checked} onChange={onChange} className="sr-only" />
      <span
        aria-hidden
        className={`grid size-5 shrink-0 place-items-center border-2 ${type === "radio" ? "rounded-full" : "rounded-md"} ${
          checked ? "border-primary-600 bg-primary-600 text-white" : "border-ink-400"
        }`}
      >
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-ink-900">{service.name}</span>
        <span className="block text-xs text-ink-500">{formatDuration(service.durationMin)}</span>
      </span>
      <span className="tabular font-bold text-ink-900">{peso(service.prices[size])}</span>
    </label>
  );
}

