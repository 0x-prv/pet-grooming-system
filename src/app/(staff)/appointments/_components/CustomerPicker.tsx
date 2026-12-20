"use client";

import { Search, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { formatPhoneClient } from "./phone";

export type PickerPet = { id: string; name: string; species: string; size: string; notes: string | null };
export type PickerCustomer = { id: string; name: string; phone: string; pets: PickerPet[] };

/** Hanapin at piliin ang customer (pangalan, phone, o pangalan ng pet) */
export function CustomerPicker({ value, onChange, error }: { value: PickerCustomer | null; onChange: (c: PickerCustomer | null) => void; error?: string }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PickerCustomer[]>([]);
  const [loading, setLoading] = useState(false);
  const listId = useId();

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      fetch(`/api/customers/search?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d) => setResults(d.customers ?? []))
        .catch(() => {})
        .finally(() => !ctrl.signal.aborted && setLoading(false));
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-primary-600 bg-primary-50 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate font-bold text-ink-900">{value.name}</p>
          <p className="tabular text-sm text-ink-500">{formatPhoneClient(value.phone)}</p>
        </div>
        <button type="button" onClick={() => onChange(null)} className="btn-ghost min-h-10 shrink-0 px-3">
          <X aria-hidden className="size-4" />
          Palitan
        </button>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor="customer-search" className="label">
        Customer
      </label>
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-500" />
        <input
          id="customer-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.currentTarget.value)}
          placeholder="Pangalan, phone, o pangalan ng pet"
          autoComplete="off"
          aria-controls={listId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "petId-error" : undefined}
          className={`input pl-11 ${error ? "border-danger-600" : ""}`}
        />
      </div>
      {error && (
        <p id="petId-error" className="mt-1.5 text-sm font-semibold text-danger-700">
          {error}
        </p>
      )}
      <ul id={listId} aria-live="polite" className="mt-2 space-y-1">
        {loading && <li className="px-1 text-sm text-ink-500">Naghahanap…</li>}
        {!loading && q.trim().length >= 2 && results.length === 0 && (
          <li className="px-1 text-sm text-ink-500">
            Walang nakita.{" "}
            <Link href="/customers/new" className="inline-flex items-center gap-1 font-bold text-primary-700 hover:underline">
              <UserPlus aria-hidden className="size-4" />
              Gumawa ng bagong customer
            </Link>
          </li>
        )}
        {results.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onChange(c)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-line px-4 py-2.5 text-left hover:border-primary-500 hover:bg-primary-50"
            >
              <span className="min-w-0">
                <span className="block truncate font-bold text-ink-900">{c.name}</span>
                <span className="block truncate text-sm text-ink-500">
                  {formatPhoneClient(c.phone)} · {c.pets.map((p) => p.name).join(", ") || "walang pet"}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
