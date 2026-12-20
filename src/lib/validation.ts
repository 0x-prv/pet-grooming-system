import { z } from "zod";
import { PET_SIZES, SPECIES, type PetSize } from "./constants";

/** Gawing iisang format ang PH mobile number: 09XXXXXXXXX. Landline: digits lang. */
export function normalizePhone(raw: string): string | null {
  const d = raw.replace(/[^\d+]/g, "");
  if (/^\+639\d{9}$/.test(d)) return "0" + d.slice(3);
  if (/^639\d{9}$/.test(d)) return "0" + d.slice(2);
  if (/^9\d{9}$/.test(d)) return "0" + d;
  if (/^09\d{9}$/.test(d)) return d;
  const digits = d.replace(/\D/g, "");
  if (digits.length >= 7 && digits.length <= 11 && !digits.startsWith("09")) return digits;
  return null;
}

/** "09171112222" -> "0917 111 2222" */
export function formatPhone(phone: string) {
  if (/^09\d{9}$/.test(phone)) return `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}`;
  return phone;
}

/** Hulaan ang size mula sa timbang (kg) */
export function sizeFromWeight(kg: number): PetSize {
  if (kg <= 10) return "S";
  if (kg <= 20) return "M";
  if (kg <= 35) return "L";
  return "XL";
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Hanggang ${max} characters lang`)
    .transform((v) => v || null);

export const customerSchema = z.object({
  name: z.string().trim().min(1, "Ilagay ang pangalan").max(100, "Masyadong mahaba"),
  phone: z
    .string()
    .trim()
    .min(1, "Ilagay ang phone number")
    .transform((v, ctx) => {
      const n = normalizePhone(v);
      if (!n) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Hindi valid na number. Halimbawa: 0917 123 4567" });
        return z.NEVER;
      }
      return n;
    }),
  email: z
    .string()
    .trim()
    .max(120)
    .refine((v) => !v || z.string().email().safeParse(v).success, "Hindi valid na email")
    .transform((v) => v.toLowerCase() || null),
  address: optionalText(200),
  notes: optionalText(500),
});

export const petSchema = z.object({
  petName: z.string().trim().min(1, "Ilagay ang pangalan ng pet").max(60, "Masyadong mahaba"),
  species: z.enum(SPECIES, { errorMap: () => ({ message: "Piliin kung aso o pusa" }) }),
  breed: optionalText(60),
  size: z.enum(PET_SIZES, { errorMap: () => ({ message: "Piliin ang size" }) }),
  weightKg: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null;
      const n = Number(v);
      if (!Number.isFinite(n) || n <= 0 || n > 150) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Ilagay ang timbang sa kg (hal. 6.5)" });
        return z.NEVER;
      }
      return Math.round(n * 10) / 10;
    }),
  birthDate: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null;
      const d = new Date(`${v}T00:00:00+08:00`);
      if (Number.isNaN(d.getTime()) || d > new Date()) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Hindi puwedeng future date" });
        return z.NEVER;
      }
      return d;
    }),
  color: optionalText(40),
  petNotes: optionalText(500),
});

export type FieldErrors = Record<string, string>;

export type FormState = {
  errors?: FieldErrors;
  message?: string;
  values?: Record<string, string>;
  /** Kapag may kaparehong phone number na */
  duplicateId?: string;
};

export function formValues(fd: FormData) {
  const values: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string") values[k] = v;
  return values;
}

export function zodErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0]);
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

// ---------- Services ----------

export const MAX_PRICE = 100_000;

export function parsePrice(raw: string | undefined): number | string {
  const v = (raw ?? "").replace(/[₱,\s]/g, "");
  if (!v) return "Ilagay ang presyo";
  if (!/^\d+$/.test(v)) return "Buong numero lang (walang sentimo)";
  const n = Number(v);
  if (n > MAX_PRICE) return "Masyadong mataas";
  return n;
}

export const serviceSchema = z.object({
  name: z.string().trim().min(1, "Ilagay ang pangalan ng service").max(80, "Masyadong mahaba"),
  description: optionalText(160),
  durationMin: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const n = Number(v);
      if (!v || !Number.isInteger(n) || n < 5 || n > 480 || n % 5 !== 0) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "5 hanggang 480 minuto, pa-5 (hal. 15, 30, 45)" });
        return z.NEVER;
      }
      return n;
    }),
  type: z.enum(["main", "addon"], { errorMap: () => ({ message: "Piliin kung service o add-on" }) }),
  active: z.string().optional().transform((v) => v === "on"),
}).transform(({ type, ...rest }) => ({ ...rest, isAddon: type === "addon" }));
