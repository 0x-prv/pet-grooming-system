"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { checkSlot } from "@/lib/availability";
import { PET_SIZES, SPECIES } from "@/lib/constants";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { LIMITS, clientIp, hit, minutesLabel } from "@/lib/rate-limit";
import { formValues, normalizePhone, zodErrors, type FormState } from "@/lib/validation";

const onlineSchema = z.object({
  name: z.string().trim().min(1, "Ilagay ang pangalan mo").max(100),
  phone: z
    .string()
    .trim()
    .min(1, "Ilagay ang phone number mo")
    .transform((v, ctx) => {
      const n = normalizePhone(v);
      if (!n || !n.startsWith("09")) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Ilagay ang mobile number (hal. 0917 123 4567)" });
        return z.NEVER;
      }
      return n;
    }),
  email: z
    .string()
    .trim()
    .max(120)
    .optional()
    .refine((v) => !v || z.string().email().safeParse(v).success, "Hindi valid na email")
    .transform((v) => v?.toLowerCase() || null),
  petName: z.string().trim().min(1, "Ilagay ang pangalan ng pet").max(60),
  species: z.enum(SPECIES, { errorMap: () => ({ message: "Piliin kung aso o pusa" }) }),
  breed: z.string().trim().max(60).optional().transform((v) => v || null),
  notes: z.string().trim().max(500).optional().transform((v) => v || null),
  size: z.enum(PET_SIZES, { errorMap: () => ({ message: "Piliin ang size ng pet" }) }),
  serviceIds: z
    .string()
    .transform((v) => v.split(",").filter(Boolean))
    .refine((v) => v.length > 0, "Pumili ng kahit isang service"),
  startAt: z
    .string()
    .min(1, "Pumili ng petsa at oras")
    .transform((v, ctx) => {
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Pumili ng petsa at oras" });
        return z.NEVER;
      }
      return d;
    }),
});

export async function createOnlineBooking(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = formValues(fd);
  // Honeypot: ang tao ay hindi makakakita ng field na ito
  if (values.website) return { message: "Hindi na-submit ang booking. Subukan ulit." };
  const limit = await hit(`book:${clientIp(await headers())}`, LIMITS.bookingPerIp);
  if (!limit.ok) {
    return { message: `Marami nang booking mula sa device na ito. Subukan ulit pagkalipas ng ${minutesLabel(limit.retryAfter)}, o tumawag sa shop.`, values };
  }
  const shop = await db.shopSettings.findUnique({ where: { id: 1 }, select: { onlineBooking: true } });
  if (shop && !shop.onlineBooking) return { message: "Sarado muna ang online booking. Tumawag sa shop para mag-book.", values };

  const parsed = onlineSchema.safeParse(values);
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };
  const d = parsed.data;

  const services = await db.service.findMany({
    where: { id: { in: d.serviceIds }, active: true },
    include: { prices: { where: { size: d.size } } },
  });
  if (services.length !== d.serviceIds.length) {
    return { message: "May service na hindi na available. I-refresh ang page at pumili ulit.", values };
  }
  const duration = services.reduce((sum, s) => sum + s.durationMin, 0);

  const slot = await checkSlot({ startAt: d.startAt, duration, online: true });
  if (!slot.ok) return { errors: { startAt: slot.reason }, values };

  const items = services.map((s) => ({ serviceId: s.id, price: s.prices[0]?.price ?? 0, durationMin: s.durationMin }));
  const total = items.reduce((sum, i) => sum + i.price, 0);

  const appointment = await db.$transaction(async (tx) => {
    // Gamitin ang existing na customer kung pareho ang number (hindi binabago ang info nila)
    const customer =
      (await tx.customer.findFirst({ where: { phone: d.phone }, include: { pets: true } })) ??
      (await tx.customer.create({ data: { name: d.name, phone: d.phone, email: d.email }, include: { pets: true } }));

    const pet =
      customer.pets.find((p) => p.name.trim().toLowerCase() === d.petName.toLowerCase()) ??
      (await tx.pet.create({
        data: { customerId: customer.id, name: d.petName, species: d.species, breed: d.breed, size: d.size },
      }));

    return tx.appointment.create({
      data: {
        petId: pet.id,
        startAt: d.startAt,
        endAt: new Date(d.startAt.getTime() + duration * 60_000),
        status: "PENDING",
        source: "ONLINE",
        notes: d.notes,
        totalPrice: total,
        services: { create: items },
      },
    });
  });

  redirect(`/book/done/${appointment.id}`);
}
