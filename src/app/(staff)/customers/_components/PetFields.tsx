"use client";

import { Cat, Dog } from "lucide-react";
import { useState } from "react";
import { TextArea, TextField, describe } from "@/components/forms";
import {
  BREED_SUGGESTIONS,
  PET_SIZES,
  SIZE_SHORT,
  SIZE_WEIGHT,
  SPECIES,
  SPECIES_LABELS,
  type PetSize,
  type Species,
} from "@/lib/constants";
import { toDateInput } from "@/lib/format";
import { sizeFromWeight, type FormState } from "@/lib/validation";

export type PetDefaults = {
  name?: string;
  species?: string;
  breed?: string | null;
  size?: string;
  weightKg?: number | null;
  birthDate?: Date | null;
  color?: string | null;
  notes?: string | null;
};

const SPECIES_ICON = { DOG: Dog, CAT: Cat } as const;

export function PetFields({ state, pet = {} }: { state: FormState; pet?: PetDefaults }) {
  const v = state.values;
  const [species, setSpecies] = useState<Species>((v?.species ?? pet.species ?? "DOG") as Species);
  const [size, setSize] = useState<PetSize | "">((v?.size ?? pet.size ?? "") as PetSize | "");
  const [sizeTouched, setSizeTouched] = useState(Boolean(v?.size ?? pet.size));
  const today = toDateInput(new Date());

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <TextField name="petName" label="Pangalan ng pet" state={state} defaultValue={pet.name} autoComplete="off" />
      </div>

      <fieldset className="sm:col-span-2">
        <legend className="label">Aso o pusa?</legend>
        <div className="grid grid-cols-2 gap-2.5 sm:max-w-sm">
          {SPECIES.map((s) => {
            const Icon = SPECIES_ICON[s];
            const active = species === s;
            return (
              <label
                key={s}
                className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3.5 font-bold transition-colors duration-150 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-500 ${
                  active ? "border-primary-600 bg-primary-50 text-ink-900" : "border-line text-ink-700 hover:border-ink-400"
                }`}
              >
                <input
                  type="radio"
                  name="species"
                  value={s}
                  checked={active}
                  onChange={() => setSpecies(s)}
                  className="sr-only"
                />
                <Icon aria-hidden className={`size-5 ${active ? "text-primary-600" : ""}`} />
                {SPECIES_LABELS[s]}
              </label>
            );
          })}
        </div>
      </fieldset>

      <TextField
        name="breed"
        label="Breed"
        state={state}
        defaultValue={pet.breed}
        optional
        list={`breeds-${species}`}
        autoComplete="off"
        placeholder={species === "DOG" ? "hal. Shih Tzu" : "hal. Persian"}
      />
      <datalist id={`breeds-${species}`}>
        {BREED_SUGGESTIONS[species].map((b) => (
          <option key={b} value={b} />
        ))}
      </datalist>

      <TextField
        name="weightKg"
        label="Timbang (kg)"
        state={state}
        defaultValue={pet.weightKg}
        optional
        inputMode="decimal"
        hint="Kusang pipili ng size batay sa timbang"
        onChange={(e) => {
          const kg = Number(e.currentTarget.value);
          if (!sizeTouched && kg > 0) setSize(sizeFromWeight(kg));
        }}
      />

      <fieldset className="sm:col-span-2">
        <legend className="label">Size</legend>
        <p id="size-hint" className="-mt-1 mb-2 text-sm text-ink-500">Ito ang batayan ng presyo ng grooming.</p>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" {...describe("size", state.errors?.size)}>
          {PET_SIZES.map((s) => {
            const active = size === s;
            return (
              <label
                key={s}
                className={`flex min-h-14 cursor-pointer flex-col justify-center rounded-xl border-2 px-3.5 py-2 transition-colors duration-150 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-500 ${
                  active ? "border-primary-600 bg-primary-50" : state.errors?.size ? "border-danger-200" : "border-line hover:border-ink-400"
                }`}
              >
                <input
                  type="radio"
                  name="size"
                  value={s}
                  checked={active}
                  onChange={() => {
                    setSize(s);
                    setSizeTouched(true);
                  }}
                  className="sr-only"
                />
                <span className="font-bold text-ink-900">{SIZE_SHORT[s]}</span>
                <span className="text-sm text-ink-500">{SIZE_WEIGHT[s]}</span>
              </label>
            );
          })}
        </div>
        {state.errors?.size && (
          <p id="size-error" className="mt-1.5 text-sm font-semibold text-danger-700">{state.errors.size}</p>
        )}
      </fieldset>

      <TextField
        name="birthDate"
        label="Birthday"
        type="date"
        max={today}
        state={state}
        defaultValue={toDateInput(pet.birthDate)}
        optional
      />
      <TextField name="color" label="Kulay" state={state} defaultValue={pet.color} optional placeholder="hal. White/Brown" />

      <div className="sm:col-span-2">
        <TextArea
          name="petNotes"
          label="Paalala para sa groomer"
          state={state}
          defaultValue={pet.notes}
          optional
          hint="Allergies, ugali (takot sa blower, nangangagat), sakit sa balat, atbp. Lalabas ito nang naka-highlight."
        />
      </div>
    </div>
  );
}

