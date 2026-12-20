"use client";

import { describe } from "@/components/forms";

export function PriceInput({
  name,
  label,
  defaultValue,
  error,
  srLabel,
}: {
  name: string;
  label?: string;
  defaultValue: string;
  error?: string;
  /** Label para sa screen reader kapag walang nakikitang label */
  srLabel?: string;
}) {
  return (
    <div>
      {label && (
        <label htmlFor={name} className="label">
          {label}
        </label>
      )}
      <div className="relative">
        <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-500">
          ₱
        </span>
        <input
          id={name}
          name={name}
          inputMode="numeric"
          autoComplete="off"
          defaultValue={defaultValue}
          aria-label={srLabel}
          className={`input tabular pl-7 text-right ${error ? "border-danger-600" : ""}`}
          {...describe(name, error)}
        />
      </div>
      {error && (
        <p id={`${name}-error`} className="mt-1 text-xs font-semibold text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
}
