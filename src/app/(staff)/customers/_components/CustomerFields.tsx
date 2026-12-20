"use client";

import { TextArea, TextField } from "@/components/forms";
import type { FormState } from "@/lib/validation";

export type CustomerDefaults = {
  name?: string;
  phone?: string;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
};

export function CustomerFields({ state, customer = {} }: { state: FormState; customer?: CustomerDefaults }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <TextField name="name" label="Pangalan" state={state} defaultValue={customer.name} autoComplete="off" />
      </div>
      <TextField
        name="phone"
        label="Phone number"
        type="tel"
        inputMode="tel"
        state={state}
        defaultValue={customer.phone}
        placeholder="0917 123 4567"
        autoComplete="off"
      />
      <TextField name="email" label="Email" type="email" state={state} defaultValue={customer.email} optional autoComplete="off" />
      <div className="sm:col-span-2">
        <TextField name="address" label="Address" state={state} defaultValue={customer.address} optional />
      </div>
      <div className="sm:col-span-2">
        <TextArea name="notes" label="Notes tungkol sa customer" state={state} defaultValue={customer.notes} optional rows={2} />
      </div>
    </div>
  );
}
