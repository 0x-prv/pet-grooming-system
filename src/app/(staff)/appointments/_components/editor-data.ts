import "server-only";
import { db } from "@/lib/db";
import type { PetSize } from "@/lib/constants";
import type { EditorService } from "./AppointmentEditor";
import type { PickerCustomer } from "./CustomerPicker";

/** Lahat ng service (kasama ang hindi aktibo, para sa lumang bookings) na may presyo bawat size */
export async function loadEditorServices(): Promise<EditorService[]> {
  const rows = await db.service.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { prices: true } });
  return rows.map((s) => ({
    id: s.id,
    name: s.name,
    durationMin: s.durationMin,
    isAddon: s.isAddon,
    active: s.active,
    prices: Object.fromEntries(["S", "M", "L", "XL"].map((z) => [z, s.prices.find((p) => p.size === z)?.price ?? 0])) as Record<
      PetSize,
      number
    >,
  }));
}

export async function loadPickerCustomer(id: string): Promise<PickerCustomer | null> {
  const c = await db.customer.findUnique({
    where: { id },
    include: { pets: { orderBy: { createdAt: "asc" }, select: { id: true, name: true, species: true, size: true, notes: true } } },
  });
  return c ? { id: c.id, name: c.name, phone: c.phone, pets: c.pets } : null;
}
