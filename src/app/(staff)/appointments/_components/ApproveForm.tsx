"use client";

import { CheckCircle2 } from "lucide-react";
import { FormAlert, SubmitButton, useFormAction } from "@/components/forms";
import type { FormState } from "@/lib/validation";

export function ApproveForm({
  action,
  groomers,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  groomers: { id: string; name: string }[];
}) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <FormAlert state={state} />
      <div>
        <label htmlFor="approve-groomer" className="label">
          I-assign kay
        </label>
        <select id="approve-groomer" name="groomerId" className="input" defaultValue="" disabled={groomers.length === 0}>
          <option value="">Kahit sino na libre</option>
          {groomers.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        {groomers.length === 0 && (
          <p className="mt-1.5 text-sm font-semibold text-danger-700">Walang libreng groomer sa oras na ito. I-reschedule muna.</p>
        )}
      </div>
      <div className="[&>button]:w-full">
        <SubmitButton pending={pending} pendingText="Ina-approve…">
          <CheckCircle2 aria-hidden className="size-5" />
          I-approve
        </SubmitButton>
      </div>
    </form>
  );
}
