"use client";

import { FormAlert, SubmitButton, TextField, useFormAction } from "@/components/forms";
import { ROLE_LABELS, ROLES } from "@/lib/constants";
import type { FormState } from "@/lib/validation";
import { PasswordField } from "./PasswordField";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

const ROLE_HELP: Record<string, string> = {
  ADMIN: "Lahat, kasama ang services, reports, staff at settings",
  RECEPTIONIST: "Bookings, customers, status board at payments",
  GROOMER: "Sariling schedule at status ng mga pet niya",
};

export function StaffForm({
  action,
  initial,
  submitLabel,
  withPassword,
}: {
  action: Action;
  initial?: { name: string; email: string; role: string };
  submitLabel: string;
  withPassword?: boolean;
}) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});
  const role = state.values?.role ?? initial?.role ?? "GROOMER";
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormAlert state={state} />
      <TextField name="name" label="Pangalan" state={state} defaultValue={initial?.name} autoComplete="off" />
      <TextField name="email" label="Email (pang-login)" type="email" state={state} defaultValue={initial?.email} autoComplete="off" />
      <fieldset>
        <legend className="label">Role</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {ROLES.map((r) => (
            <label
              key={r}
              className="flex min-h-11 cursor-pointer flex-col rounded-xl border-2 border-line px-3.5 py-2.5 hover:border-ink-400 has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-500"
            >
              <span className="flex items-center gap-2 font-bold text-ink-900">
                <input type="radio" name="role" value={r} defaultChecked={role === r} className="size-4 accent-primary-600" />
                {ROLE_LABELS[r]}
              </span>
              <span className="mt-1 text-xs text-ink-500">{ROLE_HELP[r]}</span>
            </label>
          ))}
        </div>
        {state.errors?.role && <p className="mt-1.5 text-sm font-semibold text-danger-700">{state.errors.role}</p>}
      </fieldset>
      {withPassword && (
        <PasswordField
          name="password"
          label="Password"
          withGenerator
          error={state.errors?.password}
          hint="Hindi bababa sa 8 characters. Ibigay ito sa staff; puwede niya itong palitan pagka-login."
        />
      )}
      <SubmitButton pending={pending} pendingText="Sine-save…">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ action, name }: { action: Action; name: string }) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormAlert state={state} />
      <PasswordField
        name="newPassword"
        label="Bagong password"
        withGenerator
        error={state.errors?.newPassword}
        hint={`Mala-logout si ${name} sa lahat ng device.`}
      />
      <SubmitButton pending={pending} pendingText="Sine-save…">
        I-reset ang password
      </SubmitButton>
    </form>
  );
}

export function AccountPasswordForm({ action }: { action: Action }) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormAlert state={state} />
      <PasswordField name="current" label="Kasalukuyang password" autoComplete="current-password" error={state.errors?.current} />
      <PasswordField name="newPassword" label="Bagong password" error={state.errors?.newPassword} hint="Hindi bababa sa 8 characters" />
      <PasswordField name="confirm" label="Ulitin ang bagong password" error={state.errors?.confirm} />
      <SubmitButton pending={pending} pendingText="Sine-save…">
        Palitan ang password
      </SubmitButton>
    </form>
  );
}
