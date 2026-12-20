"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { db } from "@/lib/db";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";
import { formValues, zodErrors, type FormState } from "@/lib/validation";

const MIN_PASSWORD = 8;
const password = z
  .string()
  .min(MIN_PASSWORD, `Hindi bababa sa ${MIN_PASSWORD} characters`)
  .max(72, "Masyadong mahaba (hanggang 72 characters)");

const profileSchema = z.object({
  name: z.string().trim().min(2, "Ilagay ang pangalan").max(60),
  email: z.string().trim().toLowerCase().email("Hindi tamang email"),
  role: z.enum(ROLES, { errorMap: () => ({ message: "Pumili ng role" }) }),
});

/** Iba pang aktibong admin bukod sa user na ito */
async function otherActiveAdmins(id: string) {
  return db.user.count({ where: { role: "ADMIN", active: true, id: { not: id } } });
}

async function emailTaken(email: string, exceptId?: string) {
  const u = await db.user.findUnique({ where: { email }, select: { id: true } });
  return !!u && u.id !== exceptId;
}

export async function createStaff(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser(["ADMIN"]);
  const values = formValues(fd);
  const parsed = profileSchema.extend({ password }).safeParse(values);
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };
  const d = parsed.data;
  if (await emailTaken(d.email)) return { errors: { email: "May account na ang email na ito" }, values };

  const user = await db.user.create({
    data: { name: d.name, email: d.email, role: d.role, passwordHash: await bcrypt.hash(d.password, 10) },
  });
  revalidatePath("/staff");
  redirect(`/staff/${user.id}?saved=created`);
}

export async function updateStaff(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser(["ADMIN"]);
  const values = formValues(fd);
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };
  const d = parsed.data;

  const user = await db.user.findUnique({ where: { id } });
  if (!user) return { message: "Hindi na makita ang account." };
  if (await emailTaken(d.email, id)) return { errors: { email: "May account na ang email na ito" }, values };
  if (user.role === "ADMIN" && d.role !== "ADMIN") {
    if (id === me.id) return { errors: { role: "Hindi mo puwedeng tanggalin ang sarili mong pagka-admin" }, values };
    if (user.active && (await otherActiveAdmins(id)) === 0) {
      return { errors: { role: "Kailangang may kahit isang aktibong admin" }, values };
    }
  }

  // Kapag pinalitan ang role, i-logout sa ibang device para gumana agad ang bagong access
  await db.user.update({
    where: { id },
    data: { name: d.name, email: d.email, role: d.role, ...(d.role !== user.role ? { sessionVersion: { increment: 1 } } : {}) },
  });
  revalidatePath("/staff");
  redirect(`/staff/${id}?saved=updated`);
}

export async function resetPassword(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser(["ADMIN"]);
  if (id === me.id) return { message: "Palitan ang sarili mong password sa “Palitan ang password”." };
  const values = formValues(fd);
  const parsed = z.object({ newPassword: password }).safeParse(values);
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };

  const res = await db.user.updateMany({
    where: { id },
    data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 10), sessionVersion: { increment: 1 } },
  });
  if (!res.count) return { message: "Hindi na makita ang account." };
  redirect(`/staff/${id}?saved=password`);
}

/** I-disable o i-enable. Hindi binubura para buo pa rin ang history (bookings, resibo). */
export async function setStaffActive(id: string, active: boolean): Promise<FormState> {
  const me = await requireUser(["ADMIN"]);
  const user = await db.user.findUnique({ where: { id } });
  if (!user) return { message: "Hindi na makita ang account." };

  let unassigned = 0;
  if (!active) {
    if (id === me.id) return { message: "Hindi mo puwedeng i-disable ang sarili mong account." };
    if (user.role === "ADMIN" && (await otherActiveAdmins(id)) === 0) return { message: "Kailangang may kahit isang aktibong admin." };
    // Mga darating na booking ng groomer: tanggalin ang groomer para ma-assign sa iba
    const res = await db.appointment.updateMany({
      where: { groomerId: id, status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] }, startAt: { gte: new Date() } },
      data: { groomerId: null },
    });
    unassigned = res.count;
  }
  await db.user.update({ where: { id }, data: { active, sessionVersion: { increment: 1 } } });

  for (const p of ["/staff", "/appointments", "/dashboard", "/queue"]) revalidatePath(p);
  redirect(`/staff/${id}?saved=${active ? "enabled" : "disabled"}${unassigned ? `&unassigned=${unassigned}` : ""}`);
}

/** Kahit anong role: palitan ang sariling password */
export async function changeOwnPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const values = formValues(fd);
  const parsed = z
    .object({ current: z.string().min(1, "Ilagay ang kasalukuyang password"), newPassword: password, confirm: z.string() })
    .refine((d) => d.newPassword === d.confirm, { path: ["confirm"], message: "Hindi magkapareho ang bagong password" })
    .refine((d) => d.newPassword !== d.current, { path: ["newPassword"], message: "Dapat iba sa kasalukuyang password" })
    .safeParse(values);
  // Huwag ibalik ang mga password sa form
  if (!parsed.success) return { errors: zodErrors(parsed.error) };

  const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await bcrypt.compare(parsed.data.current, user.passwordHash))) {
    return { errors: { current: "Mali ang kasalukuyang password" } };
  }
  const updated = await db.user.update({
    where: { id: me.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 10), sessionVersion: { increment: 1 } },
  });
  // Manatiling naka-login dito; ang ibang device ay mala-logout
  const token = await signSession({ userId: me.id, name: me.name, role: me.role, v: updated.sessionVersion });
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
  redirect("/account?saved=1");
}
