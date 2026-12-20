"use client";

import { Eye, EyeOff, Wand2 } from "lucide-react";
import { useState } from "react";
import { describe } from "@/components/forms";

// Walang 0/O, 1/l/I para madaling basahin at i-type
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function generate() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const chars = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]);
  return `${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}-${chars.slice(8).join("")}`;
}

/** Password na may "Gumawa" (random) at show/hide; para sa admin na magbibigay nito sa staff */
export function PasswordField({
  name,
  label,
  error,
  hint,
  withGenerator,
  autoComplete = "new-password",
}: {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  withGenerator?: boolean;
  autoComplete?: string;
}) {
  const [value, setValue] = useState("");
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={name} className="label">
        {label}
      </label>
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-0 flex-1">
          <input
            id={name}
            name={name}
            type={show ? "text" : "password"}
            value={value}
            onChange={(e) => setValue(e.currentTarget.value)}
            autoComplete={autoComplete}
            spellCheck={false}
            className={`input tabular pr-12 ${error ? "border-danger-600" : ""}`}
            {...describe(name, error, hint)}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Itago ang password" : "Ipakita ang password"}
            aria-pressed={show}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-ink-500 hover:text-ink-900"
          >
            {show ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
          </button>
        </div>
        {withGenerator && (
          <button
            type="button"
            onClick={() => {
              setValue(generate());
              setShow(true);
            }}
            className="btn-secondary"
          >
            <Wand2 aria-hidden className="size-4" />
            Gumawa
          </button>
        )}
      </div>
      {hint && !error && (
        <p id={`${name}-hint`} className="mt-1.5 text-sm text-ink-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-sm font-semibold text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
}
