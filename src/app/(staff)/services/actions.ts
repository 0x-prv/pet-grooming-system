"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { PET_SIZES } from "@/lib/constants";
import { db } from "@/lib/db";
import { formValues, parsePrice, serviceSchema, zodErrors, type FieldErrors, type FormState } from "@/lib/validation";

const ADMIN = ["ADMIN"] as const;

/** Basahin ang price_S ... price_XL mula sa form */
function readPrices(values: Record<string, string>, prefix = "price_") {
  const errors: FieldErrors = {};
  const prices = {} as Record<(typeof PET_SIZES)[number], number>;
  for (const size of PET_SIZES) {
    const key = `${prefix}${size}`;
    const r = parsePrice(values[key]);
    if (typeof r === "string") errors[key] = r;
    else prices[size] = r;
  }
  return { prices, errors };
}

function refresh() {
  revalidatePath("/services");
  revalidatePath("/");
}

export async function createService(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser([...ADMIN]);
  const values = formValues(fd);
  const s = serviceSchema.safeParse(values);
  const { prices, errors } = readPrices(values);
  const allErrors = { ...(s.success ? {} : zodErrors(s.error)), ...errors };
  if (!s.success || Object.keys(errors).length) return { errors: allErrors, values };

  const last = await db.service.aggregate({ _max: { sortOrder: true }, where: { isAddon: s.data.isAddon } });
  await db.service.create({
    data: {
      ...s.data,
      sortOrder: (last._max.sortOrder ?? -1) + 1,
      prices: { create: PET_SIZES.map((size) => ({ size, price: prices[size] })) },
    },
  });
  refresh();
  redirect("/services?saved=created");
}

export async function updateService(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser([...ADMIN]);
  const values = formValues(fd);
  const s = serviceSchema.safeParse(values);
  const { prices, errors } = readPrices(values);
  const allErrors = { ...(s.success ? {} : zodErrors(s.error)), ...errors };
  if (!s.success || Object.keys(errors).length) return { errors: allErrors, values };

  const current = await db.service.findUnique({ where: { id }, select: { isAddon: true, sortOrder: true } });
  if (!current) return { message: "Hindi na makita ang service na ito." };

  // Kapag lumipat ng grupo (service <-> add-on), ilagay sa dulo ng bagong grupo
  let sortOrder = current.sortOrder;
  if (current.isAddon !== s.data.isAddon) {
    const last = await db.service.aggregate({ _max: { sortOrder: true }, where: { isAddon: s.data.isAddon } });
    sortOrder = (last._max.sortOrder ?? -1) + 1;
  }

  await db.$transaction([
    db.service.update({ where: { id }, data: { ...s.data, sortOrder } }),
    ...PET_SIZES.map((size) =>
      db.servicePrice.upsert({
        where: { serviceId_size: { serviceId: id, size } },
        update: { price: prices[size] },
        create: { serviceId: id, size, price: prices[size] },
      }),
    ),
  ]);
  refresh();
  redirect("/services?saved=updated");
}

/** Bulk na pag-save ng lahat ng presyo (field: p_<serviceId>_<size>) */
export async function updateAllPrices(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser([...ADMIN]);
  const values = formValues(fd);
  const services = await db.service.findMany({ select: { id: true } });

  const errors: FieldErrors = {};
  const updates: { serviceId: string; size: string; price: number }[] = [];
  for (const { id } of services) {
    const r = readPrices(values, `p_${id}_`);
    Object.assign(errors, r.errors);
    for (const size of PET_SIZES) if (r.prices[size] !== undefined) updates.push({ serviceId: id, size, price: r.prices[size] });
  }
  if (Object.keys(errors).length) return { errors, values };

  await db.$transaction(
    updates.map((u) =>
      db.servicePrice.upsert({
        where: { serviceId_size: { serviceId: u.serviceId, size: u.size } },
        update: { price: u.price },
        create: u,
      }),
    ),
  );
  refresh();
  redirect("/services?saved=prices");
}

export async function moveService(id: string, direction: "up" | "down") {
  await requireUser([...ADMIN]);
  const service = await db.service.findUnique({ where: { id } });
  if (!service) return;

  const group = await db.service.findMany({
    where: { isAddon: service.isAddon },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true },
  });
  const ids = group.map((g) => g.id);
  const i = ids.indexOf(id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];

  // Ayusin ulit ang sortOrder ng buong grupo (0, 1, 2, ...)
  await db.$transaction(ids.map((sid, order) => db.service.update({ where: { id: sid }, data: { sortOrder: order } })));
  refresh();
}

export async function deleteService(id: string): Promise<FormState> {
  await requireUser([...ADMIN]);
  const used = await db.appointmentService.count({ where: { serviceId: id } });
  if (used > 0) {
    return {
      message: `Hindi mabubura: nagamit na ito sa ${used} appointment. I-uncheck na lang ang "Aktibo" para hindi na ito lumabas sa booking.`,
    };
  }
  await db.service.delete({ where: { id } });
  refresh();
  redirect("/services?saved=deleted");
}
