"use client";

import { AlertCircle, LoaderCircle, Trash2 } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/lib/validation";

export function Field({
  id,
  label,
  error,
  hint,
  optional,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
        {optional && <span className="ml-1 font-normal text-ink-500">(optional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-sm font-semibold text-danger-700">
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

/** aria props para sa input na may error/hint */
export function describe(id: string, error?: string, hint?: string) {
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
  } as const;
}

export function TextField({
  name,
  label,
  state,
  defaultValue,
  hint,
  optional,
  type = "text",
  ...rest
}: {
  name: string;
  label: string;
  state: FormState;
  defaultValue?: string | number | null;
  hint?: string;
  optional?: boolean;
  type?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "defaultValue" | "name" | "type">) {
  const error = state.errors?.[name];
  const value = state.values?.[name] ?? (defaultValue == null ? "" : String(defaultValue));
  return (
    <Field id={name} label={label} error={error} hint={hint} optional={optional}>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={value}
        className={`input ${error ? "border-danger-600" : ""}`}
        {...describe(name, error, hint)}
        {...rest}
      />
    </Field>
  );
}

export function TextArea({
  name,
  label,
  state,
  defaultValue,
  hint,
  optional,
  rows = 3,
  placeholder,
}: {
  name: string;
  label: string;
  state: FormState;
  defaultValue?: string | null;
  hint?: string;
  optional?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  const error = state.errors?.[name];
  return (
    <Field id={name} label={label} error={error} hint={hint} optional={optional}>
      <textarea
        id={name}
        name={name}
        rows={rows}
        placeholder={placeholder}
        defaultValue={state.values?.[name] ?? defaultValue ?? ""}
        className={`input py-2.5 ${error ? "border-danger-600" : ""}`}
        {...describe(name, error, hint)}
      />
    </Field>
  );
}

/**
 * Parang useActionState, pero hindi nire-reset ng React ang form pagkatapos mag-submit.
 * Kaya walang nawawalang input (kasama ang napiling radio) kapag may validation error.
 */
export function useFormAction<S extends object>(action: (prev: S, fd: FormData) => Promise<S>, initial: S) {
  const [state, formAction, pending] = useActionState<S, FormData>(action, initial as Awaited<S>);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  };
  return [state, onSubmit, pending] as const;
}

export function SubmitButton({ children, pendingText, pending }: { children: ReactNode; pendingText: string; pending: boolean }) {
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
      {pending ? pendingText : children}
    </button>
  );
}

export function FormAlert({ state }: { state: FormState }) {
  const count = state.errors ? Object.keys(state.errors).length : 0;
  if (!state.message && !count) return null;
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-danger-50 px-4 py-3 text-sm font-semibold text-danger-700">
      <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>
        {state.message ?? `May ${count} field na kailangang ayusin.`}
        {state.duplicateId && (
          <>
            {" "}
            <Link href={`/customers/${state.duplicateId}`} className="underline underline-offset-2 hover:text-danger-600">
              Buksan ang customer na may ganitong number
            </Link>
          </>
        )}
      </span>
    </div>
  );
}

/** Aksyon na may inline na kumpirmasyon (walang modal) */
export function ConfirmAction({
  action,
  label,
  confirmText,
  confirmLabel,
  icon,
  tone = "danger",
}: {
  action: () => Promise<FormState>;
  label: string;
  confirmText: string;
  confirmLabel: string;
  icon?: ReactNode;
  tone?: "danger" | "neutral";
}) {
  const [asking, setAsking] = useState(false);
  const [state, formAction, pending] = useActionState<FormState>(action, {});
  const danger = tone === "danger";

  return (
    <div className="space-y-3">
      {!asking ? (
        <button
          type="button"
          onClick={() => setAsking(true)}
          className={danger ? "btn border border-danger-200 bg-surface text-danger-700 hover:bg-danger-50" : "btn-secondary"}
        >
          {icon}
          {label}
        </button>
      ) : (
        <div className={`rounded-xl border p-4 ${danger ? "border-danger-200 bg-danger-50" : "border-line bg-surface-2"}`}>
          <p className={`font-semibold ${danger ? "text-danger-700" : "text-ink-900"}`}>{confirmText}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <form action={formAction}>
              <button
                type="submit"
                disabled={pending}
                className={danger ? "btn bg-danger-600 text-white hover:bg-danger-700" : "btn-primary"}
              >
                {pending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
                {confirmLabel}
              </button>
            </form>
            <button type="button" onClick={() => setAsking(false)} className="btn-secondary">
              Huwag na
            </button>
          </div>
        </div>
      )}
      {state.message && (
        <p role="alert" className="flex items-start gap-2 text-sm font-semibold text-danger-700">
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </p>
      )}
    </div>
  );
}

/** Delete na may inline na kumpirmasyon */
export function ConfirmDelete({ action, label, confirmText }: { action: () => Promise<FormState>; label: string; confirmText: string }) {
  return (
    <ConfirmAction
      action={action}
      label={label}
      confirmText={confirmText}
      confirmLabel="Oo, burahin"
      icon={<Trash2 aria-hidden className="size-4" />}
    />
  );
}
