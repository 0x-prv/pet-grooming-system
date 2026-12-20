"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { checkSlot, ymdOf } from "@/lib/availability";
import { db } from "@/lib/db";
import { formValues, zodErrors, type FormState } from "@/lib/validation";

const FRONT_DESK = ["ADMIN", "RECEPTIONIST"] as const;

const editorSchema = z.object({
  petId: z.string().min(1, "Pumili ng customer at pet"),
  serviceIds: z
    .string()
    .transform((v) => v.split(",").filter(Boolean))
    .refine((v) => v.length > 0, "Pumili ng kahit isang service"),
  groomerId: z.string().optional().transform((v) => v || null),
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
  notes: z.string().trim().max(500).optional().transform((v) => v || null),
});

async function loadServices(ids: string[], size: string) {
  return db.service.findMany({
    where: { id: { in: ids } },
    include: { prices: { where: { size } } },
  });
}

function refresh(id?: string) {
  revalidatePath("/appointments");
  revalidatePath("/queue");
  revalidatePath("/dashboard");
  if (id) revalidatePath(`/appointments/${id}`);
}

export async function createAppointment(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser([...FRONT_DESK]);
  const values = formValues(fd);
  const parsed = editorSchema.safeParse(values);
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };
  const d = parsed.data;

  const pet = await db.pet.findUnique({ where: { id: d.petId } });
  if (!pet) return { errors: { petId: "Hindi makita ang pet" }, values };

  const walkIn = fd.get("walkin") === "1";
  if (walkIn && ymdOf(d.startAt) !== ymdOf(new Date())) {
    return { errors: { startAt: "Ang walk-in ay para ngayong araw lang. Pumili ng oras ngayong araw." }, values };
  }

  const services = await loadServices(d.serviceIds, pet.size);
  if (services.length !== d.serviceIds.length) return { message: "May service na hindi na makita. I-refresh ang page.", values };
  const duration = services.reduce((s, x) => s + x.durationMin, 0);

  const slot = await checkSlot({ startAt: d.startAt, duration, groomerId: d.groomerId });
  if (!slot.ok) return { errors: { startAt: slot.reason }, values };

  const items = services.map((s) => ({ serviceId: s.id, price: s.prices[0]?.price ?? 0, durationMin: s.durationMin }));
  const appointment = await db.appointment.create({
    data: {
      petId: pet.id,
      groomerId: d.groomerId ?? slot.groomerIds[0], // "Kahit sino": unang libreng groomer
      startAt: d.startAt,
      endAt: new Date(d.startAt.getTime() + duration * 60_000),
      // Walk-in: nandito na ang pet, kaya diretso sa "Nandito na" sa Status Board
      status: walkIn ? "CHECKED_IN" : "CONFIRMED",
      source: walkIn ? "WALK_IN" : "STAFF",
      checkedInAt: walkIn ? new Date() : null,
      notes: d.notes,
      totalPrice: items.reduce((s, i) => s + i.price, 0),
      services: { create: items },
    },
  });
  refresh();
  revalidatePath("/queue");
  redirect(walkIn ? "/queue?saved=walkin" : `/appointments/${appointment.id}?saved=created`);
}

export async function updateAppointment(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser([...FRONT_DESK]);
  const values = formValues(fd);
  const parsed = editorSchema.safeParse(values);
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };
  const d = parsed.data;

  const current = await db.appointment.findUnique({ where: { id }, include: { services: true, pet: true, payment: { select: { id: true } } } });
  if (!current) return { message: "Hindi na makita ang appointment." };
  if (["CANCELLED", "PICKED_UP", "NO_SHOW"].includes(current.status)) {
    return { message: "Hindi na puwedeng baguhin ang appointment na ito." };
  }

  const oldIds = current.services.map((s) => s.serviceId).sort().join(",");
  if (current.payment && oldIds !== [...d.serviceIds].sort().join(",")) {
    return { errors: { serviceIds: "Bayad na ang booking na ito kaya hindi na mababago ang services. Puwede pa ring i-reschedule." }, values };
  }

  const services = await loadServices(d.serviceIds, current.pet.size);
  if (services.length !== d.serviceIds.length) return { message: "May service na hindi na makita. I-refresh ang page.", values };
  const duration = services.reduce((s, x) => s + x.durationMin, 0);

  const unchangedTime =
    current.startAt.getTime() === d.startAt.getTime() &&
    current.groomerId === d.groomerId &&
    current.endAt.getTime() === d.startAt.getTime() + duration * 60_000;

  let groomerId = d.groomerId;
  if (!unchangedTime) {
    const slot = await checkSlot({
      startAt: d.startAt,
      duration,
      groomerId: d.groomerId,
      excludeId: id,
      allowPast: current.startAt.getTime() === d.startAt.getTime(),
    });
    if (!slot.ok) return { errors: { startAt: slot.reason }, values };
    // Online booking na wala pang groomer: mananatiling walang groomer hanggang i-approve
    if (!groomerId && current.status !== "PENDING") groomerId = slot.groomerIds[0];
  }

  // Panatilihin ang dating presyo ng services na hindi binago; kasalukuyang presyo para sa bago
  const items = services.map((s) => {
    const old = current.services.find((x) => x.serviceId === s.id);
    return { serviceId: s.id, price: old?.price ?? s.prices[0]?.price ?? 0, durationMin: s.durationMin };
  });

  await db.$transaction([
    db.appointmentService.deleteMany({ where: { appointmentId: id } }),
    db.appointment.update({
      where: { id },
      data: {
        groomerId,
        startAt: d.startAt,
        endAt: new Date(d.startAt.getTime() + duration * 60_000),
        notes: d.notes,
        totalPrice: items.reduce((s, i) => s + i.price, 0),
        services: { create: items },
      },
    }),
  ]);
  refresh(id);
  redirect(`/appointments/${id}?saved=updated`);
}

export async function approveAppointment(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser([...FRONT_DESK]);
  const groomerId = String(fd.get("groomerId") ?? "") || null;
  const a = await db.appointment.findUnique({ where: { id } });
  if (!a || a.status !== "PENDING") return { message: "Hindi na pending ang booking na ito." };

  const duration = Math.round((a.endAt.getTime() - a.startAt.getTime()) / 60_000);
  const slot = await checkSlot({ startAt: a.startAt, duration, groomerId, excludeId: id });
  if (!slot.ok) {
    return {
      message:
        a.startAt < new Date()
          ? "Lumipas na ang oras ng booking na ito. I-reschedule muna bago i-approve."
          : `${slot.reason} I-reschedule o pumili ng ibang groomer.`,
    };
  }

  await db.appointment.update({
    where: { id },
    data: { status: "CONFIRMED", groomerId: groomerId ?? slot.groomerIds[0] },
  });
  refresh(id);
  redirect(`/appointments/${id}?saved=approved`);
}

export async function cancelAppointment(id: string): Promise<FormState> {
  await requireUser([...FRONT_DESK]);
  const a = await db.appointment.findUnique({ where: { id }, select: { status: true } });
  if (!a) return { message: "Hindi na makita ang appointment." };
  if (["PICKED_UP", "DONE", "IN_PROGRESS"].includes(a.status)) {
    return { message: "Hindi na puwedeng i-cancel: nasimulan o natapos na ang grooming." };
  }
  await db.appointment.update({ where: { id }, data: { status: "CANCELLED" } });
  refresh(id);
  redirect(`/appointments/${id}?saved=cancelled`);
}

export async function markNoShow(id: string): Promise<FormState> {
  await requireUser([...FRONT_DESK]);
  const a = await db.appointment.findUnique({ where: { id }, select: { status: true, startAt: true } });
  if (!a) return { message: "Hindi na makita ang appointment." };
  if (!["PENDING", "CONFIRMED"].includes(a.status) || a.startAt > new Date()) {
    return { message: "Puwede lang i-no-show ang confirmed na booking na lumipas na ang oras." };
  }
  await db.appointment.update({ where: { id }, data: { status: "NO_SHOW" } });
  refresh(id);
  redirect(`/appointments/${id}?saved=noshow`);
}
