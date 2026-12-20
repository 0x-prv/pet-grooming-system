import { AlertTriangle, Cat, Dog } from "lucide-react";
import { SIZE_SHORT, SPECIES_LABELS, type PetSize, type Species } from "@/lib/constants";
import { petAge } from "@/lib/format";

type Pet = {
  name: string;
  species: string;
  breed: string | null;
  size: string;
  weightKg: number | null;
  birthDate: Date | null;
  color: string | null;
  notes: string | null;
};

export function petFacts(pet: Pet) {
  return [
    pet.breed ?? SPECIES_LABELS[pet.species as Species],
    SIZE_SHORT[pet.size as PetSize],
    pet.weightKg ? `${pet.weightKg} kg` : null,
    petAge(pet.birthDate),
    pet.color,
  ].filter(Boolean) as string[];
}

export function SpeciesIcon({ species, className }: { species: string; className?: string }) {
  const Icon = species === "CAT" ? Cat : Dog;
  return <Icon aria-hidden className={className} />;
}

/** Paalala (allergy/ugali) na laging kita */
export function PetNotes({ notes }: { notes: string | null }) {
  if (!notes) return null;
  return (
    <p className="flex items-start gap-2 rounded-xl bg-warning-50 px-3 py-2 text-sm font-semibold text-warning-700">
      <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>
        <span className="sr-only">Paalala: </span>
        {notes}
      </span>
    </p>
  );
}
