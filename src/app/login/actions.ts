"use server";

import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { Role } from "@/lib/constants";
import { LIMITS, clear, clientIp, hit, minutesLabel } from "@/lib/rate-limit";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  if (!email || !password) return { error: "Ilagay ang email at password." };

  // Pigilan ang paulit-ulit na paghula ng password
  const ip = clientIp(await headers());
  const accountKey = `login:${ip}:${email}`;
  const [perIp, perAccount, perEmail] = await Promise.all([
    hit(`login-ip:${ip}`, LIMITS.loginPerIp),
    hit(accountKey, LIMITS.loginPerAccount),
    hit(`login-email:${email}`, LIMITS.loginPerEmail),
  ]);
  if (!perIp.ok || !perAccount.ok || !perEmail.ok) {
    const wait = Math.max(perIp.retryAfter, perAccount.retryAfter, perEmail.retryAfter);
    return { error: `Masyadong maraming subok. Maghintay ng ${minutesLabel(wait)} bago mag-login ulit.` };
  }

  const user = await db.user.findUnique({ where: { email } });
  const ok = user && user.active && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) return { error: "Mali ang email o password." };
  await Promise.all([clear(accountKey), clear(`login-email:${email}`)]);

  const token = await signSession({ userId: user.id, name: user.name, role: user.role as Role, v: user.sessionVersion });
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);

  // Sa loob lang ng site pwedeng mag-redirect
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
