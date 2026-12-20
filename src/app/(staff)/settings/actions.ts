"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPhone, normalizePhone, zodErrors, type FormState } from "@/lib/validation";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pumili ng oras");
const optional = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

const settingsSchema = z
  .object({
    name: z.string().trim().min(2, "Ilagay ang pangalan ng shop").max(60),
    tagline: optional(90),
    about: optional(300),
    address: optional(150),
    phone: z
      .string()
      .trim()
      .optional()
      .transform((v, ctx) => {
        if (!v) return null;
        const n = normalizePhone(v);
        if (!n) {
          ctx.addIssue({ code: "custom", message: "Hindi tamang numero (hal. 0917 123 4567)" });
          return z.NEVER;
        }
        return formatPhone(n);
      }),
    email: z
      .string()
      .trim()
      .optional()
      .transform((v) => v || null)
      .refine((v) => !v || z.string().email().safeParse(v).success, "Hindi tamang email"),
    openTime: time,
    closeTime: time,
    openDays: z.array(z.enum(["0", "1", "2", "3", "4", "5", "6"])).min(1, "Pumili ng kahit isang araw"),
    slotMinutes: z.enum(["15", "30", "60"]).transform(Number),
    onlineBooking: z.boolean(),
  })
  .refine((d) => d.closeTime > d.openTime, { path: ["closeTime"], message: "Dapat mas huli sa oras ng pagbukas" });

export async function saveSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser(["ADMIN"]);
  const raw = {
    name: String(fd.get("name") ?? ""),
    tagline: String(fd.get("tagline") ?? ""),
    about: String(fd.get("about") ?? ""),
    address: String(fd.get("address") ?? ""),
    phone: String(fd.get("phone") ?? ""),
    email: String(fd.get("email") ?? ""),
    openTime: String(fd.get("openTime") ?? ""),
    closeTime: String(fd.get("closeTime") ?? ""),
    openDays: fd.getAll("openDays").map(String),
    slotMinutes: String(fd.get("slotMinutes") ?? "30"),
    onlineBooking: fd.get("onlineBooking") === "1",
  };
  // Para maibalik sa form kapag may mali
  const values: Record<string, string> = {
    ...Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === "string")),
    openDays: raw.openDays.join(","),
    onlineBooking: raw.onlineBooking ? "1" : "0",
  } as Record<string, string>;

  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };
  const d = parsed.data;

  const data = { ...d, openDays: [...d.openDays].sort().join(",") };
  await db.shopSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  // Ginagamit ang settings sa halos lahat ng page (pangalan, oras, booking)
  revalidatePath("/", "layout");
  redirect("/settings?saved=1");
}
