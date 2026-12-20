"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  customerSchema,
  formValues,
  petSchema,
  zodErrors,
  type FormState,
} from "@/lib/validation";

const FRONT_DESK = ["ADMIN", "RECEPTIONIST"] as const;

async function findDuplicatePhone(phone: string, exceptId?: string) {
  return db.customer.findFirst({
    where: { phone, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true, name: true },
  });
}

function petData(p: ReturnType<typeof petSchema.parse>) {
  return {
    name: p.petName,
    species: p.species,
    breed: p.breed,
    size: p.size,
    weightKg: p.weightKg,
    birthDate: p.birthDate,
    color: p.color,
    notes: p.petNotes,
  };
}

// ---------- Customers ----------

export async function createCustomer(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser([...FRONT_DESK]);
  const values = formValues(fd);
  const withPet = fd.get("withPet") === "on";

  const c = customerSchema.safeParse(values);
  const p = withPet ? petSchema.safeParse(values) : null;
  const errors = { ...(c.success ? {} : zodErrors(c.error)), ...(p && !p.success ? zodErrors(p.error) : {}) };
  if (!c.success || (p && !p.success)) return { errors, values };

  const dup = await findDuplicatePhone(c.data.phone);
  if (dup) {
    return {
      errors: { phone: `May customer na sa number na ito: ${dup.name}` },
      duplicateId: dup.id,
      values,
    };
  }

  const customer = await db.customer.create({
    data: {
      ...c.data,
      pets: p?.success ? { create: petData(p.data) } : undefined,
    },
  });
  redirect(`/customers/${customer.id}?saved=customer`);
}

export async function updateCustomer(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser([...FRONT_DESK]);
  const values = formValues(fd);
  const c = customerSchema.safeParse(values);
  if (!c.success) return { errors: zodErrors(c.error), values };

  const dup = await findDuplicatePhone(c.data.phone, id);
  if (dup) {
    return { errors: { phone: `May customer na sa number na ito: ${dup.name}` }, duplicateId: dup.id, values };
  }

  await db.customer.update({ where: { id }, data: c.data });
  redirect(`/customers/${id}?saved=customer`);
}

export async function deleteCustomer(id: string): Promise<FormState> {
  await requireUser(["ADMIN"]);
  const appointments = await db.appointment.count({ where: { pet: { customerId: id } } });
  if (appointments > 0) {
    return {
      message: `Hindi mabubura: may ${appointments} appointment na sa record ng customer na ito. Ang history ay kailangan sa reports.`,
    };
  }
  await db.customer.delete({ where: { id } });
  redirect("/customers?deleted=1");
}

// ---------- Pets ----------

export async function createPet(customerId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser([...FRONT_DESK]);
  const values = formValues(fd);
  const p = petSchema.safeParse(values);
  if (!p.success) return { errors: zodErrors(p.error), values };

  const exists = await db.customer.findUnique({ where: { id: customerId }, select: { id: true } });
  if (!exists) return { message: "Hindi na makita ang customer na ito." };

  await db.pet.create({ data: { ...petData(p.data), customerId } });
  redirect(`/customers/${customerId}?saved=pet`);
}

export async function updatePet(petId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser([...FRONT_DESK]);
  const values = formValues(fd);
  const p = petSchema.safeParse(values);
  if (!p.success) return { errors: zodErrors(p.error), values };

  const pet = await db.pet.update({ where: { id: petId }, data: petData(p.data) });
  redirect(`/customers/${pet.customerId}/pets/${pet.id}?saved=pet`);
}

export async function deletePet(petId: string): Promise<FormState> {
  await requireUser([...FRONT_DESK]);
  const pet = await db.pet.findUnique({
    where: { id: petId },
    select: { customerId: true, _count: { select: { appointments: true } } },
  });
  if (!pet) return { message: "Hindi na makita ang pet na ito." };
  if (pet._count.appointments > 0) {
    return {
      message: `Hindi mabubura: may ${pet._count.appointments} appointment na sa history ng pet na ito.`,
    };
  }
  await db.pet.delete({ where: { id: petId } });
  redirect(`/customers/${pet.customerId}?saved=pet-deleted`);
}
