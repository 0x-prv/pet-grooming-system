"use client";

import { ArrowRight, Check, Clock, Dog, Phone } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PET_SIZES, SIZE_SHORT, SIZE_WEIGHT, type PetSize } from "@/lib/constants";
import { formatDuration, peso } from "@/lib/format";

export type BoardService = {
  id: string;
  name: string;
  description: string | null;
  durationMin: number;
  isAddon: boolean;
  prices: Record<PetSize, number>;
};

// Lumalaki ang aso habang lumalaki ang size, para kita agad ang pagkakaiba
const DOG_SCALE: Record<PetSize, string> = { S: "size-5", M: "size-6", L: "size-7", XL: "size-8" };

export function PriceBoard({
  services,
  bookingPhone,
}: {
  services: BoardService[];
  /** Kapag sarado ang online booking: tawagan na lang ang shop */
  bookingPhone?: string | null;
}) {
  const main = services.filter((s) => !s.isAddon);
  const addons = services.filter((s) => s.isAddon);

  const [size, setSize] = useState<PetSize>("S");
  const [mainId, setMainId] = useState<string | null>(main[0]?.id ?? null);
  const [addonIds, setAddonIds] = useState<string[]>([]);

  const selected = useMemo(
    () => services.filter((s) => s.id === mainId || addonIds.includes(s.id)),
    [services, mainId, addonIds],
  );
  const total = selected.reduce((sum, s) => sum + s.prices[size], 0);
  const minutes = selected.reduce((sum, s) => sum + s.durationMin, 0);
  const bookHref = `/book?size=${size}&services=${selected.map((s) => s.id).join(",")}`;

  const toggleAddon = (id: string) =>
    setAddonIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  return (
    <div className="panel overflow-hidden shadow-[0_24px_60px_-28px_rgb(17_24_52/0.45)]">
      {/* Size */}
      <fieldset className="border-b border-line p-5 sm:p-7">
        <legend className="float-left mb-4 w-full font-display text-xl font-semibold text-ink-900">
          Gaano kalaki ang pet mo?
        </legend>
        <div className="clear-both grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {PET_SIZES.map((s) => {
            const active = s === size;
            return (
              <label
                key={s}
                className={`relative flex min-h-[4.5rem] cursor-pointer items-center gap-3 rounded-xl border-2 px-3.5 py-3 transition-colors duration-150 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-500 ${
                  active ? "border-primary-600 bg-primary-50" : "border-line hover:border-ink-400"
                }`}
              >
                <input
                  type="radio"
                  name="size"
                  value={s}
                  checked={active}
                  onChange={() => setSize(s)}
                  className="sr-only"
                />
                <span className="grid size-9 shrink-0 place-items-end justify-center text-primary-600">
                  <Dog aria-hidden className={DOG_SCALE[s]} strokeWidth={2} />
                </span>
                <span>
                  <span className="block font-bold text-ink-900">{SIZE_SHORT[s]}</span>
                  <span className="block text-sm text-ink-500">{SIZE_WEIGHT[s]}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Price board */}
      <div className="px-2 pt-2 pb-4 sm:px-4">
        <fieldset>
          <legend className="sr-only">Pumili ng pangunahing service</legend>
          <BoardHead size={size} title="Services" />
          {main.map((s) => (
            <BoardRow
              key={s.id}
              service={s}
              size={size}
              type="radio"
              checked={mainId === s.id}
              onChange={() => setMainId(s.id)}
            />
          ))}
        </fieldset>

        {addons.length > 0 && (
          <fieldset className="mt-4">
            <legend className="sr-only">Pumili ng add-ons (optional)</legend>
            <BoardHead size={size} title="Add-ons" note="optional" />
            {addons.map((s) => (
              <BoardRow
                key={s.id}
                service={s}
                size={size}
                type="checkbox"
                checked={addonIds.includes(s.id)}
                onChange={() => toggleAddon(s.id)}
              />
            ))}
          </fieldset>
        )}
      </div>

      {/* Buod at aksyon */}
      <div className="sticky bottom-0 flex flex-col gap-3 border-t border-line bg-surface/95 px-5 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div aria-live="polite" className="min-w-0">
          <p className="truncate text-sm text-ink-500">
            {SIZE_SHORT[size]} · {selected.length ? selected.map((s) => s.name).join(" + ") : "Wala pang napili"}
          </p>
          <p className="flex items-baseline gap-3">
            <span className="tabular font-display text-2xl font-semibold text-ink-900">{peso(total)}</span>
            {minutes > 0 && (
              <span className="flex items-center gap-1 text-sm text-ink-500">
                <Clock aria-hidden className="size-4" />
                mga {formatDuration(minutes)}
              </span>
            )}
          </p>
        </div>
        {bookingPhone !== undefined ? (
          <a href={bookingPhone ? `tel:${bookingPhone.replace(/\s/g, "")}` : "#"} className="btn-primary min-h-12 px-6 text-base">
            <Phone aria-hidden className="size-5" />
            {bookingPhone ? `Tumawag para mag-book: ${bookingPhone}` : "Sarado muna ang online booking"}
          </a>
        ) : selected.length > 0 ? (
          <Link href={bookHref} className="btn-primary min-h-12 px-6 text-base">
            Pumili ng petsa at oras
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        ) : (
          <button type="button" disabled className="btn-primary min-h-12 px-6 text-base">
            Pumili muna ng service
          </button>
        )}
      </div>
    </div>
  );
}

function BoardHead({ size, title, note }: { size: PetSize; title: string; note?: string }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-end gap-2 px-3 pt-3 pb-2 sm:grid-cols-[1fr_repeat(4,5.5rem)]">
      <p className="text-sm font-extrabold text-ink-900">
        {title} {note && <span className="font-semibold text-ink-500">({note})</span>}
      </p>
      {PET_SIZES.map((s) => (
        <p
          key={s}
          className={`text-right text-xs font-bold ${s === size ? "text-primary-700" : "hidden text-ink-500 sm:block"}`}
        >
          {SIZE_SHORT[s]}
        </p>
      ))}
    </div>
  );
}

function BoardRow({
  service,
  size,
  type,
  checked,
  onChange,
}: {
  service: BoardService;
  size: PetSize;
  type: "radio" | "checkbox";
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={`grid cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-x-3 rounded-xl px-3 py-3 transition-colors duration-150 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-primary-500 sm:grid-cols-[auto_1fr_repeat(4,5.5rem)] ${
        checked ? "bg-primary-50" : "hover:bg-surface-2"
      }`}
    >
      <input
        type={type}
        name={type === "radio" ? "main-service" : undefined}
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={`grid size-6 place-items-center border-2 transition-colors duration-150 ${
          type === "radio" ? "rounded-full" : "rounded-md"
        } ${checked ? "border-primary-600 bg-primary-600 text-white" : "border-ink-400 bg-surface"}`}
      >
        {checked && <Check className="size-4" strokeWidth={3} />}
      </span>
      <span className="min-w-0">
        <span className="block font-bold text-ink-900">{service.name}</span>
        <span className="block text-sm text-ink-500">
          {service.description ? `${service.description} · ` : ""}
          {formatDuration(service.durationMin)}
        </span>
      </span>
      {PET_SIZES.map((s) => (
        <span
          key={s}
          className={`tabular text-right ${
            s === size
              ? `font-extrabold text-ink-900 ${checked ? "sm:justify-self-end sm:rounded-full sm:bg-primary-600 sm:px-3 sm:py-1 sm:text-white" : "sm:px-3"}`
              : "hidden text-ink-500 sm:block"
          }`}
        >
          {peso(service.prices[s])}
        </span>
      ))}
    </label>
  );
}
