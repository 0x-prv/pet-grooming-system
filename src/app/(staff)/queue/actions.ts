"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { ymdOf } from "@/lib/availability";
import { db } from "@/lib/db";
import { BOARD_FLOW, STAMP, canMove, type BoardStatus } from "@/lib/status-flow";
import type { FormState } from "@/lib/validation";

/**
 * Ilipat ang status. Kasama ang `from` para malaman kung may ibang nakapag-update na
 * (hal. sabay na pinindot ng receptionist at groomer).
 */
export async function moveStatus(id: string, from: string, to: string): Promise<FormState> {
  const user = await requireUser();
  const a = await db.appointment.findUnique({
    where: { id },
    select: { status: true, groomerId: true, startAt: true, payment: { select: { id: true } } },
  });
  if (!a) return { message: "Hindi na makita ang appointment." };
  if (a.status !== from) return { message: "Na-update na ito ng iba. Ire-refresh ang board." };
  if (!canMove(user, a, to)) return { message: "Hindi mo puwedeng gawin ito." };
  if (to === "PICKED_UP" && !a.payment) return { message: "Hindi pa bayad. I-checkout muna bago i-pickup." };
  if (ymdOf(a.startAt) !== ymdOf(new Date()) && to !== "CONFIRMED") {
    return { message: "Ngayong araw lang puwedeng i-update ang status." };
  }

  // Pasulong: lagyan ng oras ang bagong status. Pabalik: burahin ang oras ng iniwang status.
  const flow: readonly string[] = BOARD_FLOW;
  const forward = flow.indexOf(to) > flow.indexOf(from);
  const stampTo = STAMP[to as BoardStatus];
  const stampFrom = STAMP[from as BoardStatus];
  const data: Record<string, unknown> = { status: to };
  if (forward && stampTo) data[stampTo] = new Date();
  if (!forward && stampFrom) data[stampFrom] = null;

  // updateMany na may status sa where: hindi masasapawan kapag sabay ang pindot
  const res = await db.appointment.updateMany({ where: { id, status: from }, data });
  if (res.count === 0) return { message: "Na-update na ito ng iba. Ire-refresh ang board." };

  revalidatePath("/queue");
  revalidatePath("/dashboard");
  revalidatePath("/appointments");
  revalidatePath(`/appointments/${id}`);
  return {};
}
