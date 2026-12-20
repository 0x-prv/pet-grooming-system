"use client";

import { Banknote, CreditCard, Smartphone, Wallet } from "lucide-react";
import { useState } from "react";
import { FormAlert, SubmitButton, useFormAction } from "@/components/forms";
import { DISCOUNT_NOTES, PAYMENT_LABELS, PAYMENT_METHODS, type PaymentMethod } from "@/lib/constants";
import type { FormState } from "@/lib/validation";

const ICONS: Record<PaymentMethod, typeof Banknote> = { CASH: Banknote, GCASH: Smartphone, MAYA: Wallet, CARD: CreditCard };
const peso = (n: number) => `₱${n.toLocaleString("en-PH")}`;
const num = (v: string) => {
  const n = Number(v.replace(/[₱,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function CheckoutForm({
  action,
  items,
  subtotal,
  canMarkPickedUp,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  items: { name: string; price: number }[];
  subtotal: number;
  canMarkPickedUp: boolean;
}) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});
  const v = state.values ?? {};
  const err = state.errors ?? {};

  const [discountType, setDiscountType] = useState<"peso" | "percent">((v.discountType as "peso" | "percent") ?? "peso");
  const [discountValue, setDiscountValue] = useState(v.discountValue ?? "");
  const [method, setMethod] = useState<PaymentMethod>((v.method as PaymentMethod) ?? "CASH");
  const [tendered, setTendered] = useState(v.tendered ?? "");

  const rawDiscount = num(discountValue);
  const discount = Math.min(subtotal, Math.round(discountType === "percent" ? (subtotal * Math.min(rawDiscount, 100)) / 100 : rawDiscount));
  const total = subtotal - discount;
  const cash = num(tendered);
  const change = cash - total;

  // Mabilisang halaga: eksakto, at ang susunod na ₱100/₱500/₱1000
  const quick = [...new Set([total, Math.ceil(total / 100) * 100, Math.ceil(total / 500) * 500, Math.ceil(total / 1000) * 1000])]
    .filter((n) => n > 0)
    .slice(0, 4);

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
      <div className="space-y-6">
        <FormAlert state={state} />

        <section className="panel p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-extrabold">Discount</h2>
          <div className="flex flex-wrap items-end gap-3">
            <fieldset>
              <legend className="label">Uri</legend>
              <div className="inline-flex rounded-xl border border-line bg-surface-2 p-1">
                {(["peso", "percent"] as const).map((t) => (
                  <label
                    key={t}
                    className={`grid min-h-10 min-w-12 cursor-pointer place-items-center rounded-lg px-3 text-sm font-bold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-primary-500 ${
                      discountType === t ? "bg-surface text-ink-900 shadow-sm" : "text-ink-500"
                    }`}
                  >
                    <input
                      type="radio"
                      name="discountType"
                      value={t}
                      checked={discountType === t}
                      onChange={() => setDiscountType(t)}
                      className="sr-only"
                    />
                    {t === "peso" ? "₱" : "%"}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="w-32">
              <label htmlFor="discountValue" className="label">
                Halaga
              </label>
              <input
                id="discountValue"
                name="discountValue"
                inputMode="decimal"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.currentTarget.value)}
                placeholder="0"
                aria-invalid={!!err.discountValue}
                aria-describedby={err.discountValue ? "discountValue-error" : undefined}
                className="input tabular"
              />
            </div>
            <div className="min-w-48 flex-1">
              <label htmlFor="discountNote" className="label">
                Dahilan <span className="font-normal text-ink-500">(optional)</span>
              </label>
              <input id="discountNote" name="discountNote" list="discount-notes" defaultValue={v.discountNote ?? ""} className="input" />
              <datalist id="discount-notes">
                {DISCOUNT_NOTES.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </div>
          </div>
          {err.discountValue && (
            <p id="discountValue-error" className="mt-1.5 text-sm font-semibold text-danger-700">
              {err.discountValue}
            </p>
          )}
        </section>

        <section className="panel p-5 sm:p-6">
          <fieldset>
            <legend className="mb-4 text-lg font-extrabold">Paraan ng bayad</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PAYMENT_METHODS.map((m) => {
                const Icon = ICONS[m];
                const on = method === m;
                return (
                  <label
                    key={m}
                    className={`flex min-h-14 cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3.5 font-bold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-500 ${
                      on ? "border-primary-600 bg-primary-50 text-ink-900" : "border-line text-ink-700 hover:border-ink-400"
                    }`}
                  >
                    <input type="radio" name="method" value={m} checked={on} onChange={() => setMethod(m)} className="sr-only" />
                    <Icon aria-hidden className={`size-5 ${on ? "text-primary-600" : "text-ink-400"}`} />
                    {PAYMENT_LABELS[m]}
                  </label>
                );
              })}
            </div>
          </fieldset>

          {method === "CASH" ? (
            <div className="mt-5">
              <label htmlFor="tendered" className="label">
                Perang inabot <span className="font-normal text-ink-500">(optional, para sa sukli)</span>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="tendered"
                  name="tendered"
                  inputMode="decimal"
                  value={tendered}
                  onChange={(e) => setTendered(e.currentTarget.value)}
                  placeholder="0"
                  aria-invalid={!!err.tendered && tendered === v.tendered}
                  aria-describedby="tendered-help"
                  className="input tabular w-36"
                />
                {quick.map((n) => (
                  <button key={n} type="button" onClick={() => setTendered(String(n))} className="btn-secondary min-h-11 px-3 text-sm">
                    {n === total ? "Eksakto" : peso(n)}
                  </button>
                ))}
              </div>
              <p id="tendered-help" aria-live="polite" className="mt-2 text-sm font-semibold">
                {err.tendered && tendered === v.tendered ? (
                  <span className="text-danger-700">{err.tendered}</span>
                ) : cash > 0 && change < 0 ? (
                  <span className="text-danger-700">Kulang ng {peso(-change)}</span>
                ) : cash > 0 ? (
                  <span className="text-success-700">Sukli: {peso(change)}</span>
                ) : null}
              </p>
            </div>
          ) : (
            <div className="mt-5 sm:max-w-xs">
              <label htmlFor="reference" className="label">
                Reference no.
              </label>
              <input
                id="reference"
                name="reference"
                defaultValue={v.reference ?? ""}
                autoComplete="off"
                aria-invalid={!!err.reference}
                aria-describedby={err.reference ? "reference-error" : undefined}
                className="input tabular"
              />
              {err.reference && (
                <p id="reference-error" className="mt-1.5 text-sm font-semibold text-danger-700">
                  {err.reference}
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      <aside className="panel p-5 lg:sticky lg:top-6">
        <h2 className="font-extrabold">Babayaran</h2>
        <ul className="mt-3 space-y-1.5 text-sm">
          {items.map((i, n) => (
            <li key={n} className="flex justify-between gap-3">
              <span className="text-ink-700">{i.name}</span>
              <span className="tabular text-ink-900">{peso(i.price)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-500">Subtotal</dt>
            <dd className="tabular">{peso(subtotal)}</dd>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-success-700">
              <dt>Discount{discountType === "percent" ? ` (${Math.min(rawDiscount, 100)}%)` : ""}</dt>
              <dd className="tabular">−{peso(discount)}</dd>
            </div>
          )}
          <div className="flex items-baseline justify-between border-t border-line pt-3">
            <dt className="font-bold">Total</dt>
            <dd className="tabular text-2xl font-extrabold text-ink-900">{peso(total)}</dd>
          </div>
        </dl>

        {canMarkPickedUp && (
          <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink-700">
            <input type="checkbox" name="markPickedUp" value="1" defaultChecked className="size-5 accent-primary-600" />
            I-mark din na na-pickup na
          </label>
        )}

        <div className="mt-4 [&>button]:w-full">
          <SubmitButton pending={pending} pendingText="Sine-save…">
            I-save ang bayad
          </SubmitButton>
        </div>
      </aside>
    </form>
  );
}
