"use client";

import { FormAlert, SubmitButton, TextArea, TextField, useFormAction } from "@/components/forms";
import type { FormState } from "@/lib/validation";

const DAYS = [
  { v: "1", label: "Lun" },
  { v: "2", label: "Mar" },
  { v: "3", label: "Miy" },
  { v: "4", label: "Huw" },
  { v: "5", label: "Biy" },
  { v: "6", label: "Sab" },
  { v: "0", label: "Lin" },
];

export type SettingsInitial = {
  name: string;
  tagline: string | null;
  about: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  openTime: string;
  closeTime: string;
  openDays: string;
  slotMinutes: number;
  onlineBooking: boolean;
};

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="panel p-5 sm:p-7">
      <h2 className="text-lg font-extrabold">{title}</h2>
      {description && <p className="mt-1 text-sm text-ink-500">{description}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

export function SettingsForm({ action, initial }: { action: (p: FormState, fd: FormData) => Promise<FormState>; initial: SettingsInitial }) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});
  const v = state.values;
  const err = state.errors ?? {};
  const days = (v?.openDays ?? initial.openDays).split(",");
  const online = v ? v.onlineBooking === "1" : initial.onlineBooking;
  const slot = String(v?.slotMinutes ?? initial.slotMinutes);

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl space-y-6">
      <FormAlert state={state} />

      <Section title="Shop" description="Lalabas sa homepage, booking page, at resibo.">
        <TextField name="name" label="Pangalan ng shop" state={state} defaultValue={initial.name} />
        <TextField name="tagline" label="Headline sa homepage" state={state} defaultValue={initial.tagline} optional maxLength={90} />
        <TextArea name="about" label="Maikling paliwanag" state={state} defaultValue={initial.about} optional rows={3} />
        <TextField name="address" label="Address" state={state} defaultValue={initial.address} optional />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="phone" label="Phone" type="tel" inputMode="tel" state={state} defaultValue={initial.phone} optional />
          <TextField name="email" label="Email" type="email" state={state} defaultValue={initial.email} optional />
        </div>
      </Section>

      <Section title="Oras ng shop" description="Dito nakabatay ang mga bakanteng oras sa booking. Hindi nagbabago ang mga naka-book na.">
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField name="openTime" label="Bukas" type="time" step={900} state={state} defaultValue={initial.openTime} />
          <TextField name="closeTime" label="Sarado" type="time" step={900} state={state} defaultValue={initial.closeTime} />
          <div>
            <label htmlFor="slotMinutes" className="label">
              Pagitan ng oras
            </label>
            <select id="slotMinutes" name="slotMinutes" defaultValue={slot} className="input">
              <option value="15">Bawat 15 min</option>
              <option value="30">Bawat 30 min</option>
              <option value="60">Bawat 1 oras</option>
            </select>
          </div>
        </div>
        <fieldset>
          <legend className="label">Mga araw na bukas</legend>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d) => (
              <label
                key={d.v}
                className="grid min-h-11 min-w-14 cursor-pointer place-items-center rounded-xl border-2 border-line px-3 font-bold text-ink-700 hover:border-ink-400 has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50 has-[:checked]:text-ink-900 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-500"
              >
                <input type="checkbox" name="openDays" value={d.v} defaultChecked={days.includes(d.v)} className="sr-only" />
                {d.label}
              </label>
            ))}
          </div>
          {err.openDays && <p className="mt-1.5 text-sm font-semibold text-danger-700">{err.openDays}</p>}
        </fieldset>
      </Section>

      <Section title="Online booking">
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="onlineBooking" value="1" defaultChecked={online} className="mt-0.5 size-5 shrink-0 accent-primary-600" />
          <span>
            <span className="block font-bold text-ink-900">Tumanggap ng booking sa website</span>
            <span className="block text-sm text-ink-500">
              Kapag naka-off, ang booking page ay magsasabing tumawag na lang sa shop. Gumagana pa rin ang booking sa counter.
            </span>
          </span>
        </label>
      </Section>

      <SubmitButton pending={pending} pendingText="Sine-save…">
        I-save ang settings
      </SubmitButton>
    </form>
  );
}
