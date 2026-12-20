"use client";

import { AlertTriangle, Cat, Check, Clock, Dog, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Calendar, longDateLabel } from "@/components/booking/Calendar";
import { SlotPicker, type Slot } from "@/components/booking/SlotPicker";
import { useDaySlots, useMonthStates } from "@/components/booking/useAvailability";
import { FormAlert, SubmitButton, useFormAction } from "@/components/forms";
import { SIZE_SHORT, type PetSize } from "@/lib/constants";
import { formatDuration, peso } from "@/lib/format";
import type { FormState } from "@/lib/validation";
import { CustomerPicker, type PickerCustomer } from "./CustomerPicker";

export type EditorService = {
  id: string;
  name: string;
  durationMin: number;
  isAddon: boolean;
  active: boolean;
  prices: Record<PetSize, number>;
};

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

const manilaTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });
const manilaYmd = (iso: string) => new Date(new Date(iso).getTime() + 8 * 3600_000).toISOString().slice(0, 10);

export function AppointmentEditor({
  action,
  services,
  groomers,
  today,
  submitLabel,
  lockCustomer,
  initial,
  excludeId,
  keepUnassigned,
  walkIn,
}: {
  action: Action;
  services: EditorService[];
  groomers: { id: string; name: string }[];
  today: string;
  submitLabel: string;
  /** Edit mode: hindi na mapapalitan ang customer */
  lockCustomer?: boolean;
  initial: {
    customer: PickerCustomer | null;
    petId?: string;
    serviceIds?: string[];
    groomerId?: string | null;
    startAt?: string;
    notes?: string | null;
    date?: string;
  };
  excludeId?: string;
  /** Pending online booking: puwedeng walang groomer */
  keepUnassigned?: boolean;
  /** Walk-in: ngayong araw lang, diretso sa check-in */
  walkIn?: boolean;
}) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});

  const [customer, setCustomer] = useState<PickerCustomer | null>(initial.customer);
  const [petId, setPetId] = useState<string | null>(
    initial.petId ?? (initial.customer?.pets.length === 1 ? initial.customer.pets[0].id : null),
  );
  const pet = customer?.pets.find((p) => p.id === petId) ?? null;
  const size = (pet?.size ?? "S") as PetSize;

  const [serviceIds, setServiceIds] = useState<string[]>(initial.serviceIds ?? []);
  const [groomerId, setGroomerId] = useState<string>(initial.groomerId ?? "");

  const selected = useMemo(() => services.filter((s) => serviceIds.includes(s.id)), [services, serviceIds]);
  const duration = selected.reduce((s, x) => s + x.durationMin, 0);
  const total = selected.reduce((s, x) => s + x.prices[size], 0);

  const startDay = initial.startAt ? manilaYmd(initial.startAt) : (initial.date ?? null);
  const [month, setMonth] = useState((startDay ?? today).slice(0, 7));
  const [day, setDay] = useState<string | null>(walkIn ? today : startDay && startDay >= today ? startDay : null);
  const [slot, setSlot] = useState<Slot | null>(
    initial.startAt ? { time: "", startAt: new Date(initial.startAt).toISOString(), groomerIds: [] } : null,
  );

  const { states, loading: monthLoading } = useMonthStates(month, { duration, staff: true });
  const { slots, loading: slotsLoading } = useDaySlots(day, { duration, staff: true, groomerId: groomerId || undefined, excludeId });

  // Kapag nagbago ang tagal o groomer, siguraduhing nasa listahan pa rin ang napiling oras
  const initialIso = initial.startAt ? new Date(initial.startAt).toISOString() : null;
  const slotStillValid =
    !slot || !slots || slot.startAt === initialIso || slots.some((s) => s.startAt === slot.startAt);
  const effectiveSlot = slotStillValid ? slot : null;

  const toggle = (id: string) => setServiceIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  const visible = services.filter((s) => s.active || serviceIds.includes(s.id));

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 xl:grid-cols-[1fr_19rem] xl:items-start">
      {walkIn && <input type="hidden" name="walkin" value="1" />}
      <div className="space-y-6">
        <FormAlert state={state} />

        <Section title="Customer at pet">
          {lockCustomer && customer ? (
            <div className="rounded-xl bg-surface-2 px-4 py-3">
              <p className="font-bold text-ink-900">{customer.name}</p>
            </div>
          ) : (
            <CustomerPicker
              value={customer}
              onChange={(c) => {
                setCustomer(c);
                setPetId(c?.pets.length === 1 ? c.pets[0].id : null);
              }}
              error={!customer ? state.errors?.petId : undefined}
            />
          )}

          {customer && (
            <fieldset className="mt-4">
              <legend className="label">Pet</legend>
              {customer.pets.length === 0 ? (
                <p className="text-sm text-ink-500">
                  Wala pang pet si {customer.name}.{" "}
                  <Link href={`/customers/${customer.id}/pets/new`} className="font-bold text-primary-700 hover:underline">
                    Magdagdag ng pet
                  </Link>
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {customer.pets.map((p) => {
                    const Icon = p.species === "CAT" ? Cat : Dog;
                    return (
                      <label
                        key={p.id}
                        className={`flex min-h-12 items-center gap-3 rounded-xl border-2 px-3.5 py-2 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-500 ${
                          lockCustomer ? "" : "cursor-pointer hover:border-ink-400"
                        } ${petId === p.id ? "border-primary-600 bg-primary-50" : "border-line"} ${lockCustomer && petId !== p.id ? "hidden" : ""}`}
                      >
                        <input
                          type="radio"
                          name="petPick"
                          checked={petId === p.id}
                          disabled={lockCustomer}
                          onChange={() => setPetId(p.id)}
                          className="sr-only"
                        />
                        <Icon aria-hidden className="size-5 text-primary-600" />
                        <span>
                          <span className="block font-bold text-ink-900">{p.name}</span>
                          <span className="block text-sm text-ink-500">Size: {SIZE_SHORT[p.size as PetSize]}</span>
                        </span>
                      </label>
                    );
                  })}
                  {!lockCustomer && (
                    <Link
                      href={`/customers/${customer.id}/pets/new`}
                      className="flex min-h-12 items-center gap-2 rounded-xl border-2 border-dashed border-line px-3.5 text-sm font-bold text-ink-500 hover:border-ink-400 hover:text-ink-900"
                    >
                      <Plus aria-hidden className="size-4" />
                      Bagong pet
                    </Link>
                  )}
                </div>
              )}
              {customer && state.errors?.petId && (
                <p className="mt-1.5 text-sm font-semibold text-danger-700">{state.errors.petId}</p>
              )}
            </fieldset>
          )}
          {pet?.notes && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-warning-50 px-3 py-2 text-sm font-semibold text-warning-700">
              <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
              {pet.notes}
            </p>
          )}
          <input type="hidden" name="petId" value={petId ?? ""} />
        </Section>

        <Section title={`Services${pet ? ` (presyo para sa ${SIZE_SHORT[size]})` : ""}`}>
          {[
            { title: "Services", items: visible.filter((s) => !s.isAddon) },
            { title: "Add-ons", items: visible.filter((s) => s.isAddon) },
          ].map((g) => (
            <fieldset key={g.title} className="mb-4 last:mb-0">
              <legend className="mb-2 text-sm font-bold text-ink-500">{g.title}</legend>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {g.items.map((s) => {
                  const on = serviceIds.includes(s.id);
                  return (
                    <label
                      key={s.id}
                      className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 transition-colors duration-150 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-primary-500 ${
                        on ? "bg-primary-50" : "hover:bg-surface-2"
                      }`}
                    >
                      <input type="checkbox" checked={on} onChange={() => toggle(s.id)} className="sr-only" />
                      <span
                        aria-hidden
                        className={`grid size-5 shrink-0 place-items-center rounded-md border-2 ${
                          on ? "border-primary-600 bg-primary-600 text-white" : "border-ink-400"
                        }`}
                      >
                        {on && <Check className="size-3.5" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold text-ink-900">
                          {s.name}
                          {!s.active && <span className="ml-1 text-xs font-semibold text-ink-500">(hindi aktibo)</span>}
                        </span>
                        <span className="block text-xs text-ink-500">{formatDuration(s.durationMin)}</span>
                      </span>
                      <span className="tabular font-bold text-ink-900">{peso(s.prices[size])}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
          {state.errors?.serviceIds && <p className="text-sm font-semibold text-danger-700">{state.errors.serviceIds}</p>}
          <input type="hidden" name="serviceIds" value={serviceIds.join(",")} />
        </Section>

        <Section title={walkIn ? "Groomer at oras" : "Groomer, petsa at oras"}>
          <div className="mb-5 sm:max-w-xs">
            <label htmlFor="groomerId" className="label">
              Groomer
            </label>
            <select
              id="groomerId"
              name="groomerId"
              value={groomerId}
              onChange={(e) => setGroomerId(e.currentTarget.value)}
              className="input"
            >
              <option value="">{keepUnassigned ? "Wala pa (i-assign pag-approve)" : "Kahit sino na libre"}</option>
              {groomers.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {duration === 0 ? (
            <p className="text-sm text-ink-500">Pumili muna ng service para makita ang mga bakanteng oras.</p>
          ) : (
            walkIn ? (
              <div>
                <p className="mb-3 font-extrabold text-ink-900">Ngayong araw, {longDateLabel(today)}</p>
                <SlotPicker
                  slots={slots}
                  loading={slotsLoading}
                  selected={effectiveSlot?.startAt ?? null}
                  onSelect={setSlot}
                  emptyText="Wala nang bakanteng oras ngayong araw para sa services na ito."
                />
              </div>
            ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <Calendar
                month={month}
                states={states}
                selected={day}
                loading={monthLoading}
                canPrev={month > today.slice(0, 7)}
                canNext
                onMonthChange={setMonth}
                onSelect={(d) => {
                  setDay(d);
                  setSlot(null);
                }}
              />
              <div>
                <p className="mb-3 font-extrabold text-ink-900" aria-live="polite">
                  {day ? longDateLabel(day) : "Pumili ng araw"}
                </p>
                {day && (
                  <SlotPicker
                    slots={slots}
                    loading={slotsLoading}
                    selected={effectiveSlot?.startAt ?? null}
                    onSelect={setSlot}
                    emptyText={
                      groomerId
                        ? "Wala nang bakanteng oras ang groomer na ito sa araw na ito. Subukan ang ibang groomer o araw."
                        : "Wala nang bakanteng oras sa araw na ito."
                    }
                  />
                )}
              </div>
            </div>
            )
          )}
          {state.errors?.startAt && (
            <p role="alert" className="mt-3 text-sm font-semibold text-danger-700">
              {state.errors.startAt}
            </p>
          )}
          <input type="hidden" name="startAt" value={effectiveSlot?.startAt ?? ""} />
        </Section>

        <Section title="Notes">
          <label htmlFor="notes" className="sr-only">
            Notes
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={2}
            defaultValue={state.values?.notes ?? initial.notes ?? ""}
            placeholder="Hal. susunduin ng ibang tao, gustong maikli ang gupit"
            className="input py-2.5"
          />
        </Section>
      </div>

      <aside className="panel p-5 xl:sticky xl:top-6">
        <h2 className="font-extrabold">Buod</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div>
            <dt className="text-ink-500">Pet</dt>
            <dd className="font-semibold text-ink-900">{pet ? `${pet.name} · ${customer?.name}` : "Wala pa"}</dd>
          </div>
          <div>
            <dt className="text-ink-500">Kailan</dt>
            <dd className="font-semibold text-ink-900">
              {effectiveSlot ? `${longDateLabel(manilaYmd(effectiveSlot.startAt))}, ${manilaTime(effectiveSlot.startAt)}` : "Wala pa"}
            </dd>
          </div>
          <div>
            <dt className="text-ink-500">Groomer</dt>
            <dd className="font-semibold text-ink-900">
              {groomers.find((g) => g.id === groomerId)?.name ?? (keepUnassigned ? "Wala pa" : "Unang libre")}
            </dd>
          </div>
        </dl>
        <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
          <span className="flex items-center gap-1.5 text-sm text-ink-500">
            <Clock aria-hidden className="size-4" />
            {duration ? formatDuration(duration) : "—"}
          </span>
          <span className="tabular text-2xl font-extrabold text-ink-900">{peso(total)}</span>
        </div>
        <div className="mt-4 [&>button]:w-full">
          <SubmitButton pending={pending} pendingText="Sine-save…">
            {submitLabel}
          </SubmitButton>
        </div>
      </aside>
    </form>
  );
}
