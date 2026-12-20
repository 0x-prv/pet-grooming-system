"use client";

import Link from "next/link";
import { useState } from "react";
import { FormAlert, SubmitButton, useFormAction } from "@/components/forms";
import type { FormState } from "@/lib/validation";
import { CustomerFields, type CustomerDefaults } from "./CustomerFields";
import { PetFields, type PetDefaults } from "./PetFields";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="panel p-5 sm:p-7">
      <h2 className="text-lg font-extrabold">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function NewCustomerForm({ action }: { action: Action }) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});
  const [withPet, setWithPet] = useState(state.values ? state.values.withPet === "on" : true);

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormAlert state={state} />
      <Section title="Customer" description="Ang may-ari ng pet">
        <CustomerFields state={state} />
      </Section>

      <section className="panel p-5 sm:p-7">
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block text-lg font-extrabold text-ink-900">Unang pet</span>
            <span className="block text-sm text-ink-500">Puwede ring idagdag mamaya</span>
          </span>
          <input
            type="checkbox"
            name="withPet"
            checked={withPet}
            onChange={(e) => setWithPet(e.currentTarget.checked)}
            className="size-6 accent-primary-600"
          />
        </label>
        {withPet && (
          <div className="mt-5">
            <PetFields state={state} />
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={pending} pendingText="Sine-save…">I-save ang customer</SubmitButton>
        <Link href="/customers" className="btn-ghost">Cancel</Link>
      </div>
    </form>
  );
}

export function EditCustomerForm({ action, customer, cancelHref }: { action: Action; customer: CustomerDefaults; cancelHref: string }) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormAlert state={state} />
      <Section title="Customer">
        <CustomerFields state={state} customer={customer} />
      </Section>
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={pending} pendingText="Sine-save…">I-save ang changes</SubmitButton>
        <Link href={cancelHref} className="btn-ghost">Cancel</Link>
      </div>
    </form>
  );
}

export function PetForm({
  action,
  pet,
  cancelHref,
  submitLabel,
}: {
  action: Action;
  pet?: PetDefaults;
  cancelHref: string;
  submitLabel: string;
}) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormAlert state={state} />
      <Section title="Pet">
        <PetFields state={state} pet={pet} />
      </Section>
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={pending} pendingText="Sine-save…">{submitLabel}</SubmitButton>
        <Link href={cancelHref} className="btn-ghost">Cancel</Link>
      </div>
    </form>
  );
}
