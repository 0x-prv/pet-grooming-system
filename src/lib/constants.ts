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
