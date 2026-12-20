"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { PAYMENT_METHODS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formValues, zodErrors, type FormState } from "@/lib/validation";

const money = z
  .string()
  .optional()
  .transform((v) => (v ? v.replace(/[₱,\s]/g, "") : ""))
  .refine((v) => v === "" || /^\d+(\.\d{1,2})?$/.test(v), "Numero lang (hal. 500)")
  .transform((v) => (v === "" ? null : Math.round(Number(v))));

const checkoutSchema = z
  .object({
    discountType: z.enum(["peso", "percent"]).default("peso"),
    discountValue: money,
    discountNote: z.string().trim().max(60).optional().transform((v) => v || null),
    method: z.enum(PAYMENT_METHODS, { errorMap: () => ({ message: "Pumili ng paraan ng bayad" }) }),
    reference: z.string().trim().max(40).optional().transform((v) => v || null),
    tendered: money,
    markPickedUp: z.string().optional().transform((v) => v === "1"),
  })
  .superRefine((d, ctx) => {
    if (d.discountType === "percent" && (d.discountValue ?? 0) > 100) {
      ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Hanggang 100% lang" });
    }
    if (d.method !== "CASH" && (!d.reference || d.reference.replace(/\s/g, "").length < 4)) {
      ctx.addIssue({ code: "custom", path: ["reference"], message: "Ilagay ang reference no. (makikita sa resibo ng app o terminal)" });
    }
  });

const NOT_PAYABLE = ["PENDING", "CANCELLED", "NO_SHOW"];

function refresh(appointmentId: string) {
  for (const p of ["/payments", "/dashboard", "/queue", "/appointments", `/appointments/${appointmentId}`]) revalidatePath(p);
}

export async function recordPayment(appointmentId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser(["ADMIN", "RECEPTIONIST"]);
  const values = formValues(fd);
  const parsed = checkoutSchema.safeParse(values);
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };
  const d = parsed.data;

  const a = await db.appointment.findUnique({ where: { id: appointmentId }, include: { payment: { select: { id: true } } } });
  if (!a) return { message: "Hindi na makita ang appointment." };
  if (a.payment) redirect(`/payments/${a.payment.id}/receipt`);
  if (NOT_PAYABLE.includes(a.status)) return { message: "Hindi puwedeng bayaran ang booking na ito (pending, cancelled, o no-show).", values };

  // Kuwenta sa server: hindi pinagkakatiwalaan ang total mula sa browser
  const subtotal = a.totalPrice;
  const raw = d.discountValue ?? 0;
  const discount = Math.min(subtotal, Math.max(0, d.discountType === "percent" ? Math.round((subtotal * raw) / 100) : raw));
  const amount = subtotal - discount;
  if (d.method === "CASH" && d.tendered != null && d.tendered < amount) {
    return { errors: { tendered: "Kulang ang perang inabot" }, values };
  }

  let paymentId = "";
  // Sunod-sunod na numero ng resibo; ulitin kung sabay ang dalawang checkout
  for (let attempt = 0; attempt < 3 && !paymentId; attempt++) {
    try {
      paymentId = await db.$transaction(async (tx) => {
        const last = await tx.payment.aggregate({ _max: { receiptNo: true } });
        const p = await tx.payment.create({
          data: {
            appointmentId,
            subtotal,
            discount,
            discountNote: discount > 0 ? d.discountNote : null,
            amount,
            method: d.method,
            reference: d.method === "CASH" ? null : d.reference,
            tendered: d.method === "CASH" ? d.tendered : null,
            receiptNo: (last._max.receiptNo ?? 0) + 1,
            receivedById: user.id,
          },
        });
        if (d.markPickedUp && a.status === "DONE") {
          await tx.appointment.update({ where: { id: appointmentId }, data: { status: "PICKED_UP", pickedUpAt: new Date() } });
        }
        return p.id;
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        // Bayad na pala (appointmentId) o may kasabay na resibo (receiptNo)
        const existing = await db.payment.findUnique({ where: { appointmentId }, select: { id: true } });
        if (existing) redirect(`/payments/${existing.id}/receipt`);
        continue;
      }
      throw e;
    }
  }
  if (!paymentId) return { message: "Hindi na-save ang bayad. Subukan ulit.", values };

  refresh(appointmentId);
  redirect(`/payments/${paymentId}/receipt?saved=1`);
}

/** Admin lang: burahin ang bayad na nagkamali (hal. maling halaga o paraan) */
export async function deletePayment(id: string): Promise<FormState> {
  await requireUser(["ADMIN"]);
  const p = await db.payment.findUnique({ where: { id }, select: { appointmentId: true } });
  if (!p) return { message: "Hindi na makita ang bayad." };
  // Hindi binabago ang status: puwedeng bayaran ulit kahit na-pickup na
  await db.payment.delete({ where: { id } });
  refresh(p.appointmentId);
  redirect(`/appointments/${p.appointmentId}?saved=payment-deleted`);
}
