export const ROLES = ["ADMIN", "RECEPTIONIST", "GROOMER"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Admin",
  RECEPTIONIST: "Receptionist",
  GROOMER: "Groomer",
};

export const PET_SIZES = ["S", "M", "L", "XL"] as const;
export type PetSize = (typeof PET_SIZES)[number];

export const SIZE_LABELS: Record<PetSize, string> = {
  S: "Small (hanggang 10kg)",
  M: "Medium (10–20kg)",
  L: "Large (20–35kg)",
  XL: "Extra Large (35kg+)",
};

export const SPECIES = ["DOG", "CAT"] as const;
export type Species = (typeof SPECIES)[number];

export const APPOINTMENT_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "CHECKED_IN",
  "IN_PROGRESS",
  "DONE",
  "PICKED_UP",
  "CANCELLED",
  "NO_SHOW",
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  CHECKED_IN: "Checked in",
  IN_PROGRESS: "Grooming",
  DONE: "Ready for pickup",
  PICKED_UP: "Picked up",
  CANCELLED: "Cancelled",
  NO_SHOW: "No show",
};

export const PAYMENT_METHODS = ["CASH", "GCASH", "MAYA", "CARD"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  GCASH: "GCash",
  MAYA: "Maya",
  CARD: "Card",
};

/** Mga mungkahing dahilan ng discount */
export const DISCOUNT_NOTES = ["Senior", "PWD", "Suki", "Promo", "Pang-ilang pet"];

/** "No. 000012" */
export function receiptLabel(n: number | null | undefined) {
  return n ? `No. ${String(n).padStart(6, "0")}` : "No. —";
}

// Kulay ng bawat status (laging may kasamang text label, hindi kulay lang)
export const STATUS_STYLES: Record<AppointmentStatus, string> = {
  PENDING: "bg-warning-50 text-warning-700 ring-warning-200",
  CONFIRMED: "bg-primary-50 text-primary-700 ring-primary-200",
  CHECKED_IN: "bg-sky-50 text-sky-800 ring-sky-200",
  IN_PROGRESS: "bg-primary-600 text-white ring-primary-600",
  DONE: "bg-ribbon-50 text-ribbon-700 ring-ribbon-200",
  PICKED_UP: "bg-surface-2 text-ink-500 ring-line",
  CANCELLED: "bg-surface-2 text-ink-400 ring-line line-through",
  NO_SHOW: "bg-danger-50 text-danger-700 ring-danger-200",
};

export const SIZE_SHORT: Record<PetSize, string> = {
  S: "Small",
  M: "Medium",
  L: "Large",
  XL: "XL",
};

export const SIZE_WEIGHT: Record<PetSize, string> = {
  S: "hanggang 10 kg",
  M: "10–20 kg",
  L: "20–35 kg",
  XL: "35 kg pataas",
};

export const SPECIES_LABELS: Record<Species, string> = { DOG: "Aso", CAT: "Pusa" };

// Mga suhestiyon sa breed field (puwede pa ring mag-type ng iba)
export const BREED_SUGGESTIONS: Record<Species, string[]> = {
  DOG: [
    "Aspin", "Shih Tzu", "Poodle", "Toy Poodle", "Pomeranian", "Chihuahua", "Maltese", "Yorkshire Terrier",
    "Labrador Retriever", "Golden Retriever", "Siberian Husky", "Beagle", "Dachshund", "Pug", "French Bulldog",
    "Corgi", "Japanese Spitz", "Chow Chow", "German Shepherd", "Mixed",
  ],
  CAT: ["Puspin", "Persian", "Siamese", "Himalayan", "Scottish Fold", "Ragdoll", "British Shorthair", "Maine Coon", "Mixed"],
};
